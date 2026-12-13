import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

function source(path: string) {
  return readFileSync(new URL(path, import.meta.url), "utf8");
}

const header = source("../app/components/SiteHeader.tsx");
const page = source("../app/season/page.tsx");
const section = source("../app/season/sections/SeasonOverviewPage.tsx");
const fastCupSection = source(
  "../app/season/sections/FastCupsOverview.tsx",
);
const fastCupCarousel = source(
  "../app/season/components/FastCupCarousel.tsx",
);
const fastCupCard = source("../app/season/components/FastCupCard.tsx");
const leagueCupCard = source(
  "../app/season/components/LeagueCupOverviewCard.tsx",
);
const linkEditor = source(
  "../app/season/admin/SeasonTournamentLinkEditor.tsx",
);
const linkRoute = source(
  "../app/api/admin/season-tournament-links/route.ts",
);
const linkService = source(
  "../app/season/services/season-tournament-links.ts",
);
const model = source("../app/season/model/season-overview-model.ts");
const styles = source("../app/styles/64-season-overview.css");
const secondaryStyles = source(
  "../app/styles/65-season-secondary-overview.css",
);
const routeStyles = source("../app/styles/season-route.css");
const seasonRule = source("../../.codex/rules/07-season-page.md");

describe("season overview page", () => {
  it("adds the season page to desktop and mobile navigation", () => {
    expect(header.match(/href="\/season"/g)).toHaveLength(2);
    expect(header).toContain("seasonActive");
    const desktopNavigation = header.slice(
      header.indexOf('className="platform-navigation"'),
      header.indexOf('className="header-actions"'),
    );
    expect(desktopNavigation.indexOf('href="/tournaments"')).toBeLessThan(
      desktopNavigation.indexOf('href="/season"'),
    );
    expect(desktopNavigation.indexOf('href="/season"')).toBeLessThan(
      desktopNavigation.indexOf('href="/calendar"'),
    );
  });

  it("explains the league and links to the existing calendar", () => {
    expect(page).toContain("SeasonOverviewPage");
    expect(section).toContain("LeagueOverviewCard");
    expect(model).toContain("14 туров · 1 раз в неделю · BO2");
    expect(styles).toMatch(
      /\.season-league-card \.season-format-badge\s*\{[^}]*white-space:\s*nowrap;/,
    );
    expect(model).toContain("ТОП-20 → ФИНАЛ");
    expect(model).toContain('calendarHref: "/calendar"');
    expect(model).toContain(
      'tournamentHref: "/tournaments/league-season-9"',
    );
    expect(model).toContain("Регистрация проходит отдельно на каждый тур");
    expect(model).toContain(
      "Сезон Linken’s Sphere - это серия турниров в течение 4 месяцев.",
    );
    expect(section).toContain("season-overview-title-row");
    expect(section).toContain("season-title-calendar-link");
    expect(section).not.toContain("season-calendar-card");
    expect(styles).toMatch(
      /\.season-title-calendar-link\s*\{[^}]*height:\s*36px;/,
    );
    expect(styles).toMatch(
      /\.season-overview-title-row > span\s*\{[^}]*height:\s*36px;/,
    );
  });

  it("shows dated tournaments and spells Fastcup as one word", () => {
    expect(section).toContain("LeagueCupOverviewCard");
    expect(section).toContain("FastCupsOverview");
    expect(model).toContain('descriptor: "6-недельный турнир"');
    expect(model).toContain("Специальный турнир по приглашениям");
    expect(model.match(/турнир по приглашениям/gi)).toHaveLength(1);
    expect(model).toContain("4 команды · 5 игроков и тренер в каждой");
    expect(model).toContain(
      "Групповой этап · 4 недели · BO2 · каждый с каждым",
    );
    expect(model).toContain(
      "Плей-офф и финал · 2 недели · BO3. 1–2 места – верхняя сетка, 3–4 – нижняя.",
    );
    expect(model).toContain(
      "ГРУППОВОЙ ЭТАП (4 НЕДЕЛИ) → ПЛЕЙ-ОФФ И ФИНАЛ (2 НЕДЕЛИ)",
    );
    expect(model).toContain('prize: "7 500 ₽"');
    expect(model).toContain("Linken’s Sphere CD Fastcup #7");
    expect(model).toContain("Linken’s Sphere SD Fastcup #2");
    expect(model).toContain("Linken’s Sphere Fastcup #14");
    expect(model).not.toContain("Linken’s Sphere CD Fastcup #8");
    expect(model).not.toContain("Linken’s Sphere Fastcup #15");
    expect(model).toContain('period: "6 сентября – 20 декабря 2026"');
    expect(model).toContain('period: "2 ноября – 13 декабря 2026"');
    expect(model).toContain('startsOn: "2026-09-12"');
    expect(model).toContain('endsOn: "2026-10-11"');
    expect(model.match(/startsOn: "/g)).toHaveLength(3);
    expect(model.match(/endsOn: "/g)).toHaveLength(3);
    expect(model.match(/period: "/g)).toHaveLength(2);
    expect(model.match(/prize: "2 000 ₽"/g)).toHaveLength(2);
    expect(model).toMatch(/title: "Linken’s Sphere Fastcup #14",\s*prize: "1 500 ₽"/);
    expect(model.match(/format: "/g)).toHaveLength(3);
    expect(model.match(/^    accent: "/gm)).toHaveLength(3);
    expect(model.match(/^    accent: "cd"/gm)).toHaveLength(1);
    expect(model.match(/^    accent: "sd"/gm)).toHaveLength(1);
    expect(model.match(/^    accent: "cm"/gm)).toHaveLength(1);
    expect(model).toContain('format: "Capitan\'s Draft"');
    expect(model).toContain('format: "Single Draft"');
    expect(model).toContain('format: "Capitan\'s Mode"');
    expect(model.match(/tournamentHref: null/g)).toHaveLength(4);
    expect(fastCupSection).toContain("fastCupOverviews.map");
    expect(fastCupSection).toContain(">Fastcup<");
    expect(fastCupSection).toContain("fast-cups-title-row");
    expect(secondaryStyles).toMatch(
      /\.fast-cups-title-row\s*\{[^}]*gap:\s*1\.5cm;/,
    );
    expect(secondaryStyles).toMatch(
      /@media \(max-width: 560px\)[\s\S]*\.fast-cups-title-row\s*\{[^}]*flex-direction:\s*column;/,
    );
    expect(fastCupCard).toContain("Турнир для Boosty подписчиков");
    expect(fastCupCard).toContain("Призовой фонд – {cup.prize}");
    expect(fastCupCard).toContain("fast-cup-period");
    expect(fastCupCard).toContain("fast-cup-format");
    expect(fastCupCard).toContain("is-${cup.accent}");
    expect(fastCupCard).toContain("is-disabled");
    expect(leagueCupCard).toContain("season-tournament-link is-disabled");
    expect(leagueCupCard).toContain("season-league-outcome");
    expect(leagueCupCard).toContain("season-final-callout");
    expect(fastCupCard).not.toContain("PRE-MADE");
    expect(model).not.toContain(["Fast", "Cup"].join(" "));
    expect(`${page}${section}${fastCupCard}${model}`).not.toContain("—");
  });

  it("lets only an organizer add every missing tournament link", () => {
    expect(page).toContain("isOrganizer={Boolean(user?.isAdmin)}");
    expect(section).toContain("isOrganizer && !leagueCupHref");
    expect(fastCupSection).toContain("isOrganizer && !tournamentHref");
    expect(linkEditor).toContain("FiEdit3");
    expect(linkEditor).toContain("Ссылка на турнир");
    expect(linkEditor).toContain("router.refresh()");
    expect(linkEditor).toContain("if (isSaved) return null");
    expect(linkRoute).toContain("requireAdmin");
    expect(linkRoute).toContain("normalizeSeasonTournamentHref");
    expect(linkService).toContain("site_settings");
    expect(linkService).toContain("updated_by");
  });

  it("uses balanced desktop grids and isolates its styles", () => {
    expect(page).toContain("<PlatformShell user={user}>");
    expect(styles).toMatch(
      /\.season-primary-grid\s*\{[^}]*grid-template-columns:\s*repeat\(2, minmax\(0, 1fr\)\);/,
    );
    expect(secondaryStyles).toMatch(
      /\.fast-cups-grid\s*\{[^}]*grid-template-columns:\s*repeat\(4, minmax\(0, 1fr\)\);/,
    );
    expect(routeStyles).toContain("64-season-overview.css");
    expect(secondaryStyles).toContain(".fast-cups-grid");
    expect(secondaryStyles).toContain(".fast-cup-facts");
    expect(secondaryStyles).toContain("font-size: 13px;");
    expect(`${styles}\n${secondaryStyles}`).not.toMatch(
      /font-size:\s*(?:10|11|12(?:\.5)?)px;/,
    );
    expect(styles).toContain(".season-cup-card .season-final-callout");
    expect(styles).toMatch(
      /\.season-overview-heading\s*\{[^}]*background:\s*var\(--site-masthead\);/,
    );
    expect(styles).toMatch(
      /\.season-feature-card\s*\{[^}]*background:\s*var\(--surface\);/,
    );
    expect(secondaryStyles).toContain(".fast-cup-card.is-cd");
    expect(secondaryStyles).toContain(".fast-cup-card.is-sd");
    expect(secondaryStyles).toContain(".fast-cup-card.is-cm");
    expect(styles).toMatch(
      /@media \(max-width: 1050px\)[\s\S]*\.season-overview\s*\{[^}]*min-height:\s*calc\(100svh - 74px\);/,
    );
    const layout = source("../app/season/layout.tsx");
    expect(layout).toContain("season-route.css");
    expect(layout).toContain("65-season-secondary-overview.css");
    expect(layout).toContain("66-season-link-editor.css");
    expect(layout).not.toContain("66-season-overview-desktop.css");
    expect(seasonRule).toContain("Читабельность важнее");
    expect(seasonRule).toContain("Весь текст на странице не меньше 13 px");
  });

  it("centers the current or nearest future Fastcup in a mobile carousel", () => {
    expect(page).toContain("moscowDateKey()");
    expect(section).toContain("currentMoscowDate={currentMoscowDate}");
    expect(fastCupSection).toContain("selectFeaturedFastCup");
    expect(fastCupSection).toContain("FastCupCarousel");
    expect(fastCupCarousel).toContain('matchMedia("(max-width: 760px)")');
    expect(fastCupCarousel).toContain("requestAnimationFrame");
    expect(fastCupCarousel).toContain("container.scrollTo");
    expect(secondaryStyles).toMatch(
      /@media \(max-width: 760px\)[\s\S]*\.fast-cups-grid\s*\{[^}]*display:\s*flex;[^}]*overflow-x:\s*auto;[^}]*scroll-snap-type:\s*x mandatory/,
    );
    expect(secondaryStyles).toMatch(
      /@media \(max-width: 760px\)[\s\S]*\.fast-cup-card\s*\{[^}]*flex:\s*0 0 var\(--fast-cup-mobile-card-width\);[^}]*scroll-snap-align:\s*center/,
    );
    expect(secondaryStyles).toMatch(
      /\.fast-cups-grid::-webkit-scrollbar\s*\{[^}]*display:\s*none/,
    );
  });
});
