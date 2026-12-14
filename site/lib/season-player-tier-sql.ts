export const seasonPlayerTierSql = `COALESCE(
  NULLIF(player.internal_rating, 0),
  CASE
    WHEN player.rank_tier >= 10 THEN player.rank_tier / 10
    WHEN player.rank_tier > 0 THEN player.rank_tier
  END
)::int`;
