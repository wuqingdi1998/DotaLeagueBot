import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

function source(path: string) {
  return readFileSync(new URL(path, import.meta.url), "utf8");
}

const header = source("../app/components/SiteHeader.tsx");
const legacyPage = source("../app/compendium/page.tsx");
const organizerPage = source("../app/organizer/page.tsx");
const organizerArchive = source(
  "../app/organizer/sections/OrganizerArchive.tsx",
);
const archiveModel = source("../app/compendium/model/archive.ts");
const organizerCompendiumPage = source(
  "../app/organizer/compendium/page.tsx",
);
const organizerResultsPage = source(
  "../app/organizer/compendium/results/page.tsx",
);
const organizerArchiveLink = source(
  "../app/components/header/OrganizerProfileActions.tsx",
);
const resultsPage = source("../app/compendium/results/page.tsx");
const resultsRepository = source(
  "../app/compendium/services/results-repository.ts",
);
const resultsModel = source("../app/compendium/model/results.ts");
const resultsView = source(
  "../app/compendium/sections/CompendiumResults.tsx",
);
const prizePreview = source(
  "../app/compendium/components/StarRacePrizePreview.tsx",
);
const resultsCss = source("../app/styles/57-compendium-results.css");
const resultsPrizeCss = source(
  "../app/styles/58-compendium-results-prizes.css",
);
const routeStyles = source("../app/styles/compendium-route.css");
const styleRules = source("../../.codex/rules/04-styles.md");

describe("finished compendium results contract", () => {
  it("keeps both finished compendium pages in the organizer archive", () => {
    expect(header).not.toContain('href="/compendium/results"');
    expect(header).not.toContain('href="/organizer"');
    expect(organizerArchiveLink).toContain('href="/organizer"');
    expect(organizerArchiveLink).toContain("Архив организатора");
    expect(organizerPage).toContain("user?.isAdmin ? (");
    expect(organizerPage).toContain('<LoginScreen user={user} returnTo="/organizer" />');
    expect(organizerPage).toContain("<OrganizerArchive />");
    expect(organizerArchive).toContain("COMPENDIUM_ARCHIVES");
    expect(archiveModel).toContain('pageHref: "/organizer/compendium"');
    expect(archiveModel).toContain(
      'resultsHref: "/organizer/compendium/results"',
    );
    expect(organizerCompendiumPage).toContain(
      "if (!user?.isAdmin) notFound()",
    );
    expect(organizerCompendiumPage).toContain("<ArchivedCompendium");
    expect(organizerCompendiumPage).not.toContain("redirect(");
    expect(organizerResultsPage).toContain(
      "if (!user?.isAdmin) notFound()",
    );
    expect(organizerResultsPage).toContain("<CompendiumResults");
    expect(legacyPage).toContain("octoberCompendiumPhase(now)");
    expect(legacyPage).toContain('scheduledPhase === "hidden"');
    expect(legacyPage).toContain('redirect("/compendium/results")');
    expect(legacyPage).toContain("<OctoberCompendiumPreview");
  });

  it("loads results only after Discord login and participant access check", () => {
    expect(resultsPage).toContain("getSession()");
    expect(resultsPage).toContain('redirect("/login?returnTo=%2Fcompendium%2Fresults")');
    expect(resultsPage).toContain("isExcludedFromCompendium(user.discordId)");
    expect(resultsPage).toContain("loadCompendiumResults(user.discordId)");
    expect(resultsRepository).toContain("loadCompendiumLeaderboard(period)");
    expect(resultsRepository).toContain('period === "october" ? OCTOBER_COMPENDIUM_WEEKS : STAR_RACE_WEEKS');
    expect(organizerResultsPage).toContain('loadCompendiumResults(playerId, "ti-2026")');
    expect(organizerResultsPage).toContain("user.isStandaloneOrganizer");
    expect(resultsRepository).toContain("compendiumPeriodTables(period)");
    expect(resultsRepository).toContain("compendium_stars_count_for_player(player_id, earned_at)");
  });

  it("shows the requested community, personal, and race summaries", () => {
    expect(resultsView).toContain("Итоги сообщества");
    expect(resultsView).toMatch(
      /Благодаря результатам сообщества Linken&apos;s Sphere 5x5 League\s+остаётся бесплатной/,
    );
    expect(resultsModel).toContain('finalsPrize: "12 000 ₽"');
    expect(resultsModel).toContain('leagueCupPrize: "7 500 ₽"');
    expect(resultsView).not.toContain("data.community.unlocked");
    expect(resultsView).not.toContain("data.community.next");
    expect(resultsView).not.toContain("Следующая цель");
    expect(resultsView).toContain("Топ-10 Компендиума");
    expect(resultsView).toContain("Ваш личный результат");
    expect(resultsView).toContain("Звёзд за ежедневные испытания");
    expect(resultsView).toContain("Звёзд за задания гонки");
    expect(resultsView).toContain("Звёзд за прогнозы матчей");
    expect(resultsView).toContain("Топ-5");
    expect(resultsView).toContain("is-current-player");
  });

  it("shows earned stars instead of completed activity counts", () => {
    expect(resultsRepository).toContain("SUM(amount) FILTER");
    expect(resultsRepository).toContain("history_kind IN ('quest', 'rune', 'clan_outing')");
    expect(resultsRepository).toContain("history_kind = 'star_race'");
    expect(resultsRepository).toContain("history_kind = 'prediction'");
    expect(resultsRepository).toContain("season_match_id IS NOT NULL");
    expect(resultsRepository).not.toContain("COUNT(");
    expect(resultsView).toContain("Звёзд за ежедневные испытания");
    expect(resultsView).toContain("Звёзд за задания гонки");
    expect(resultsView).toContain("Звёзд за прогнозы матчей");
    expect(resultsView).toContain("Звёзд за участие в турнире");
    expect(resultsView).not.toContain("Испытание Рун и ручные начисления");
    expect(resultsView).toMatch(
      /победы на картах клоз матчей, ручные начисления или корректировки/,
    );
    expect(resultsModel).toContain("tournamentParticipationStars: number");
    expect(resultsRepository).toMatch(
      /totalStars\s+- dailyQuestStars\s+- starRaceStars\s+- predictionStars\s+- tournamentParticipationStars/,
    );
    expect(
      resultsView.match(/className="compendium-personal-star-value"/g),
    ).toHaveLength(5);
    expect(resultsCss).toContain(
      "grid-template-columns: repeat(5, minmax(0, 1fr))",
    );
  });

  it("adapts the result layout for phones", () => {
    expect(resultsCss).toContain("@media (max-width: 720px)");
    expect(resultsCss).toContain(".compendium-results-races");
  });

  it("shows each weekly prize on the matching winner", () => {
    expect(resultsModel).toContain("prizes: readonly StarRacePrize[]");
    expect(resultsRepository).toContain("prizes: race.prizes");
    expect(resultsView).toContain("prizes={race.prizes}");
    expect(resultsView).toContain(
      "prizes?.find((prize) => prize.place === player.rank)",
    );
    expect(resultsView).toContain('variant="thumbnail"');
    expect(prizePreview).toContain('role="tooltip"');
    expect(prizePreview).toContain("compendium-results-prize-image");
    expect(resultsPrizeCss).toMatch(
      /\.compendium-results-prize-image\s*\{[^}]*border-radius:\s*50%;/,
    );
    expect(resultsPrizeCss).toMatch(
      /@media \(max-width: 720px\)[\s\S]*\.compendium-results-prize-image \.compendium-star-race-prize-preview\s*\{[^}]*left:\s*50%;[^}]*width:\s*min\(300px, 70vw\);[^}]*transform:\s*translate\(-50%, -4px\);/,
    );
    expect(routeStyles).toContain(
      '@import "./58-compendium-results-prizes.css"',
    );
  });

  it("centers result metrics but left-aligns participant names", () => {
    expect(resultsCss).toMatch(
      /\.compendium-results-table-heading,\s*\.compendium-results-row\s*\{[^}]*text-align:\s*center;/,
    );
    expect(resultsView).toContain('className="compendium-results-participant"');
    expect(resultsView).toContain(
      'className="compendium-results-participant-heading"',
    );
    expect(resultsCss).toMatch(
      /\.compendium-results-participant-heading,\s*\.compendium-results-participant\s*\{[^}]*text-align:\s*left;/,
    );
    expect(resultsCss).toMatch(
      /\.compendium-results-stars\s*\{[^}]*justify-content:\s*center;/,
    );
    expect(styleRules).toContain(
      "По умолчанию выравнивай по центру заголовок и содержимое каждого столбца",
    );
    expect(styleRules).toContain(
      "Явное указание владельца проекта имеет приоритет",
    );
    expect(styleRules).toContain(
      "Для столбцов с участниками, игроками или командами",
    );
    expect(styleRules).toMatch(
      /заголовок, аватар и ник или название\s+выравнивай по левому краю столбца/,
    );
    expect(styleRules).toContain(
      "Первая буква заголовка должна находиться непосредственно над аватаром",
    );
  });
});
