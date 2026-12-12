import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const globals = readFileSync(
  new URL("../app/globals.css", import.meta.url),
  "utf8",
);
const mobileDensity = readFileSync(
  new URL("../app/styles/10-public-mobile-density.css", import.meta.url),
  "utf8",
);

describe("mobile density on main public pages", () => {
  it("loads one shared mobile module after the home and directory styles", () => {
    expect(globals).toContain('import "./styles/10-public-mobile-density.css"');
    expect(globals.indexOf("10-public-mobile-density.css")).toBeGreaterThan(
      globals.indexOf("11-tournament-directory.css"),
    );
  });

  it("uses one readable heading and copy scale across the main pages", () => {
    expect(mobileDensity).toMatch(/@media \(max-width: 760px\)/);
    expect(mobileDensity).toMatch(/--mobile-page-heading:\s*34px/);
    expect(mobileDensity).toMatch(/--mobile-page-copy:\s*15px/);
    expect(mobileDensity).toMatch(
      /\.platform-shell \.directory-hero h1,[\s\S]*\.platform-shell \.hall-hero h1,[\s\S]*\.platform-shell \.boosty-hero h1[\s\S]*font-size:\s*var\(--mobile-page-heading\)/,
    );
  });

  it("removes oversized mobile blocks without touching profile selectors", () => {
    const directory = readFileSync(
      new URL("../app/styles/11-tournament-directory.css", import.meta.url),
      "utf8",
    );
    expect(directory).toMatch(
      /@media \(max-width: 760px\)[\s\S]*?\.tournament-card-row\s*\{[^}]*min-height:\s*90px;[^}]*padding:\s*9px 48px 8px 10px;/,
    );
    expect(mobileDensity).not.toContain(".tournament-card-row");
    expect(mobileDensity).toMatch(
      /\.platform-shell \.hall-medal-table\s*\{[^}]*--hall-row-height:\s*56px/,
    );
    expect(mobileDensity).toMatch(
      /\.platform-shell \.participants-row\s*\{[^}]*min-height:\s*54px/,
    );
    expect(mobileDensity).not.toMatch(/player-profile|archive-player/);
  });

  it("keeps three participant dropdowns on compact phones and hides tier buttons", () => {
    const filters = readFileSync(
      new URL("../app/styles/28-participant-filters.css", import.meta.url),
      "utf8",
    );
    const directoryStyles = readFileSync(
      new URL("../app/styles/player-directory-route.css", import.meta.url),
      "utf8",
    );
    expect(directoryStyles).toContain('import "./28-participant-filters.css"');
    expect(filters).toMatch(
      /@media \(max-width: 760px\)[\s\S]*?\.participant-tier-select\s*\{[^}]*display:\s*grid;[\s\S]*?\.participant-tier-filter\s*\{[^}]*display:\s*none;/,
    );
    expect(filters).toMatch(
      /\.platform-shell \.participant-toolbar\s*\{[^}]*grid-template-columns:\s*repeat\(3, minmax\(0, 1fr\)\)/,
    );
    expect(filters).toMatch(
      /\.platform-shell \.participant-toolbar select\s*\{[^}]*font-size:\s*13px;/,
    );
  });

  it("keeps the season text at the required minimum size", () => {
    expect(mobileDensity).toMatch(
      /\.platform-shell \.season-overview\s*\{[^}]*font-size:\s*13px/,
    );
    expect(mobileDensity).not.toMatch(/font-size:\s*(?:[0-9]|1[0-2])px/);
  });
});
