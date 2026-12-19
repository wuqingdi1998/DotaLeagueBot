import { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, expect, it, vi } from "vitest";
import { loadSeasonPlayers } from "./season-player-query";

let database: PGlite;
vi.mock("@/lib/db", () => ({
  query: async (sql: string, values: unknown[]) => (await database.query(sql, values)).rows,
}));

beforeAll(async () => {
  database = new PGlite();
  await database.exec(`
    CREATE TABLE players (discord_id bigint, steam_id32 bigint, ingame_name text, avatar_url text, is_archived boolean);
    CREATE TABLE player_identity_members (player_id bigint, identity_id bigint);
    CREATE TABLE player_identities (id bigint, registered_player_id bigint);
    CREATE TABLE season_participants (tournament_id integer, player_id bigint, nickname_snapshot text,
      standings_section text, inactive_reason text, rank_snapshot integer, standings_snapshot jsonb);
    CREATE TABLE season_rounds (id integer, tournament_id integer, round_kind text,
      is_visible boolean, lobby_configuration_status text);
    CREATE TABLE season_lobbies (id integer, round_id integer);
    CREATE TABLE season_matches (id integer, lobby_id integer, status text);
    CREATE TABLE season_match_games (id integer, status text);
    CREATE TABLE season_match_participants (player_id bigint, match_id integer);
    CREATE TABLE season_match_substitutions (incoming_player_id bigint, match_id integer, game_id integer);
    CREATE TABLE season_point_adjustments (tournament_id integer, player_id bigint, round_id integer);
    CREATE TABLE season_penalty_events (tournament_id integer, player_id bigint, round_id integer);
    CREATE TABLE season_finalists (tournament_id integer, player_id bigint);

    INSERT INTO players (discord_id, ingame_name) VALUES
      (1, 'Match substitute'), (2, 'Game substitute'), (3, 'Hidden round substitute'),
      (4, 'Draft game substitute'), (5, 'Unpublished lobby substitute'),
      (6, 'Other season substitute'), (7, 'Draft match substitute');
    INSERT INTO season_participants (tournament_id, player_id, standings_section, inactive_reason)
      SELECT 9, discord_id, 'inactive', 'Moved by organizer' FROM players;
    INSERT INTO season_rounds VALUES
      (1, 9, 'regular', true, 'published'), (2, 9, 'regular', false, 'published'),
      (3, 9, 'regular', true, 'editing'), (4, 8, 'regular', true, 'published');
    INSERT INTO season_lobbies VALUES (1, 1), (2, 2), (3, 3), (4, 4);
    INSERT INTO season_matches VALUES
      (1, 1, 'completed'), (2, 2, 'completed'), (3, 3, 'published'),
      (4, 4, 'completed'), (5, 1, 'draft');
    INSERT INTO season_match_games VALUES (1, 'published'), (2, 'draft');
    INSERT INTO season_match_substitutions VALUES
      (1, 1, NULL), (2, 1, 1), (3, 2, NULL), (4, 1, 2), (5, 3, NULL), (6, 4, NULL), (7, 5, NULL);
  `);
}, 30000);

afterAll(async () => {
  await database?.close();
});

it("keeps the saved standings section for substitutes whose results are visible to participants", async () => {
  const publicPlayers = await loadSeasonPlayers(9, false);
  expect(publicPlayers.map(({ discord_id, standings_section, inactive_reason }) => ({
    discord_id, standings_section, inactive_reason,
  }))).toEqual([
    { discord_id: "2", standings_section: "inactive", inactive_reason: "Moved by organizer" },
    { discord_id: "1", standings_section: "inactive", inactive_reason: "Moved by organizer" },
  ]);
  expect(await loadSeasonPlayers(9, true)).toHaveLength(7);
});
