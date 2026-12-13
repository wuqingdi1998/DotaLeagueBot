import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

function source(path: string) {
  return readFileSync(new URL(path, import.meta.url), "utf8");
}

const migration = source("../../bot/database/migrations/0039_compendium.sql");
const rerollMigration = source(
  "../../bot/database/migrations/0040_compendium_daily_rerolls.sql",
);
const rewardsMigration = source(
  "../../bot/database/migrations/0042_compendium_rewards.sql",
);
const adminStarsMigration = source(
  "../../bot/database/migrations/0043_compendium_admin_stars.sql",
);
const profileBadgesMigration = source(
  "../../bot/database/migrations/0044_persistent_profile_badges.sql",
);
const predictionsMigration = source(
  "../../bot/database/migrations/0045_compendium_predictions.sql",
);
const starResetMigration = source(
  "../../bot/database/migrations/0046_reset_compendium_stars.sql",
);
const runeChallengeMigration = source(
  "../../bot/database/migrations/0049_compendium_rune_challenge.sql",
);
const checkRoute = source("../app/api/compendium/daily-quests/[questId]/check/route.ts");
const repository = source("../app/compendium/services/repository.ts");
const questSetMaintenance = source(
  "../app/compendium/services/quest-set-maintenance.ts",
);
const compendiumConstants = source("../app/compendium/model/constants.ts");
const header = source("../app/components/SiteHeader.tsx");
const compendiumPage = source("../app/compendium/page.tsx");
const participantAccess = source("../app/compendium/services/participant-access.ts");
const dashboard = source("../app/compendium/sections/CompendiumDashboard.tsx");
const compendiumCss = source("../app/styles/33-compendium.css");
const headingCss = source("../app/styles/35-compendium-heading.css");
const basePage = source("../app/compendium/base/page.tsx");
const baseRepository = source("../app/compendium/admin/repository.ts");
const rerollRoute = source(
  "../app/api/compendium/daily-quests/[questId]/reroll/route.ts",
);
const rerollRepository = source(
  "../app/compendium/services/reroll-repository.ts",
);
const questCard = source("../app/compendium/components/QuestCard.tsx");
const rewards = source("../app/compendium/components/CompendiumRewards.tsx");
const rerollNotice = source("../app/compendium/components/DailyRerollNotice.tsx");
const profilePage = source("../app/players/[dotaId]/page.tsx");
const profileBadgesCard = source(
  "../app/players/[dotaId]/ProfileBadgesCard.tsx",
);
const playerProfileRepository = source("./player-profile.ts");
const profileBadge = source("../app/components/ProfileEventBadge.tsx");
const profileCustomizationCss = source("../app/styles/18-profile-customization.css");
const rewardsCss = source("../app/styles/38-compendium-rewards.css");
const leaderboardPage = source("../app/compendium/leaderboard/page.tsx");
const leaderboardRepository = source(
  "../app/compendium/services/leaderboard-repository.ts",
);
const leaderboardView = source(
  "../app/compendium/sections/CompendiumLeaderboard.tsx",
);
const leaderboardCss = source("../app/styles/41-compendium-leaderboard.css");
const runeChallengeRoles = source("./subscription-roles.ts");
const runeChallengeRepository = source(
  "../app/compendium/services/rune-challenge-repository.ts",
);
const runeChallengeService = source(
  "../app/compendium/services/rune-challenge.ts",
);
const dailyQuestExclusions = source(
  "../app/compendium/model/daily-quest-exclusions.ts",
);
const runeChallengeView = source(
  "../app/compendium/components/RuneChallengeView.tsx",
);
const runeChallengeCss = source("../app/styles/42-compendium-rune-challenge.css");
const runeChallengeSelectionRoute = source(
  "../app/api/compendium/rune-challenge/selection/route.ts",
);
const runeChallengeCheckRoute = source(
  "../app/api/compendium/rune-challenge/check/route.ts",
);
const baseViewTypes = source("../app/compendium/admin/types.ts");
const predictionRoute = source(
  "../app/api/compendium/predictions/[matchId]/route.ts",
);
const predictionAdminRoute = source(
  "../app/api/admin/compendium-predictions/route.ts",
);
const predictionAdminPage = source(
  "../app/compendium/predictions/page.tsx",
);
const predictionRepository = source(
  "../app/compendium/services/prediction-repository.ts",
);
const predictionsView = source(
  "../app/compendium/components/CompendiumPredictions.tsx",
);
const predictionsCss = source("../app/styles/39-compendium-predictions.css");
const predictionService = source("../app/compendium/services/predictions.ts");
const predictionAdmin = source("../app/compendium/admin/PredictionAdmin.tsx");
const predictionDayEditor = source("../app/compendium/admin/PredictionDayEditor.tsx");
const predictionScheduleList = source("../app/compendium/admin/PredictionScheduleList.tsx");
const teams = source("../app/compendium/model/teams.ts");

describe("compendium persistence and security contract", () => {
  it("prevents duplicate rewards for one player quest", () => {
    expect(migration).toContain("UNIQUE (player_id, daily_quest_id)");
    expect(repository).toContain("ON CONFLICT (player_id, daily_quest_id) DO NOTHING");
  });

  it("serializes parallel completion requests", () => {
    expect(repository).toContain("pg_advisory_xact_lock");
    expect(repository).toContain("compendium-quest-mutation:");
  });

  it("checks the active Moscow date inside the reward transaction", () => {
    expect(repository).toContain("CURRENT_TIMESTAMP AT TIME ZONE 'Europe/Moscow'");
  });

  it("identifies the rewarded player only through the server session", () => {
    expect(checkRoute).toContain("const user = await requireCompendiumParticipantSession()");
    expect(checkRoute).not.toContain("userId");
  });

  it("keeps reward amount fixed by a database check", () => {
    expect(migration).toContain("CHECK (reward_amount = 1)");
  });

  it("keeps the finished compendium outside the public header navigation", () => {
    expect(header).not.toContain('href="/compendium/results"');
    expect(header).not.toContain("compendium-navigation-link");
  });

  it("hides the event before Discord login and excludes Massovka on the server", () => {
    expect(compendiumPage).toContain('redirect("/login?returnTo=%2Fcompendium")');
    expect(compendiumPage).toContain("isExcludedFromCompendium(user.discordId)");
    expect(participantAccess).toContain('COMPENDIUM_EXCLUDED_ROLE_NAME = "Массовка"');
    expect(participantAccess).toContain("player_discord_roles");
    expect(participantAccess).toContain("status: 403");
  });

  it("shows the 2026 event and links its official Liquipedia page", () => {
    expect(dashboard).toContain("The International 2026");
    expect(dashboard).toContain("https://liquipedia.net/dota2/The_International/2026");
    expect(dashboard).toContain("Страница турнира на Liquipedia");
    expect(dashboard).toContain("/liquipedia-icon.svg");
    expect(headingCss).toContain(".compendium-liquipedia-link");
  });

  it("keeps the hero compact and removes the temporary star summary", () => {
    expect(dashboard).not.toContain(
      "Побеждайте на героях дня и собирайте звёзды сообщества.",
    );
    expect(dashboard).not.toContain("Ваши звёзды");
    expect(compendiumCss).toContain("min-height: 300px");
    expect(compendiumCss).toContain("padding: 40px 0 24px");
    expect(headingCss).toContain(".compendium-tournament-countdown strong");
  });

  it("places the reset countdown beside the daily quest heading", () => {
    const headingStart = dashboard.indexOf('className="compendium-section-heading"');
    const questGridStart = dashboard.indexOf('className="compendium-quest-grid"');
    const heading = dashboard.slice(headingStart, questGridStart);
    expect(heading).toContain("До новых заданий");
    expect(heading).toContain("{countdown}");
    expect(heading).not.toContain("Три задания · до трёх звёзд");
    expect(heading).not.toContain("Четыре задания · до четырёх звёзд");
    expect(headingCss).toContain(".compendium-section-countdown");
    expect(headingCss).toMatch(
      /\.compendium-section-status\s*\{[^}]*justify-content:\s*flex-end/,
    );
  });

  it("shows the current tournament status in place of today's Moscow date", () => {
    expect(dashboard).toContain("tournamentStatus.caption");
    expect(dashboard).toContain("tournamentStatus.value");
    expect(dashboard).not.toContain("Сегодня по Москве");
  });

  it("keeps the base restricted to organizers after removing its direct profile link", () => {
    const header = source("../app/components/SiteHeader.tsx");
    expect(dashboard).not.toContain('href="/compendium/base"');
    expect(header).toContain("user.hasOrganizerAccess");
    expect(header).not.toContain('href="/compendium/base"');
    expect(header).toMatch(/user\.isAdmin && \(\s*<OrganizerProfileActions/);
    const organizerActions = source("../app/components/header/OrganizerProfileActions.tsx");
    expect(organizerActions).toContain("Конструктор кубка");
    expect(basePage).toContain("if (!user?.isAdmin) notFound()");
  });

  it("keeps daily rerolls persistent and applies the October allowance", () => {
    expect(rerollMigration).toContain("UNIQUE (player_id, quest_set_id)");
    expect(rewardsMigration).toContain(
      "DROP CONSTRAINT IF EXISTS compendium_user_quest_rerolls_player_id_quest_set_id_key",
    );
    expect(rerollMigration).toContain("position BETWEEN 1 AND 4");
    expect(rerollRepository).toContain("octoberDailyRerollAllowance");
    expect(repository).toContain("ORDER BY reroll.used_at DESC, reroll.id DESC");
    expect(rerollRepository).toContain("pg_advisory_xact_lock");
    expect(rerollRepository).toContain(
      "CURRENT_TIMESTAMP AT TIME ZONE 'Europe/Moscow'",
    );
  });

  it("shows the verification notice beside the half-width reroll strip", () => {
    expect(rerollNotice).toContain(
      "Учитываются победы в рейтинговых или обычных All Pick матчах, завершённые до",
    );
    expect(rerollNotice).toContain("23:59 текущего дня по московскому времени");
    expect(rerollNotice).toContain("data-moscow-recurring-time");
    expect(rerollNotice).toContain("по московскому времени");
    expect(rerollNotice).not.toContain("по Московскому времени");
    expect(dashboard).not.toContain('className="compendium-note"');
    expect(dashboard).not.toContain("К турнирам сообщества");
  });

  it("shows personal and community reward tracks before the quests", () => {
    expect(rewards).toContain("Личный зачёт");
    expect(rewards).toContain("Зачёт сообщества");
    expect(dashboard.indexOf("<CompendiumRewards")).toBeLessThan(
      dashboard.indexOf('className={`compendium-quest-grid'),
    );
  });

  it("opens a star-only community leaderboard from the community total", () => {
    expect(rewards).toContain('href="/compendium/leaderboard"');
    expect(rewards).toContain("compendium-community-stars-link");
    expect(leaderboardPage).toContain("getSession()");
    expect(leaderboardPage).toContain("loadCompendiumLeaderboard()");
    expect(leaderboardRepository).toContain("compendiumPeriodTables(period).totals");
    expect(leaderboardRepository).toContain('CompendiumPeriod = "october"');
    expect(leaderboardRepository).toContain("RANK() OVER");
    expect(leaderboardRepository).toContain("total_stars > 0");
    expect(leaderboardRepository).not.toContain(
      "compendium_user_quest_completions",
    );
    expect(leaderboardRepository).not.toContain(
      "compendium_admin_star_adjustments",
    );
    expect(leaderboardRepository).not.toContain(
      "compendium_prediction_rewards",
    );
    expect(leaderboardView).toContain("Место");
    expect(leaderboardView).toContain("Участник");
    expect(leaderboardView).toContain("Звёзды");
    expect(leaderboardCss).toContain("@media (max-width: 720px)");
  });

  it("gives the first community reward more room on wide screens", () => {
    expect(rewardsCss).toContain(
      "grid-template-columns: minmax(0, 1.8fr) repeat(5, minmax(0, 1fr));",
    );
  });

  it("unlocks a fourth six-hero quest and TI profile badges", () => {
    expect(rewardsMigration).toContain("CHECK (position BETWEEN 1 AND 4)");
    expect(rewardsMigration).toContain("CHECK (position BETWEEN 1 AND 6)");
    expect(repository).toContain("BONUS_QUEST_STAR_THRESHOLD");
    expect(profilePage).toContain("profile.profileBadges");
    expect(profileBadgesCard).toContain("ProfileEventBadge");
  });

  it("expands today's existing quest cards to six heroes without resetting them", () => {
    expect(compendiumConstants).toContain("HEROES_PER_QUEST = 6");
    expect(repository).toContain("completeExistingQuestCards");
    expect(questSetMaintenance).toContain(
      "INSERT INTO compendium_daily_quest_heroes",
    );
    expect(questSetMaintenance).toContain(
      "INSERT INTO compendium_user_quest_reroll_heroes",
    );
    expect(questSetMaintenance).not.toContain("DELETE FROM");
  });

  it("stores earned badges permanently outside the compendium data", () => {
    expect(profileBadgesMigration).toContain("player_profile_badges");
    expect(profileBadgesMigration).toContain("PRIMARY KEY (player_id, badge_key)");
    expect(profileBadgesMigration).toContain(
      "ON CONFLICT (player_id, badge_key) DO NOTHING",
    );
    expect(profileBadgesMigration).toContain("MAX(running_stars)");
    expect(profileBadgesMigration).toContain(
      "compendium_completion_profile_badges_trigger",
    );
    expect(profileBadgesMigration).toContain(
      "compendium_adjustment_profile_badges_trigger",
    );
    expect(playerProfileRepository).toContain("FROM player_profile_badges");
    expect(playerProfileRepository).not.toContain(
      "compendium_player_star_totals",
    );
  });

  it("renders event badges in a wrapping card below medals", () => {
    const medalsStart = profilePage.indexOf("<h2>Медали</h2>");
    const badgesStart = profilePage.indexOf("<ProfileBadgesCard");
    const lastTournamentStart = profilePage.indexOf(
      'className="profile-side-card last-tournament-card"',
    );
    expect(medalsStart).toBeGreaterThan(-1);
    expect(badgesStart).toBeGreaterThan(medalsStart);
    expect(lastTournamentStart).toBeGreaterThan(badgesStart);
    expect(profilePage).not.toMatch(
      /public-profile-nickname-line[\s\S]*?<ProfileEventBadge/,
    );
    expect(profileBadge).toContain("profile-event-badge");
    expect(profileCustomizationCss).toContain(".profile-event-badge");
    expect(profileCustomizationCss).toMatch(
      /\.profile-badges-list\s*\{[^}]*flex-wrap:\s*wrap;/,
    );
  });

  it("uses admin adjustments in every compendium star total", () => {
    expect(adminStarsMigration).toContain("compendium_admin_star_adjustments");
    expect(adminStarsMigration).toContain("compendium_player_star_totals");
    expect(repository).toContain("compendium_player_star_totals");
    expect(baseRepository).toContain("compendium_admin_star_adjustments");
    expect(baseViewTypes).toContain('kind: "admin"');
  });

  it("keeps reward text readable and makes mobile quests swipe horizontally", () => {
    expect(rewardsCss).toContain("font-size: 15px");
    expect(compendiumCss).toContain("scroll-snap-type: x mandatory");
    expect(compendiumCss).toContain("overflow-x: auto");
    expect(compendiumCss).toContain("padding: 2px 10px 16px");
    expect(compendiumCss).toContain("scroll-padding-inline: 10px");
    expect(compendiumCss).not.toContain("padding: 2px 48px 16px 2px");
    expect(dashboard).toContain("compendium-mobile-swipe-hint");
  });

  it("stores one prediction and one reward per player and match", () => {
    expect(predictionsMigration).toContain("PRIMARY KEY (match_id, player_id)");
    expect(predictionsMigration).toContain("reward_amount BETWEEN 0 AND 2");
    expect(predictionsMigration).toContain("compendium_prediction_rewards");
    expect(predictionsMigration).toContain("compendium_player_star_totals");
  });

  it("locks participant and organizer prediction actions on the server", () => {
    expect(predictionRoute).toContain("const user = await requireCompendiumParticipantSession()");
    expect(predictionAdminRoute).toContain("await requireAdmin()");
    expect(predictionAdminPage).toContain("if (!user?.isAdmin) notFound()");
    expect(predictionRepository).toContain("FOR UPDATE");
    expect(predictionRepository).toContain("DELETE FROM compendium_prediction_matches");
    expect(predictionRepository).toContain("ON CONFLICT (match_id, player_id) DO NOTHING");
  });

  it("allows two or three matches on any day and supports TBD", () => {
    expect(predictionService).toContain("[2, 3].includes");
    expect(predictionService).not.toContain("PREDICTION_DEADLINE");
    expect(teams).toContain('key: "tbd"');
    expect(predictionDayEditor).toContain("2 матча");
    expect(predictionAdminPage).not.toContain("minimumDate");
  });

  it("keeps a stored day list with editing and per-match results", () => {
    expect(predictionAdmin).toContain("PredictionScheduleList");
    expect(predictionScheduleList).toContain("Редактировать матч");
    expect(predictionScheduleList).toContain("Проставить результат");
    expect(predictionScheduleList).toContain("Сохранить и раздать звёзды");
    expect(predictionScheduleList).toContain("Удалить матч");
    expect(predictionScheduleList).toContain("Удалить день");
    expect(predictionAdminRoute).toContain("export async function DELETE");
    expect(predictionAdminRoute).toContain("await requireAdmin()");
  });

  it("resets every star source without deleting permanent profile badges", () => {
    expect(starResetMigration).toContain("DELETE FROM compendium_user_quest_completions");
    expect(starResetMigration).toContain("DELETE FROM compendium_admin_star_adjustments");
    expect(starResetMigration).toContain("DELETE FROM compendium_prediction_rewards");
    expect(starResetMigration).not.toContain("player_profile_badges");
  });

  it("hides empty match cards and explains prediction rewards", () => {
    expect(predictionsView).toContain("Матчи скоро появятся");
    expect(predictionsView).toContain("match.exactScoreRewardStars");
    expect(predictionsView).toContain("match.outcomeRewardStars");
    expect(predictionsView).toContain("Награда указана в карточке");
    expect(predictionsView).toContain("matches.length ?");
  });

  it("centers the mobile hero actions and adapts prediction cards", () => {
    expect(headingCss).toMatch(
      /@media \(max-width: 720px\)[\s\S]*\.compendium-title-block\s*\{[\s\S]*text-align: center/,
    );
    expect(headingCss).toContain("justify-items: center");
    expect(headingCss).toMatch(
      /\.compendium-liquipedia-link\s*\{[\s\S]*margin-inline: auto/,
    );
    expect(predictionsCss).toContain("@media (max-width: 1050px)");
    expect(predictionsCss).toContain("grid-template-columns: 1fr");
  });

  it("keeps the mobile compendium heading compact and wraps long stage names", () => {
    expect(compendiumCss).toMatch(
      /@media \(max-width: 720px\)[\s\S]*\.compendium-hero-section\s*\{[^}]*padding:\s*28px 20px/,
    );
    expect(headingCss).toMatch(
      /@media \(max-width: 720px\)[\s\S]*\.compendium-tournament-countdown strong\s*\{[^}]*white-space:\s*normal/,
    );
  });

  it("renders permanent profile badges as Aegis shields", () => {
    expect(profileBadge).toContain("profile-event-badge-aegis");
    expect(profileBadge).toContain("aegis-frame");
    expect(profileBadge).toContain("aegis-blades");
    expect(profileCustomizationCss).toContain(".aegis-rune");
  });

  it("identifies the reroll owner from the session and updates one card", () => {
    expect(rerollRoute).toContain("const user = await requireCompendiumParticipantSession()");
    expect(rerollRoute).not.toContain("userId");
    expect(dashboard).toContain("rerollsRemaining");
    expect(dashboard).toContain("quest.id === questId");
    expect(questCard).toContain("compendium-reroll-button");
  });

  it("checks and reports the player's rerolled six-hero card", () => {
    expect(repository).toContain("compendium_user_quest_reroll_heroes");
    expect(repository).toContain("reroll.player_id = $3");
    expect(repository).toContain(
      "`compendium-quest-mutation:${input.playerId}:${input.questId}`",
    );
    expect(rerollRepository).toContain(
      "`compendium-quest-mutation:${input.playerId}:${input.questId}`",
    );
    expect(baseRepository).toContain("compendium_user_quest_reroll_heroes");
  });

  it("offers the rune challenge only to colored runes and Supporters", () => {
    for (const role of [
      "Руна Регенерации",
      "Руна Ускорения",
      "Руна Невидимости",
      "Руна Волшебства",
      "Руна Иллюзий",
      "Руна Усиления урона",
      "Суппортеры",
    ]) {
      expect(runeChallengeRoles).toContain(role);
    }
    expect(runeChallengeRoles).toContain('role !== "Руна Воды"');
    expect(runeChallengeRepository).toContain("player_discord_roles");
    expect(runeChallengeRepository).toContain("runeChallengeAccessRoleNames");
    expect(runeChallengeView).toContain("Испытание Рун");
    expect(runeChallengeView).toContain("Руна Воды не открывает");
  });

  it("locks a selected rune hero for seven days and checks a daily win", () => {
    expect(runeChallengeMigration).toContain(
      "compendium_rune_challenge_selections",
    );
    expect(runeChallengeMigration).toContain(
      "compendium_rune_challenge_completions",
    );
    expect(runeChallengeRepository).toContain("INTERVAL '7 days'");
    expect(runeChallengeService).toContain("findMatchingWin");
    expect(runeChallengeService).toContain("selection.selectedAt");
    expect(runeChallengeSelectionRoute).toContain("requireCompendiumParticipantSession()");
    expect(runeChallengeCheckRoute).toContain("requireCompendiumParticipantSession()");
    expect(runeChallengeView).toContain("compendium-check-button");
    expect(runeChallengeView).toContain(
      "Выбор героя откроет для вас уникальное испытание",
    );
    expect(dashboard).toContain("resetCountdown={countdown}");
    expect(runeChallengeView).toContain("До нового испытания");
  });

  it("keeps rune stars personal and allows race heroes in Rune Challenge", () => {
    expect(runeChallengeMigration).toContain(
      "CREATE OR REPLACE VIEW compendium_player_star_totals",
    );
    expect(runeChallengeMigration).toContain(
      "grant_ti_2026_profile_badges_after_change",
    );
    expect(rerollRepository).toContain(
      "runeChallengeTablesForDate(input.dateKey).selections",
    );
    expect(baseRepository).toContain(
      "compendium_rune_challenge_completions",
    );
    expect(runeChallengeService).not.toContain("dailyQuestExcludedHeroIds");
    expect(runeChallengeView).not.toContain("unavailableHeroIds");
    expect(runeChallengeRepository).not.toContain("cooldownBypassHeroIds");
    expect(dailyQuestExclusions).toContain(
      '"2026-08-15": [91, 19, 102, 98, 72]',
    );
    expect(runeChallengeCss).toContain("@media (max-width: 720px)");
  });
});
