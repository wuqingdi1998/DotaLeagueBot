import { readFileSync } from "node:fs";
import type { MouseEvent } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { HeaderNavigationLink } from "../app/components/header/HeaderNavigationLink";
import { measureNavigationAnimation } from "../app/components/header/navigation-animation-geometry";

const header = readFileSync(
  new URL("../app/components/SiteHeader.tsx", import.meta.url),
  "utf8",
);
const headerStyles = readFileSync(
  new URL("../app/styles/02-site-header.css", import.meta.url),
  "utf8",
);
const navigationStyles = readFileSync(
  new URL("../app/styles/02-header-navigation.css", import.meta.url),
  "utf8",
);
const compendiumNavigation = readFileSync(
  new URL("../app/components/header/CompendiumNavigationLink.tsx", import.meta.url),
  "utf8",
);
const homePage = readFileSync(new URL("../app/page.tsx", import.meta.url), "utf8");
const tournamentsPage = readFileSync(
  new URL("../app/tournaments/page.tsx", import.meta.url),
  "utf8",
);
const tournamentsHub = readFileSync(
  new URL("../app/tournaments/TournamentsHub.tsx", import.meta.url),
  "utf8",
);
const communityStyles = readFileSync(
  new URL("../app/styles/10-community-home.css", import.meta.url),
  "utf8",
);
const directoryStyles = readFileSync(
  new URL("../app/styles/11-tournament-directory.css", import.meta.url),
  "utf8",
);

afterEach(() => vi.unstubAllGlobals());

describe("header navigation", () => {
  it("reduces the desktop header by 15 pixels on both sides without changing its content", () => {
    expect(headerStyles).toMatch(
      /\.site-header\s*\{[^}]*--header-min-height:\s*76px;[^}]*--header-block-padding:\s*2px;[^}]*min-height:\s*var\(--header-min-height\);/,
    );
  });

  it("moves Discord out of both navigation menus into one square action", () => {
    expect(header.match(/<HeaderNavigationLink/g)).toHaveLength(12);
    expect(header.match(/target="_blank"/g)).toHaveLength(1);
    expect(header).not.toContain("Наш Discord");
    expect(header).toContain("discord-community-button");
  });

  it("shows Compendium only for Discord users and unlocks its clan badge on schedule", () => {
    expect(header.match(/user && !user\.isStandaloneOrganizer/g)).toHaveLength(2);
    expect(compendiumNavigation).toContain("OCTOBER_PUBLIC_LAUNCH_AT");
    expect(compendiumNavigation).toContain(
      "() => Date.now() >= Date.parse(OCTOBER_PUBLIC_LAUNCH_AT)",
    );
    expect(compendiumNavigation).toContain("3 октября в 22:30 МСК");
    expect(compendiumNavigation).toContain("window.setTimeout(showLiveLink");
    expect(communityStyles).toContain(
      ".platform-navigation .compendium-navigation-link.is-locked",
    );
    expect(directoryStyles).toContain(
      ".mobile-navigation .compendium-navigation-link.is-locked",
    );
    expect(compendiumNavigation).toContain('aria-disabled="true"');
    expect(compendiumNavigation).toContain('className="compendium-navigation-link is-live"');
    expect(navigationStyles).toContain("#681f26");
    expect(navigationStyles).toContain("#246f73");
    expect(navigationStyles).toContain("compendium-clan-shimmer");
    expect(navigationStyles).toMatch(
      /\.compendium-navigation-link\.is-live::before\s*\{[^}]*inset:\s*12\.5% 0;[^}]*background:\s*linear-gradient/,
    );
    expect(navigationStyles).toMatch(
      /\.compendium-navigation-link\.is-live\s*\{[^}]*color:\s*#fff;/,
    );
    expect(navigationStyles).not.toMatch(
      /\.compendium-navigation-link\.is-live\s*\{[^}]*background-clip:\s*text;/,
    );
    expect(navigationStyles).not.toMatch(
      /\.compendium-navigation-link\.is-live\s*\{[^}]*\n\s*color:\s*transparent;/,
    );
    expect(navigationStyles).toMatch(
      /\.compendium-navigation-link\.is-live\[aria-current="page"\]::before\s*\{[^}]*inset:\s*0 0 var\(--navigation-bottom, 0px\);[^}]*border-radius:\s*var\(--site-corner\) var\(--site-corner\) 0 0;[^}]*compendium-selection-expand/,
    );
    expect(navigationStyles).toContain("@keyframes compendium-selection-expand");
    expect(navigationStyles).toMatch(
      /@keyframes compendium-selection-expand\s*\{[\s\S]*?from\s*\{[^}]*inset:\s*12\.5% 0;[\s\S]*?to\s*\{[^}]*inset:\s*0 0 var\(--navigation-bottom, 0px\);/,
    );
    expect(navigationStyles).toMatch(
      /\.compendium-navigation-link\.is-live\[data-navigation-overlay\]::before,[\s\S]*?::after\s*\{[^}]*visibility:\s*visible;/,
    );
  });

  it("keeps the header position stable when a page hides the document scrollbar", () => {
    const foundationStyles = readFileSync(
      new URL("../app/styles/01-foundation.css", import.meta.url),
      "utf8",
    );

    expect(foundationStyles).toMatch(
      /html\s*\{[^}]*scrollbar-gutter:\s*stable;/,
    );
  });

  it("renders the signed-in navigation immediately on home and tournaments pages", () => {
    expect(homePage).toContain("getSession()");
    expect(homePage).toContain("<PlatformShell user={user} isCommunityHome>");
    expect(tournamentsPage).toContain(
      "<TournamentsDirectory initialUser={await getSession()} />",
    );
    expect(tournamentsHub).toContain("user: initialUser");
  });

  it("sweeps a text-neutral light from top to bottom on hover", () => {
    expect(navigationStyles).toMatch(
      /\.header-navigation-hover-light\s*\{[^}]*background:\s*linear-gradient\(to bottom,/,
    );
    expect(navigationStyles).toMatch(
      /\.header-navigation-link:hover \.header-navigation-hover-light\s*\{[^}]*animation:\s*navigation-light-fall/,
    );
    expect(navigationStyles).toMatch(
      /\.header-navigation-hover-light\s*\{[^}]*transform-origin:\s*top;/,
    );
    expect(navigationStyles).toMatch(
      /@keyframes navigation-light-fall\s*\{[^}]*scaleY\(0\.08\)[\s\S]*scaleY\(1\)/,
    );
    expect(navigationStyles).not.toMatch(
      /\.header-navigation-link:hover[^,{]*\.header-navigation-label\s*\{[^}]*color:/,
    );
  });

  it("starts the visual effect without preventing or deferring the link's navigation", () => {
    const beginNavigation = vi.fn();
    const onSelect = vi.fn();
    const link = HeaderNavigationLink({
      href: "/season", isActive: false, children: "Season", beginNavigation, onSelect,
    });
    const anchor = {} as HTMLAnchorElement;
    const preventDefault = vi.fn();
    link.props.onClick({ button: 0, currentTarget: anchor, preventDefault } as unknown as MouseEvent<HTMLAnchorElement>);

    expect(beginNavigation).toHaveBeenCalledWith(anchor);
    expect(onSelect).toHaveBeenCalledOnce();
    expect(preventDefault).not.toHaveBeenCalled();
    expect(link.props.href).toBe("/season");
    expect(link.props.prefetch).toBe(false);
  });

  it.each([{ ctrlKey: true }, { metaKey: true }, { shiftKey: true }, { altKey: true }, { button: 1 }])(
    "preserves the browser's modified click behavior: %j", (modifiers) => {
      const beginNavigation = vi.fn();
      const onSelect = vi.fn();
      const link = HeaderNavigationLink({ href: "/", isActive: true, children: "Home", beginNavigation, onSelect });
      link.props.onClick({ button: 0, ...modifiers } as unknown as MouseEvent<HTMLAnchorElement>);
      expect(beginNavigation).not.toHaveBeenCalled();
      expect(onSelect).not.toHaveBeenCalled();
      expect(link.props["aria-current"]).toBe("page");
    },
  );

  it.each([{ bottom: "-19px", height: "89px" }, { bottom: "0px", height: "70px" }])(
    "anchors the flame to the actual neon stripe: $bottom", ({ bottom, height }) => {
      const label = { getBoundingClientRect: () => ({ left: 120, top: 40, width: 60 }) };
      const link = {
        getBoundingClientRect: () => ({ left: 100, top: 17, width: 120, height: 71 }),
        querySelector: () => label,
      } as unknown as HTMLAnchorElement;
      vi.stubGlobal("getComputedStyle", (_element: unknown, pseudo?: string) => pseudo ? { bottom } : {
        font: "700 17px Arial", letterSpacing: "normal", borderBottomWidth: "1px", textAlign: "start", whiteSpace: "normal",
        getPropertyValue: () => "#79ddff",
      });
      const style = measureNavigationAnimation(link);
      expect(style.height).toBe(height);
      expect(style.top).toBe("17px");
      expect(style["--navigation-label-top"]).toBe("23px");
      expect(style["--navigation-label-left"]).toBe("20px");
      expect(style["--navigation-label-width"]).toBe("60px");
      expect(style.whiteSpace).toBe("normal");
    },
  );
});
