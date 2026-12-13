import { PlatformShell } from "./tournaments/TournamentsHub";
import { CommunityHome } from "./home/sections/CommunityHome";
import { getUpcomingHomeEvents } from "./home/model/upcoming-events";
import { loadCupFinalDate } from "./home/services/cup-final-date";
import { listSeasonCalendarEvents } from "./calendar/services/calendar-events";
import { getSession } from "@/lib/auth";
import { moscowDateKey } from "@/lib/moscow-date-time";

export default async function HomePage() {
  const [user, events, cupFinalDate] = await Promise.all([
    getSession(),
    listSeasonCalendarEvents().catch((error: unknown) => {
      console.error("Could not load the home calendar", error);
      return null;
    }),
    loadCupFinalDate().catch((error: unknown) => {
      console.error("Could not load the cup final date", error);
      return null;
    }),
  ]);

  return (
    <PlatformShell user={user} isCommunityHome>
      <CommunityHome events={events && getUpcomingHomeEvents(events, moscowDateKey(), cupFinalDate)} />
    </PlatformShell>
  );
}
