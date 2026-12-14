import type { PoolClient } from "pg";
import { SEASON_FINALS_LOBBY_COUNT } from "@/lib/season-finals";

export async function setFinalsLobbyPublication(
  client: PoolClient,
  roundId: number,
  isPublished: boolean,
) {
  const matches = await client.query<{ id: number; status: string }>(
    `SELECT match.id::int, match.status FROM season_matches match
     JOIN season_lobbies lobby ON lobby.id = match.lobby_id
     WHERE lobby.round_id = $1
     ORDER BY match.id FOR UPDATE OF match`,
    [roundId],
  );
  const previousStatus = isPublished ? "draft" : "published";
  if (matches.rows.length !== SEASON_FINALS_LOBBY_COUNT ||
      matches.rows.some((match) => match.status !== previousStatus)) {
    throw new Response("Проверьте статус обоих финальных матчей", { status: 409 });
  }
  const matchIds = matches.rows.map((match) => match.id);
  if (!isPublished) {
    const started = await client.query(
      `SELECT 1 FROM season_match_rooms WHERE match_id = ANY($1::bigint[])
       UNION ALL
       SELECT 1 FROM season_match_games WHERE match_id = ANY($1::bigint[])
       LIMIT 1`,
      [matchIds],
    );
    if (started.rowCount) {
      throw new Response("Публикацию нельзя отменить после открытия игровой комнаты или добавления карт", {
        status: 409,
      });
    }
  }
  await client.query(
    `UPDATE season_matches SET status = $2, updated_at = NOW()
     WHERE id = ANY($1::bigint[])`,
    [matchIds, isPublished ? "published" : "draft"],
  );
}
