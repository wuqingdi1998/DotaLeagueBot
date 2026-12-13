import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

function source(path: string) {
  return readFileSync(new URL(path, import.meta.url), "utf8");
}

const tournamentPage = source(
  "../app/tournaments/[slug]/TournamentPageView.tsx",
);
const tournamentStyles = [
  source("../app/styles/03-tournament-hero.css"),
  source("../app/styles/06-tournament-standings.css"),
  source("../app/styles/08-tournament-responsive.css"),
].join("\n");

describe("tournament footer", () => {
  it("keeps organizer management in the header and omits the bottom bar", () => {
    expect(tournamentPage).not.toContain("<TournamentFooter");
    expect(tournamentPage).toContain("organizerManageHref");
    expect(tournamentPage).toContain("?manage=1");
  });

  it("removes styles used only by the deleted promotion", () => {
    expect(tournamentStyles).not.toContain(".community-section");
  });
});
