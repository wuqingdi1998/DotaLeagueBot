import type { SeasonCalendarEvent } from "@/lib/season-calendar";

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

  return ranges.filter((event) => event.endDate >= today).slice(0, 2).map((event) => ({
    ...event,
    title: event.title
      .replace(/^Финал Linken's Sphere Esports League Cup Season \d+$/, "Финал Кубка лиги")
      .replace(/^Финалы Linken's Sphere Esports 5x5 League Season \d+$/, "Финалы лиги 5×5"),
  }));
}
