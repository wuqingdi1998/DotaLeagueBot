import { describe, expect, it } from "vitest";
import {
  readTournamentRoundSelection,
  tournamentRoundHref,
  tournamentSectionTabs,
  tournamentTabFromLocation,
  tournamentTabHref,
} from "../app/tournaments/[slug]/model/tournament-route";

describe("tournament tab routes", () => {
  it.each(tournamentSectionTabs)("gives the %s tab its own page", (tab) => {
    expect(tournamentTabHref("league-season-9", tab)).toBe(
      `/tournaments/league-season-9/${tab}`,
    );
    expect(
      tournamentTabFromLocation(
        `/tournaments/league-season-9/${tab}`,
        0,
      ),
    ).toBe(tab);
  });

  it("keeps round links compatible with existing announcements", () => {
    expect(tournamentRoundHref("league-season-9", 3)).toBe(
      "/tournaments/league-season-9?round=3",
    );
    expect(tournamentTabFromLocation("/tournaments/league-season-9", 3)).toBe(
      "round",
    );
  });
  it("opens League finals by stage even if its round number differs", () => {
    const href = tournamentRoundHref("league-season-9", "finals");
    const location = new URL(href, "https://lsesports.ru");
    expect(href).toBe("/tournaments/league-season-9?round=finals");
    expect(tournamentTabFromLocation(
      location.pathname,
      readTournamentRoundSelection(location.searchParams.get("round")),
    )).toBe("round");
    expect(tournamentTabHref("league-cup-season-9", "playoffs")).toBe(
      "/tournaments/league-cup-season-9/playoffs",
    );
  });
});
