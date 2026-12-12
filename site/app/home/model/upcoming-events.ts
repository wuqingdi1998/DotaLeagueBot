import { seasonCalendar, type SeasonCalendarEvent } from "@/lib/season-calendar";
import { leagueCupOverview } from "@/app/season/model/season-overview-model";
import { seasonNineSlug } from "@/lib/season-standings-order";
import { tournamentRoundHref, tournamentTabHref } from "@/app/tournaments/[slug]/model/tournament-route";

export type UpcomingHomeEvent = Pick<SeasonCalendarEvent, "id" | "title" | "url"> & {
  startDate: string;
  endDate: string;
};

const dateFormat = new Intl.DateTimeFormat("ru-RU", {
  day: "numeric",
  month: "short",
  timeZone: "UTC",
});

export function formatHomeEventDates(startDate: string, endDate: string) {
  return dateFormat.formatRange(new Date(startDate), new Date(endDate)).replaceAll(".", "");
}

export function getUpcomingHomeEvents(events: SeasonCalendarEvent[], today: string) {
  const ranges: UpcomingHomeEvent[] = [];
  const previousByEvent = new Map<string, UpcomingHomeEvent>();
  for (const { id, title, url, date } of [...events].sort((a, b) => a.date.localeCompare(b.date))) {
    const key = JSON.stringify([title, url]);
    const previous = previousByEvent.get(key);
    const dayGap = previous ? Date.parse(date) - Date.parse(previous.endDate) : Infinity;
    if (previous && dayGap <= 86_400_000) {
      previous.endDate = date;
      continue;
    }
    const range = { id, title, url, startDate: date, endDate: date };
    ranges.push(range);
    previousByEvent.set(key, range);
  }

  return ranges.filter((event) => event.endDate >= today).slice(0, 2).map(linkFinals);
}

function linkFinals(event: UpcomingHomeEvent): UpcomingHomeEvent {
  const title = event.title.trim();
  if (title === "Финал Кубка лиги" || title === `Финал Linken's Sphere Esports League Cup Season ${seasonCalendar.seasonNumber}`) {
    return { ...event, title: "Финал Кубка лиги", url: tournamentTabHref(leagueCupOverview.linkId, "playoffs") };
  }
  if (title === "Финалы лиги 5×5" || title === `Финалы Linken's Sphere Esports 5x5 League Season ${seasonCalendar.seasonNumber}`) {
    return { ...event, title: "Финалы лиги 5×5", url: tournamentRoundHref(seasonNineSlug, "finals") };
  }
  return event;
}
