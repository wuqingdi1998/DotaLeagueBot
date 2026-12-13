import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

function source(path: string) {
  return readFileSync(new URL(path, import.meta.url), "utf8");
}

describe("public page layout without a footer bar", () => {
  it("leaves the home shortcuts and interior page content at the end of their shells", () => {
    const shell = source("../app/tournaments/TournamentsHub.tsx");
    const home = source("../app/home/sections/CommunityHome.tsx");
    expect(shell).toMatch(/<SiteHeader[\s\S]*?\{children\}\s*<\/main>/);
    expect(shell).not.toContain("platform-footer");
    expect(home).toMatch(/community-shortcuts[\s\S]*?Сезонная лига[\s\S]*?Кубок лиги/);
  });

  it("removes shared footer styles and leaves the login link in the header", () => {
    expect(source("../app/globals.css")).not.toContain("03-site-footer.css");
    expect(source("../app/components/SiteHeader.tsx")).toContain("discord-login");
  });
});
