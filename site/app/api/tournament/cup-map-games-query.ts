export const CUP_MAP_GAMES_SQL = `COALESCE((
  SELECT json_agg(json_build_object(
    'game_number', map.game_number::int,
    'dota_match_id', map.dota_match_id
  ) ORDER BY map.game_number)
  FROM unnest(m.cup_map_match_ids) WITH ORDINALITY AS map(dota_match_id, game_number)
  WHERE map.dota_match_id IS NOT NULL AND map.game_number <= m.best_of
), '[]'::json)`;
