import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import type { PoolClient } from "pg";
import { expect, it } from "vitest";

import { queueSeasonLobbyPublishedAnnouncement } from
  "@/app/api/admin/season/season-lobby-announcement-actions";
import { syncSeasonLobbyGroupNotifications } from
  "@/app/api/admin/season/season-lobby-notification-actions";

function migration(name: string) {
  return readFileSync(new URL(`../../bot/database/migrations/${name}.sql`, import.meta.url), "utf8");
}

it("schedules the round's hosts together and the players by lobby start", async () => {
  const db = new PGlite();
  try {
    await db.exec(`
      CREATE TABLE players (discord_id bigint PRIMARY KEY);
      CREATE TABLE tournaments (id bigint, slug text);
      CREATE TABLE season_rounds (id bigint, tournament_id bigint, round_kind text,
        lobby_configuration_status text, round_number int, scheduled_at timestamptz);
      CREATE TABLE season_lobbies (id bigint, round_id bigint, name text,
        status text, scheduled_at timestamptz);
      CREATE TABLE season_matches (id bigint PRIMARY KEY, lobby_id bigint,
        status text, scheduled_at timestamptz, host_player_id bigint, updated_at timestamptz);
      CREATE TABLE season_match_room_players (match_id bigint, player_id bigint);
      CREATE TABLE season_lobby_announcement_settings (tournament_id bigint,
        public_base_url text, channel_id bigint, announcement_name text, time_zone text,
        attachment_prefix text, report_recipient_id bigint, report_audience_name text);
      CREATE TABLE channel_announcement_outbox (dedupe_key text UNIQUE, content text,
        status text DEFAULT 'pending', channel_id bigint, attachment_name text,
        report_recipient_id bigint, report_description text, report_status text);
      INSERT INTO players VALUES (1), (2), (3), (4);
      INSERT INTO tournaments VALUES (1, 'demo');
      INSERT INTO season_rounds VALUES
        (1, 1, 'regular', 'published', 1, NOW() + INTERVAL '1 hour');
      INSERT INTO season_lobbies VALUES
        (10, 1, 'Первое лобби', 'scheduled', NOW() + INTERVAL '1 hour'),
        (11, 1, 'Второе лобби', 'scheduled', NULL),
        (12, 1, 'Отменённое лобби', 'cancelled', NOW() + INTERVAL '3 minutes'),
        (13, 1, 'Время неизвестно', 'draft', NULL);
      INSERT INTO season_matches (id, lobby_id, status, scheduled_at, host_player_id)
      VALUES (100, 10, 'published', NOW() + INTERVAL '5 minutes', 1),
             (101, 11, 'published', NOW() + INTERVAL '2 hours', 3),
             (102, 12, 'published', NULL, 1),
             (103, 13, 'published', NULL, 1);
      INSERT INTO season_match_room_players VALUES
        (100, 1), (100, 2), (101, 3), (101, 4), (102, 1), (103, 1);
      INSERT INTO season_lobby_announcement_settings VALUES
        (1, 'https://example.com', 1, 'LSE', 'Europe/Moscow', 'Lob', NULL, NULL);
      INSERT INTO channel_announcement_outbox (dedupe_key, content)
      VALUES ('season-lobby-published-tournament-1-round-2', 'Составы опубликованы');
    `);
    await db.exec(migration("0132_season_lobby_start_notifications"));
    await db.exec(migration("0205_season_lobby_notification_schedule"));

    const client = { query: db.query.bind(db) } as unknown as PoolClient;
    const readNotifications = () => db.query<{
      match_id: number;
      audience: string;
      scheduled_for: Date;
      message: string;
      password: string;
      status: string;
    }>(`
      SELECT match_id, audience, scheduled_for, message,
             match.dota_lobby_password AS password, notification.status
      FROM season_lobby_notification_outbox notification
      JOIN season_matches match ON match.id = notification.match_id
      WHERE notification.status IN ('pending', 'sent')
      ORDER BY match_id, audience
    `);

    const start = await db.query<{ first_start: Date; second_start: Date }>(`
      SELECT lobby.scheduled_at AS first_start, match.scheduled_at AS second_start
      FROM season_lobbies lobby CROSS JOIN season_matches match
      WHERE lobby.id = 10 AND match.id = 101
    `);
    const { first_start: firstStart, second_start: secondStart } = start.rows[0];
    const minutes = 60_000;
    const initial = (await readNotifications()).rows;
    expect(initial.map(({ match_id, audience, scheduled_for }) =>
      [match_id, audience, scheduled_for.getTime()])).toEqual([
      [100, "host", firstStart.getTime() - 10 * minutes],
      [100, "player", firstStart.getTime() - 2 * minutes],
      [101, "host", firstStart.getTime() - 10 * minutes],
      [101, "player", secondStart.getTime() - 2 * minutes],
    ]);
    for (const { message, password, match_id } of initial) {
      expect(password).toMatch(/^\d{4}$/);
      expect(message).toContain(`Пароль: **${password}**\nРежим: All Pick`);
      expect(message).toContain(`https://example.com/season-lobby/${match_id}`);
    }

    await db.transaction(async (transaction) => {
      await transaction.exec(`
        UPDATE season_lobby_notification_outbox SET status = 'sent'
        WHERE match_id = 100 AND audience = 'host';
        UPDATE season_lobbies SET scheduled_at = NOW() + INTERVAL '1 minute'
        WHERE id = 10;
      `);
      const transactionClient = {
        query: transaction.query.bind(transaction),
      } as unknown as PoolClient;
      await syncSeasonLobbyGroupNotifications(transactionClient, 10);
      const late = await transaction.query<{
        match_id: number;
        audience: string;
        status: string;
        is_due: boolean;
      }>(`
        SELECT match_id, audience, status, scheduled_for <= NOW() AS is_due
        FROM season_lobby_notification_outbox
        WHERE status IN ('pending', 'sent')
        ORDER BY match_id, audience
      `);
      expect(late.rows).toEqual([
        { match_id: 100, audience: "host", status: "sent", is_due: true },
        { match_id: 100, audience: "player", status: "pending", is_due: true },
        { match_id: 101, audience: "host", status: "pending", is_due: true },
        { match_id: 101, audience: "player", status: "pending", is_due: false },
      ]);
    });

    await queueSeasonLobbyPublishedAnnouncement(client, 1);
    const publicAnnouncements = await db.query<{ content: string }>(
      "SELECT content FROM channel_announcement_outbox",
    );
    expect(publicAnnouncements.rows).toHaveLength(2);
    for (const { content } of publicAnnouncements.rows) {
      expect(content).toMatch(/\nРежим: All Pick$/);
    }
  } finally {
    await db.close();
  }
}, 30_000);
