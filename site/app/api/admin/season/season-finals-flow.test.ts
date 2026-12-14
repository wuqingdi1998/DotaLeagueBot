import { PGlite } from "@electric-sql/pglite";
import type { PoolClient } from "pg";
import { afterAll, beforeAll, expect, it, vi } from "vitest";
import { SEASON_FINALS_PLAYER_LIMIT } from "@/lib/season-finals";
import { deleteSeasonFinalist, saveSeasonFinalist } from "./season-finalist-actions";
import { updateSeasonLobbyConfiguration } from "./season-lobby-configuration-actions";

const { transaction } = vi.hoisted(() => ({ transaction: vi.fn() }));
vi.mock("@/lib/db", () => ({ transaction }));
vi.mock("./season-lobby-announcement-actions", () => ({
  queueSeasonLobbyPublishedAnnouncement: vi.fn(),
}));
vi.mock("./season-lobby-notification-actions", () => ({
  syncSeasonRoundLobbyNotifications: vi.fn(),
}));
vi.mock("./season-lobby-team-name-settings", () => ({
  applyConfiguredSeasonLobbyTeamNames: vi.fn(),
}));

let database: PGlite;

beforeAll(async () => {
  database = new PGlite();
  await database.exec(`
    CREATE TABLE tournaments (id bigint PRIMARY KEY, tournament_type text);
    CREATE TABLE season_rounds (id bigint PRIMARY KEY, tournament_id bigint,
      round_kind text, lobby_configuration_status text, status text,
      is_visible bool, updated_at timestamptz);
    CREATE TABLE close_events (id bigint, tournament_id bigint, series text);
    CREATE TABLE players (discord_id bigint PRIMARY KEY, steam_id32 bigint, ingame_name text,
      is_archived bool, internal_rating int, rank_tier int);
    CREATE TABLE season_participants (tournament_id bigint, player_id bigint,
      PRIMARY KEY (tournament_id, player_id));
    CREATE TABLE season_finalists (tournament_id bigint, player_id bigint, seed int, note text,
      PRIMARY KEY (tournament_id, player_id));
    CREATE TABLE season_lobbies (id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
      round_id bigint, name text, sort_order int, status text);
    CREATE TABLE season_matches (id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
      lobby_id bigint, team_a_name text, team_b_name text, best_of int, status text,
      sort_order int, host_player_id bigint, updated_at timestamptz);
    CREATE TABLE season_match_participants (match_id bigint, player_id bigint,
      team_side text, tier_snapshot int, slot_number int, PRIMARY KEY (match_id, player_id));
    CREATE TABLE season_match_rooms (match_id bigint);
    CREATE TABLE season_match_games (match_id bigint);
    CREATE VIEW season_match_room_players AS SELECT match_id, player_id FROM season_match_participants;
    CREATE TABLE tournament_audit_log (tournament_id bigint, actor_discord_id bigint,
      action text, entity_type text, entity_id text, details jsonb);
    INSERT INTO tournaments VALUES (1, 'seasonal');
    INSERT INTO season_rounds VALUES (2, 1, 'finals', 'none', 'planned', FALSE);
    INSERT INTO players SELECT id, id - 10000, 'Player ' || id, FALSE, 8, 0
      FROM generate_series(10001, 10021) id;
  `);
  transaction.mockImplementation(async (work: (client: PoolClient) => Promise<unknown>) =>
    database.transaction((client) => work({
      query: async (sql: string, values?: unknown[]) => {
        const result = await client.query(sql, values);
        return { rows: result.rows, rowCount: result.affectedRows || result.rows.length };
      },
    } as PoolClient)),
  );
}, 30_000);

afterAll(async () => { await database.close(); });

const finalist = (index: number) => ({ tournamentId: 1, playerId: String(10000 + index) });
const lobby = (action: string, extra = {}) =>
  updateSeasonLobbyConfiguration({ roundId: 2, action, ...extra }, null);

it("opens the roster, creates two draft lobbies, and publishes only confirmed lineups", async () => {
  await saveSeasonFinalist(finalist(1));
  expect((await database.query("SELECT is_visible FROM season_rounds")).rows)
    .toEqual([{ is_visible: true }]);
  await database.exec("UPDATE season_finalists SET seed = 1, note = 'Legacy'");
  for (let index = 2; index <= SEASON_FINALS_PLAYER_LIMIT; index++) {
    await saveSeasonFinalist(finalist(index));
  }
  await saveSeasonFinalist(finalist(1));
  expect((await database.query("SELECT seed, note FROM season_finalists WHERE player_id = 10001")).rows)
    .toEqual([{ seed: 1, note: "Legacy" }]);
  await expect(saveSeasonFinalist(finalist(21))).rejects.toMatchObject({ status: 400 });

  await lobby("create");
  expect((await database.query("SELECT status, best_of FROM season_matches ORDER BY id")).rows)
    .toEqual([{ status: "draft", best_of: 1 }, { status: "draft", best_of: 1 }]);
  await expect(lobby("create")).rejects.toMatchObject({ status: 409 });
  await expect(lobby("add")).rejects.toMatchObject({ status: 409 });
  await expect(lobby("assign", {
    ...finalist(21), matchId: 1, teamSide: "a", slotNumber: 1,
  })).rejects.toMatchObject({ status: 400 });
  await expect(lobby("lock")).rejects.toMatchObject({ status: 409 });

  for (let index = 0; index < SEASON_FINALS_PLAYER_LIMIT; index++) {
    await lobby("assign", {
      ...finalist(index + 1),
      matchId: 1 + Math.floor(index / 10),
      teamSide: index % 10 < 5 ? "a" : "b",
      slotNumber: 1 + index % 5,
    });
  }
  await expect(deleteSeasonFinalist(finalist(1))).rejects.toMatchObject({ status: 400 });
  await lobby("assign", { ...finalist(1), matchId: null });
  await deleteSeasonFinalist(finalist(1));
  await saveSeasonFinalist(finalist(1));
  await lobby("assign", { ...finalist(1), matchId: 1, teamSide: "a", slotNumber: 1 });
  await lobby("lock");
  await expect(lobby("publish")).rejects.toMatchObject({ status: 409 });
  await database.exec("UPDATE season_matches SET host_player_id = CASE id WHEN 1 THEN 10001 ELSE 10011 END");
  await lobby("publish");
  expect((await database.query("SELECT DISTINCT status FROM season_matches")).rows)
    .toEqual([{ status: "published" }]);
  await lobby("unpublish");
  expect((await database.query("SELECT DISTINCT status FROM season_matches")).rows)
    .toEqual([{ status: "draft" }]);
  await lobby("publish");
  await database.exec("UPDATE season_matches SET status = 'completed' WHERE id = 1");
  await expect(lobby("unpublish")).rejects.toMatchObject({ status: 409 });
});

it("still creates one regular close lobby in its configured format", async () => {
  await database.exec(`
    INSERT INTO tournaments VALUES (2, 'seasonal');
    INSERT INTO season_rounds VALUES (3, 2, 'regular', 'none', 'planned', TRUE);
    INSERT INTO close_events VALUES (1, 2, '3');
  `);
  await updateSeasonLobbyConfiguration({ roundId: 3, action: "create" }, null);
  const matches = await database.query(`
    SELECT match.best_of FROM season_matches match
    JOIN season_lobbies lobby ON lobby.id = match.lobby_id
    WHERE lobby.round_id = 3
  `);
  expect(matches.rows).toEqual([{ best_of: 3 }]);
});
