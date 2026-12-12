import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const style = (name: string) =>
  readFileSync(new URL(`../app/styles/${name}`, import.meta.url), "utf8");

describe("ultrawide layout limits", () => {
  it("defines shared maximum widths for readable page content", () => {
    expect(style("01-foundation.css")).toMatch(
      /--site-content-max:\s*1540px;[\s\S]*--site-padded-content-max:\s*1760px;/,
    );
  });

  it("uses the full width on the home page and tournament directory", () => {
    expect(style("10-community-reskin.css")).toMatch(
      /\.community-home\s*\{[^}]*width:\s*100%;/,
    );
    expect(style("10-community-reskin.css")).not.toMatch(/\.community-home\s*\{[^}]*max-width:/);
    expect(style("11-tournament-directory.css")).not.toMatch(
      /\.tournament-directory-grid\s*\{[^}]*max-width:\s*var\(--site-content-max\);/,
    );
  });

  it("uses the full width for public tables and profiles", () => {
    expect(style("19-hall-of-fame.css")).not.toMatch(
      /\.hall-content\s*\{[^}]*max-width:\s*var\(--site-padded-content-max\);/,
    );

    const profile = style("12-player-profile.css");
    for (const selector of [
      "player-profile-identity",
      "profile-stat-grid",
      "player-profile-content",
    ]) {
      const block = profile.match(new RegExp(`\\.${selector}\\s*\\{[^}]*\\}`))?.[0];

      expect(block).toBeDefined();
      expect(block).not.toMatch(/max-width:|margin-inline:\s*auto/);
    }
    expect(profile).toMatch(/\.profile-stat-grid\s*\{[^}]*width:\s*100%;/);
  });

  it("limits archive and compendium columns", () => {
    expect(style("28-participants.css")).toMatch(
      /\.archive-player-content\s*\{[^}]*max-width:\s*var\(--site-padded-content-max\);/,
    );
    expect(style("33-compendium.css")).toMatch(
      /\.compendium-hero-section\s*\{[^}]*grid-template-columns:\s*minmax\(0, 900px\) minmax\(390px, 560px\);[^}]*justify-content:\s*center;/,
    );
  });
});
