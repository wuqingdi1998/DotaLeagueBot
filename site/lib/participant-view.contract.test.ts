import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

function source(path: string): string {
  return readFileSync(resolve(process.cwd(), path), "utf8");
}

describe("organizer participant view boundaries", () => {
  it("applies the viewing preference before page and API permissions", () => {
    const auth = source("lib/auth.ts");
    expect(auth).toContain("return sessionForParticipantView({");
    expect(auth).toContain("const user = await getSession()");
    expect(auth).toContain("if (!user.isAdmin)");
    expect(auth).toContain("cookieStore.delete(participantViewCookie)");
  });

  it("also treats the organizer as a visitor during a site break", () => {
    const proxy = source("proxy.ts");
    const breakPage = source("app/break/page.tsx");
    expect(proxy).toContain("!isParticipantViewEnabled(request.cookies.get(participantViewCookie)?.value)");
    expect(breakPage).toContain("user?.isParticipantView");
    expect(breakPage).toContain("<ParticipantViewToggle isEnabled />");
  });

  it("supports password organizers on dev while keeping the dev login gate", () => {
    const auth = source("lib/auth.ts");
    const developmentAccess = source("lib/development/access.ts");
    const tools = source("app/components/development/DevelopmentTools.tsx");
    const panel = source("app/components/development/DevelopmentInfoButton.tsx");
    expect(auth).toMatch(/if \(!standaloneSession\) return null;[\s\S]*?return isDevelopmentSite\(\)[\s\S]*?sessionForParticipantView\(organizer,/);
    expect(developmentAccess).toContain("if (hasAccess) return null;");
    expect(tools).toContain("if (!isDevelopmentSite()) return null;");
    expect(tools).toContain("user?.hasOrganizerAccess");
    expect(panel).toContain("<ParticipantViewToggle isEnabled={participantView} staysOnPage />");
  });

  it("shows the switch only to an account with organizer access", () => {
    const header = source("app/components/SiteHeader.tsx");
    expect(header).toContain("user.hasOrganizerAccess && (");
    expect(header).toContain("<ParticipantViewToggle isEnabled={Boolean(user.isParticipantView)} />");
    expect(header.indexOf("<ParticipantViewToggle"))
      .toBeLessThan(header.indexOf("{profileMenuExtras}"));
  });
});
