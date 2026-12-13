import { leagueCupOverview } from "@/app/season/model/season-overview-model";
import { one } from "@/lib/db";
import { moscowDateKey } from "@/lib/moscow-date-time";

export async function loadCupFinalDate(): Promise<string | null> {
  const match = await one<{ scheduled_at: Date }>(
    `SELECT m.scheduled_at
     FROM tournament_matches m
     JOIN tournaments t ON t.id = m.tournament_id
     WHERE t.slug = $1 AND m.bracket_side = 'grand_final' AND m.scheduled_at IS NOT NULL
     ORDER BY m.scheduled_at DESC, m.id DESC
     LIMIT 1`,
    [leagueCupOverview.linkId],
  );
  return match ? moscowDateKey(match.scheduled_at) : null;
}
