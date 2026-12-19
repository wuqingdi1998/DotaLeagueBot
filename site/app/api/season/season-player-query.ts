import { query } from "@/lib/db";
import { publicSeasonSubstitutionVisibility } from "./season-extra-query";
import type { SeasonPlayerRow } from "./season-route-model";

export function loadSeasonPlayers(tournamentId: number, isOrganizer: boolean) {
  return query<SeasonPlayerRow>(
    `SELECT player.discord_id::text,
       COALESCE(current_player.steam_id32, player.steam_id32)::text AS dota_id,
       COALESCE(NULLIF(participant.nickname_snapshot, ''), player.ingame_name) AS nickname,
       COALESCE(NULLIF(current_player.avatar_url, ''), player.avatar_url) AS avatar_url,
       participant.standings_section,
       participant.inactive_reason, participant.rank_snapshot::int,
       participant.standings_snapshot
     FROM season_participants participant
     JOIN players player ON player.discord_id = participant.player_id
     LEFT JOIN player_identity_members identity_member
       ON identity_member.player_id = participant.player_id
     LEFT JOIN player_identities identity
       ON identity.id = identity_member.identity_id
     LEFT JOIN players current_player
       ON current_player.discord_id = identity.registered_player_id
      AND current_player.is_archived = FALSE
     WHERE participant.tournament_id = $1
       ${isOrganizer ? "" : `AND (
         participant.standings_snapshot IS NOT NULL
         OR
         EXISTS (
           SELECT 1
           FROM season_match_participants public_participant
           JOIN season_matches public_match
             ON public_match.id = public_participant.match_id
           JOIN season_lobbies public_lobby
             ON public_lobby.id = public_match.lobby_id
           JOIN season_rounds public_round
             ON public_round.id = public_lobby.round_id
           WHERE public_participant.player_id = participant.player_id
             AND public_round.tournament_id = participant.tournament_id
             AND public_round.is_visible = TRUE
             AND public_match.status IN ('published', 'completed')
         )
         OR EXISTS (
           SELECT 1
           FROM season_match_substitutions substitution
           JOIN season_matches match ON match.id = substitution.match_id
           JOIN season_lobbies lobby ON lobby.id = match.lobby_id
           JOIN season_rounds round ON round.id = lobby.round_id
           LEFT JOIN season_match_games game ON game.id = substitution.game_id
           WHERE substitution.incoming_player_id = participant.player_id
             AND round.tournament_id = participant.tournament_id
             AND (round.round_kind = 'finals' OR round.lobby_configuration_status = 'published')
             ${publicSeasonSubstitutionVisibility}
         )
         OR EXISTS (
           SELECT 1 FROM season_point_adjustments adjustment
           LEFT JOIN season_rounds adjustment_round
             ON adjustment_round.id = adjustment.round_id
           WHERE adjustment.tournament_id = participant.tournament_id
             AND adjustment.player_id = participant.player_id
             AND (
               adjustment.round_id IS NULL
               OR adjustment_round.is_visible = TRUE
             )
         )
         OR EXISTS (
           SELECT 1 FROM season_penalty_events penalty
           JOIN season_rounds penalty_round
             ON penalty_round.id = penalty.round_id
           WHERE penalty.tournament_id = participant.tournament_id
             AND penalty.player_id = participant.player_id
             AND penalty_round.is_visible = TRUE
         )
         OR EXISTS (
           SELECT 1 FROM season_finalists finalist
           JOIN season_rounds finals_round
             ON finals_round.tournament_id = finalist.tournament_id
            AND finals_round.round_kind = 'finals'
           WHERE finalist.tournament_id = participant.tournament_id
             AND finalist.player_id = participant.player_id
             AND finals_round.is_visible = TRUE
         )
       )`}
     ORDER BY nickname`,
    [tournamentId],
  );
}
