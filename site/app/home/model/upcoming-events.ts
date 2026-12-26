import { seasonCalendar, type SeasonCalendarEvent } from "@/lib/season-calendar";
import { leagueCupOverview } from "@/app/season/model/season-overview-model";
import { seasonNineSlug } from "@/lib/season-standings-order";
import { tournamentRoundHref, tournamentTabHref } from "@/app/tournaments/[slug]/model/tournament-route";

export type UpcomingHomeEvent = Pick<SeasonCalendarEvent, "id" | "title" | "url"> & {
  startDate: string;
  endDate: string;
};

const upcomingHomeEventLimit = 6;

const dateFormat = new Intl.DateTimeFormat("ru-RU", {
  day: "numeric",
  month: "short",
  timeZone: "UTC",
});

const singleDateFormat = new Intl.DateTimeFormat("ru-RU", {
  day: "numeric",
  month: "long",
  timeZone: "UTC",
});

export function formatHomeEventDates(startDate: string, endDate: string) {
  if (startDate === endDate) return singleDateFormat.format(new Date(startDate));
  return dateFormat.formatRange(new Date(startDate), new Date(endDate)).replaceAll(".", "");
}

export function getUpcomingHomeEvents(
  events: SeasonCalendarEvent[],
  today: string,
  cupFinalDate?: string | null,
) {
  const ranges: UpcomingHomeEvent[] = [];
  const previousByEvent = new Map<string, UpcomingHomeEvent>();
  let cupFinal: UpcomingHomeEvent | undefined;
  for (const { id, title, url, date } of [...events].sort((a, b) => a.date.localeCompare(b.date))) {
    if (isCupFinal(title.trim())) {
      const finalDate = cupFinalDate ?? date;
      cupFinal = { id, title: "Гранд-финал Кубка лиги", url: tournamentTabHref(leagueCupOverview.linkId, "playoffs"), startDate: finalDate, endDate: finalDate };
      continue;
    }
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

  if (cupFinal) ranges.push(cupFinal);
  return ranges
    .filter((event) => event.endDate >= today)
    .sort((left, right) => left.startDate.localeCompare(right.startDate))
    .slice(0, upcomingHomeEventLimit)
    .map(linkLeagueFinals);
}

function isCupFinal(title: string) {
  return /^(?:Гран[дт]-)?финал кубка лиги$/i.test(title) ||
    title === `Финал Linken's Sphere Esports League Cup Season ${seasonCalendar.seasonNumber}`;
}

function linkLeagueFinals(event: UpcomingHomeEvent): UpcomingHomeEvent {
  const title = event.title.trim();
  if (title === "Финалы лиги 5×5" || title === `Финалы Linken's Sphere Esports 5x5 League Season ${seasonCalendar.seasonNumber}`) {
    return { ...event, title: "Финалы лиги 5×5", url: tournamentRoundHref(seasonNineSlug, "finals") };
  }
  return event;
}
