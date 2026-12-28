import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { formatHomeEventDates, getUpcomingHomeEvents } from "../app/home/model/upcoming-events";
import type { SeasonCalendarEvent } from "./season-calendar";

const home = readFileSync(new URL("../app/home/sections/CommunityHome.tsx", import.meta.url), "utf8");

function event(id: number, date: string, title: string, url: string | null = null): SeasonCalendarEvent {
  return { id, date, title, url, color: "#00C3FF" };
}

describe("community home", () => {
  it("keeps the calendar and both seasonal entry points on the home screen", () => {
    expect(home).toContain("Турниры <span>по Dota 2</span>");
    expect(home).toContain("Смотреть календарь");
    expect(home).toContain('href={leagueOverview.calendarHref}');
    expect(home).toContain('href={leagueOverview.tournamentHref}>Сезонная лига');
    expect(home).toContain('href={tournamentTabHref(leagueCupOverview.linkId, "overview")}>Кубок лиги');
    expect(home).toContain('href={url ?? leagueOverview.calendarHref}');
  });

  it("opens participation steps, registration and organizer contact from the home button", () => {
    expect(home).toMatch(/<details className="community-hero-help">\s*<summary>Как принять участие/);
    expect(home).toContain("https://discord.gg/lsesports");
    expect(home).toContain("#регистрация");
    expect(home).toContain('<Link href="/tournaments">турнир</Link>');
    expect(home).toContain("@frokeng");
  });

  it("groups current multi-day events and skips past events", () => {
    const cup = "Финал Linken's Sphere Esports League Cup Season 9";
    const league = "Финалы Linken's Sphere Esports 5x5 League Season 9";
    const events = [
      event(1, "2026-12-10", "Прошедший тур"),
      event(2, "2026-12-13", cup),
      event(3, "2026-12-11", cup),
      event(4, "2026-12-12", cup),
      event(5, "2026-12-18", league, "/tournaments/league"),
      event(6, "2026-12-19", league, "/tournaments/league"),
      event(7, "2026-12-21", "Другой турнир"),
    ];
    expect(getUpcomingHomeEvents(events, "2026-12-12")).toEqual([
      { id: 2, startDate: "2026-12-13", endDate: "2026-12-13", title: "Гранд-финал Кубка лиги", url: "/tournaments/league-cup-season-9/playoffs" },
      { id: 5, startDate: "2026-12-18", endDate: "2026-12-19", title: "Финалы лиги 5×5", url: "/tournaments/league-season-9?round=finals" },
      { id: 7, startDate: "2026-12-21", endDate: "2026-12-21", title: "Другой турнир", url: null },
    ]);
    expect(formatHomeEventDates("2026-12-13", "2026-12-13")).toBe("13 декабря");
    expect(formatHomeEventDates("2026-12-11", "2026-12-13")).toMatch(/11\s*–\s*13\s+дек/);
  });

  it("shows at most the eight earliest upcoming events", () => {
    const events = Array.from({ length: 10 }, (_, index) =>
      event(index + 1, `2027-01-${index + 10}`, `Турнир ${index + 1}`),
    ).reverse();
    expect(getUpcomingHomeEvents(events, "2027-01-11").map(item => item.id))
      .toEqual([2, 3, 4, 5, 6, 7, 8, 9]);
  });

  it("uses the confirmed match day rather than the calendar's final weekend", () => {
    const events = [
      event(1, "2026-12-12", "Финал Кубка лиги"),
      event(2, "2026-12-13", "Гранд-финал Кубка лиги"),
      event(3, "2026-12-15", "Другой турнир"),
    ];
    expect(getUpcomingHomeEvents(events, "2026-12-13", "2026-12-14")).toMatchObject([
      { title: "Гранд-финал Кубка лиги", startDate: "2026-12-14", endDate: "2026-12-14" },
      { title: "Другой турнир" },
    ]);
    expect(getUpcomingHomeEvents(events, "2026-12-15", "2026-12-14")).toMatchObject([
      { title: "Другой турнир" },
    ]);
  });

  it("keeps separate occurrences of an event and handles an empty calendar", () => {
    const events = [
      event(1, "2026-12-01", "Турнир"),
      event(2, "2026-12-03", "Турнир"),
    ];
    expect(getUpcomingHomeEvents(events, "2026-12-02")).toMatchObject([
      { id: 2, startDate: "2026-12-03", endDate: "2026-12-03" },
    ]);
    expect(getUpcomingHomeEvents([], "2026-12-02")).toEqual([]);
  });
});
