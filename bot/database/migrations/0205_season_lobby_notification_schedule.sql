CREATE FUNCTION season_lobby_mode_label()
RETURNS TEXT LANGUAGE SQL IMMUTABLE
AS $$ SELECT 'Режим: All Pick'::TEXT $$;

CREATE OR REPLACE FUNCTION sync_season_lobby_notifications(
    target_match_id BIGINT
)
RETURNS VOID
LANGUAGE plpgsql
AS $function$
BEGIN
    UPDATE season_matches AS match
    SET dota_lobby_password = LPAD(
            FLOOR(random() * 10000)::INTEGER::TEXT,
            4,
            '0'
        ),
        updated_at = NOW()
    FROM season_lobbies AS lobby
    JOIN season_rounds AS round ON round.id = lobby.round_id
    WHERE match.id = target_match_id
      AND match.lobby_id = lobby.id
      AND round.round_kind = 'regular'
      AND round.lobby_configuration_status = 'published'
      AND match.dota_lobby_password IS NULL;

    UPDATE season_lobby_notification_outbox
    SET status = 'cancelled', updated_at = NOW()
    WHERE match_id = target_match_id
      AND status IN ('pending', 'failed');

    INSERT INTO season_lobby_notification_outbox (
        match_id,
        discord_id,
        audience,
        title,
        message,
        scheduled_for
    )
    SELECT
        match.id,
        participant.player_id,
        CASE
            WHEN participant.player_id = match.host_player_id THEN 'host'
            ELSE 'player'
        END,
        CASE
            WHEN participant.player_id = match.host_player_id
                THEN 'Матч скоро начнется! Вы – хост лобби'
            ELSE 'Матч скоро начнётся!'
        END,
        CASE
            WHEN participant.player_id = match.host_player_id THEN format(
                E'Создайте лобби в Dota 2 со следующими данными:\n\nНазвание: **%s**\nПароль: **%s**\n%s\n\nНе изменяйте название и пароль – по этим данным будут подключаться игроки.\n\nСтраница лобби на сайте:\n[Открыть лобби](%s)',
                lobby.name,
                match.dota_lobby_password,
                season_lobby_mode_label(),
                RTRIM(settings.public_base_url, '/')
                    || '/season-lobby/' || match.id
            )
            ELSE format(
                E'Подключитесь к лобби в Dota 2:\n\nНазвание: **%s**\nПароль: **%s**\n%s\n\nЕсли лобби ещё не появилось, подождите немного – хост создаёт его.\n\nСтраница лобби на сайте:\n[Открыть лобби](%s)',
                lobby.name,
                match.dota_lobby_password,
                season_lobby_mode_label(),
                RTRIM(settings.public_base_url, '/')
                    || '/season-lobby/' || match.id
            )
        END,
        CASE
            WHEN participant.player_id = match.host_player_id
                THEN GREATEST(NOW(), round_schedule.first_match_at - INTERVAL '10 minutes')
            ELSE COALESCE(lobby.scheduled_at, match.scheduled_at) - INTERVAL '2 minutes'
        END
    FROM season_matches AS match
    JOIN season_lobbies AS lobby ON lobby.id = match.lobby_id
    JOIN season_rounds AS round ON round.id = lobby.round_id
    JOIN season_lobby_announcement_settings AS settings
      ON settings.tournament_id = round.tournament_id
    JOIN season_match_room_players AS participant
      ON participant.match_id = match.id
    CROSS JOIN LATERAL (
        SELECT MIN(COALESCE(first_lobby.scheduled_at, first_match.scheduled_at)) AS first_match_at
        FROM season_lobbies AS first_lobby
        JOIN season_matches AS first_match ON first_match.lobby_id = first_lobby.id
        WHERE first_lobby.round_id = round.id
          AND first_lobby.status <> 'cancelled'
          AND first_match.status <> 'cancelled'
    ) AS round_schedule
    WHERE match.id = target_match_id
      AND round.round_kind = 'regular'
      AND round.lobby_configuration_status = 'published'
      AND lobby.status NOT IN ('completed', 'cancelled')
      AND match.status NOT IN ('completed', 'cancelled')
      AND COALESCE(lobby.scheduled_at, match.scheduled_at) > NOW()
      AND match.host_player_id IS NOT NULL
      AND EXISTS (
          SELECT 1
          FROM season_match_room_players AS host
          WHERE host.match_id = match.id
            AND host.player_id = match.host_player_id
      )
    ON CONFLICT (match_id, discord_id, audience) DO UPDATE
    SET title = EXCLUDED.title,
        message = EXCLUDED.message,
        scheduled_for = EXCLUDED.scheduled_for,
        status = CASE
            WHEN season_lobby_notification_outbox.status = 'sent' THEN 'sent'
            ELSE 'pending'
        END,
        attempts = CASE
            WHEN season_lobby_notification_outbox.status = 'sent'
                THEN season_lobby_notification_outbox.attempts
            ELSE 0
        END,
        last_error = CASE
            WHEN season_lobby_notification_outbox.status = 'sent'
                THEN season_lobby_notification_outbox.last_error
            ELSE NULL
        END,
        updated_at = NOW();
END
$function$;

SELECT sync_season_lobby_notifications(match.id)
FROM season_matches AS match
JOIN season_lobbies AS lobby ON lobby.id = match.lobby_id
JOIN season_rounds AS round ON round.id = lobby.round_id
JOIN season_lobby_announcement_settings AS settings
  ON settings.tournament_id = round.tournament_id
WHERE round.round_kind = 'regular'
  AND round.lobby_configuration_status = 'published'
  AND (
      COALESCE(lobby.scheduled_at, match.scheduled_at) > NOW()
      OR EXISTS (
          SELECT 1
          FROM season_lobby_notification_outbox AS notification
          WHERE notification.match_id = match.id AND notification.status = 'pending'
      )
  );

UPDATE channel_announcement_outbox
SET content = content || E'\n' || season_lobby_mode_label()
WHERE status = 'pending'
  AND (
      dedupe_key LIKE 'season-lobby-published-tournament-%'
      OR dedupe_key LIKE 'season9-lobby-preview-round-%'
  );
