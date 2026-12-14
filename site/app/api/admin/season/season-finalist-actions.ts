import { transaction } from "@/lib/db";
import { SEASON_FINALS_PLAYER_LIMIT } from "@/lib/season-finals";
import type { PoolClient } from "pg";
import { requiredId } from "./season-admin-model";
import {
  addSeasonParticipant,
  resolveSeasonPlayer,
} from "./season-admin-player";

async function lockFinalsRound(client: PoolClient, tournamentId: number) {
  const finals = await client.query<{ id: number }>(
    `SELECT round.id::int
     FROM season_rounds round
     JOIN tournaments tournament ON tournament.id = round.tournament_id
     WHERE round.tournament_id = $1 AND round.round_kind = 'finals'
       AND tournament.tournament_type = 'seasonal'
     FOR UPDATE OF round`,
    [tournamentId],
  );
  if (!finals.rowCount) {
    throw new Response("Финальный этап не найден", { status: 404 });
  }
  return finals.rows[0].id;
}

export async function saveSeasonFinalist(body: Record<string, unknown>) {
  const tournamentId = requiredId(body.tournamentId, "турнир");
  return transaction(async (client) => {
    const roundId = await lockFinalsRound(client, tournamentId);
    const player = await resolveSeasonPlayer(client, body.playerId);
    const capacity = await client.query<{ can_add: boolean }>(
      `SELECT COUNT(*) < $3 OR COALESCE(BOOL_OR(player_id = $2), FALSE) AS can_add
       FROM season_finalists WHERE tournament_id = $1`,
      [tournamentId, player.discord_id, SEASON_FINALS_PLAYER_LIMIT],
    );
    if (!capacity.rows[0].can_add) {
      throw new Response(`В финалы можно добавить не более ${SEASON_FINALS_PLAYER_LIMIT} игроков`, {
        status: 400,
      });
    }
    await addSeasonParticipant(client, tournamentId, player.discord_id);
    const inserted = await client.query(
      `INSERT INTO season_finalists (tournament_id, player_id)
       VALUES ($1, $2)
       ON CONFLICT (tournament_id, player_id) DO NOTHING`,
      [tournamentId, player.discord_id],
    );
    if (inserted.rowCount) {
      await client.query(
        `UPDATE season_rounds SET is_visible = TRUE, updated_at = NOW()
         WHERE id = $1 AND NOT is_visible AND status IN ('planned', 'active')`,
        [roundId],
      );
    }
    return { ok: true };
  });
}

export async function deleteSeasonFinalist(body: Record<string, unknown>) {
  const tournamentId = requiredId(body.tournamentId, "турнир");
  return transaction(async (client) => {
    const player = await resolveSeasonPlayer(client, body.playerId);
    await lockFinalsRound(client, tournamentId);
    const removed = await client.query(
      `DELETE FROM season_finalists
       WHERE tournament_id = $1 AND player_id = $2
         AND NOT EXISTS (
           SELECT 1
           FROM season_match_participants participant
           JOIN season_matches match ON match.id = participant.match_id
           JOIN season_lobbies lobby ON lobby.id = match.lobby_id
           JOIN season_rounds round ON round.id = lobby.round_id
           WHERE participant.player_id = season_finalists.player_id
             AND round.tournament_id = season_finalists.tournament_id
             AND round.round_kind = 'finals'
         )
       RETURNING player_id`,
      [tournamentId, player.discord_id],
    );
    if (!removed.rowCount) {
      throw new Response(
        "Финалист не найден или уже добавлен в финальный матч",
        { status: 400 },
      );
    }
    return { ok: true };
  });
}
