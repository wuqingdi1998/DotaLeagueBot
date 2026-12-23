import type { Metadata } from "next";
import { PlatformShell } from "@/app/tournaments/TournamentsHub";
import { getSession } from "@/lib/auth";
import { moscowDateKey } from "@/lib/moscow-date-time";
import { SeasonCalendarPage } from "./sections/SeasonCalendarPage";
import { getCalendarSchedule, listSeasonCalendarEvents } from "./services/calendar-events";

export const dynamic = "force-dynamic";

export function generateMetadata(): Metadata {
  return { title: getCalendarSchedule().title };
}

export default async function CalendarPage() {
  const currentMoscowDate = moscowDateKey();
  const [user, events] = await Promise.all([
    getSession(),
    listSeasonCalendarEvents(),
  ]);
  return (
    <PlatformShell user={user}>
      <SeasonCalendarPage
        currentMoscowDate={currentMoscowDate}
        initialEvents={events}
        schedule={getCalendarSchedule()}
        isOrganizer={Boolean(user?.isAdmin)}
      />
    </PlatformShell>
  );
}
