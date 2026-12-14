WITH podium_medals AS (
    SELECT DISTINCT
        roster.player_id,
        tournament.id AS tournament_id,
        CASE result.placement
            WHEN 1 THEN 'gold'
            WHEN 2 THEN 'silver'
            WHEN 3 THEN 'bronze'
        END AS medal_type,
        tournament.name AS title,
        result.placement::text || '-е место в сезонном кубке' AS description,
        tournament.end_at AS awarded_at
    FROM tournaments AS tournament
    JOIN tournament_team_applications AS application
      ON application.tournament_id = tournament.id
    JOIN tournament_team_results AS result
      ON result.application_id = application.id
    JOIN tournament_roster_snapshots AS roster
      ON roster.application_id = application.id
    WHERE tournament.slug = 'league-cup-season-9'
      AND tournament.tournament_type = 'seasonal_cup'
      AND tournament.end_at < NOW()
      AND application.status = 'approved'
      AND result.placement BETWEEN 1 AND 3
      AND roster.player_id IS NOT NULL
      AND roster.role <> 'coach'
)
INSERT INTO player_medals (
    player_id, tournament_id, medal_type, title, description, awarded_at
)
SELECT player_id, tournament_id, medal_type, title, description, awarded_at
FROM podium_medals AS medal
WHERE NOT EXISTS (
    SELECT 1
    FROM player_medals AS existing
    WHERE existing.player_id = medal.player_id
      AND existing.tournament_id = medal.tournament_id
      AND existing.medal_type = medal.medal_type
);
