ALTER TABLE tournament_matches
  ADD COLUMN IF NOT EXISTS cup_map_match_ids text[] NOT NULL DEFAULT '{}';
