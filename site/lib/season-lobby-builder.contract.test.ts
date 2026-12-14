import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

function source(path: string) {
  return readFileSync(new URL(path, import.meta.url), "utf8");
}

const migration = source(
  "../../bot/database/migrations/0078_season_round_lobby_builder.sql",
);
const actions = source(
  "../app/api/admin/season/season-lobby-configuration-actions.ts",
);
const assignmentRules = source("./season-lobby-assignment.ts");
const seasonRoute = source("../app/api/season/route.ts");
const builder = source(
  "../app/tournaments/[slug]/admin/SeasonLobbyBuilder.tsx",
);
const builderLobby = source(
  "../app/tournaments/[slug]/admin/SeasonLobbyBuilderLobby.tsx",
);
const winRateHints = source(
  "../app/tournaments/[slug]/model/season-lobby-win-rate.ts",
);
const optimizationMenu = source(
  "../app/tournaments/[slug]/admin/SeasonLobbyOptimizationMenu.tsx",
);
const reserve = source(
  "../app/tournaments/[slug]/admin/SeasonLobbyReserve.tsx",
);
const roundPanel = source(
  "../app/tournaments/[slug]/sections/SeasonRoundsPanel.tsx",
);
const seasonAdmin = source(
  "../app/tournaments/[slug]/admin/SeasonAdminPanel.tsx",
);
const lobbyDisplay = source(
  "../app/tournaments/[slug]/sections/SeasonLobbyDisplay.tsx",
);
const builderStyles = source(
  "../app/styles/56-season-lobby-builder.css",
);
const winRateStyles = source(
  "../app/styles/56-season-lobby-win-rate.css",
);
const optimizationMenuStyles = source(
  "../app/styles/56-season-lobby-optimization-menu.css",
);
const optimizationActions = source(
  "../app/api/admin/season/season-lobby-optimization-actions.ts",
);
const configurationStore = source(
  "../app/api/admin/season/season-lobby-configuration-store.ts",
);
const matchActions = source(
  "../app/api/admin/season/season-match-actions.ts",
);
const teamNameSettings = source(
  "../app/api/admin/season/season-lobby-team-name-settings.ts",
);
const teamNameMigration = source(
  "../../bot/database/migrations/0125_season_nine_lobby_team_names.sql",
);

describe("season lobby builder contract", () => {
  it("stores configuration status and exact team slots", () => {
    expect(migration).toContain("lobby_configuration_status");
    expect(migration).toContain("slot_number");
    expect(migration).toContain("season_match_participants_slot_idx");
  });

  it("shows tier and roles and highlights the current drop slot", () => {
    expect(seasonRoute).toContain("AS positions");
    expect(reserve).toContain("registration.positions");
    expect(builderLobby).toContain("player.positions");
    expect(builderLobby).toContain('" drag-over"');
    expect(reserve).toContain(
      'sortSeasonRegistrations(registrations, "tier", "descending")',
    );
  });

  it("keeps only unassigned players in the compact pool", () => {
    expect(builder).toContain("assignedPlayerIds.has(registration.player_id)");
    expect(builder).toContain("unassignedRegistrations");
    expect(reserve).toContain("Запас");
    expect(reserve).not.toContain("Не распределён");
    expect(reserve).not.toContain("<small>Тир</small>");
    expect(reserve).not.toContain("<small>Роли</small>");
    expect(reserve).toContain("--season-builder-nickname-width");
  });

  it("creates one to four named lobbies and validates complete 5 by 5 teams", () => {
    expect(configurationStore).toContain("Верхнее лобби");
    expect(configurationStore).toContain("Среднее лобби");
    expect(configurationStore).toContain("Нижнее лобби");
    expect(configurationStore).toContain("Самое нижнее лобби");
    expect(actions).toContain("team_a_count = 5");
    expect(actions).toContain("team_b_count = 5");
  });

  it("keeps the configured season 9 team names in every regular round", () => {
    expect(teamNameMigration).toContain("Верхнее лобби', 'Викинги', 'Самураи");
    expect(teamNameMigration).toContain("Среднее лобби', 'Монголы', 'Ацтеки");
    expect(teamNameMigration).toContain("Нижнее лобби', 'Крестоносцы', 'Спартанцы");
    expect(teamNameMigration).toContain("tournament.slug = 'league-season-9'");
    expect(teamNameMigration).toContain("round.round_kind = 'regular'");
    expect(teamNameSettings).toContain("season_lobby_team_name_settings");
    expect(configurationStore).toContain("applyConfiguredSeasonLobbyTeamNames");
    expect(matchActions).toContain("applyConfiguredSeasonLobbyTeamNames");
  });

  it("keeps draft lineups private and exposes published lineups", () => {
    expect(seasonRoute).toContain("lobby_configuration_status = 'published'");
    expect(builder).toContain("Скрыто от участников");
    expect(builder).toContain("Зафиксировать лобби");
    expect(builder).toContain("Отменить публикацию");
    expect(roundPanel).toContain("showPublicLobbies");
  });

  it("places the organizer editor only inside the selected round tab", () => {
    expect(roundPanel).toContain("<SeasonLobbyBuilder round={round} />");
    expect(builder).toContain("Редактор лобби этого тура");
    expect(builder).toContain("Создать лобби");
    expect(builder).toContain("Добавить ещё одно лобби");
    expect(builder).toContain("Удалить одно лобби");
    expect(seasonAdmin).not.toContain("SeasonLobbyBuilder");
    expect(seasonAdmin).not.toContain("Распределение зарегистрированных игроков");
  });

  it("lets the organizer set the visible start time without a draft badge", () => {
    expect(builderLobby).toContain("SeasonLobbyScheduleEditor");
    expect(builderLobby).toContain("<SeasonLobbyScheduleEditor lobby={lobby} />");
    expect(lobbyDisplay).toContain("lobbyScheduledAt={lobby.scheduled_at}");
    expect(lobbyDisplay).toContain("lobbyScheduledAt ?? match.scheduled_at");
    expect(lobbyDisplay).not.toContain("seasonLobbyStatusLabel");
  });

  it("swaps an occupied target into the dragged player's previous slot", () => {
    expect(actions).toContain("planSeasonLobbySlotDrop");
    expect(assignmentRules).toContain("placements.push({ ...source, ...occupiedPlayer })");
  });

  it("keeps player labels aligned and uses the shared player colors", () => {
    expect(builderLobby).toContain(
      'className="season-builder-slot-tier season-builder-tier-badge"',
    );
    expect(builderLobby).toContain('className="season-builder-slot-roles"');
    expect(builderStyles).toContain("padding: 4px 12px");
    expect(builderStyles).toMatch(
      /\.season-builder-player-name[^}]*justify-content: flex-start;/,
    );
    expect(builderStyles).toMatch(
      /\.season-builder-player-roles[^}]*justify-content: flex-end;/,
    );
    expect(builderStyles).toContain("color: var(--season-player-name-color)");
    expect(builderStyles).toContain("color: var(--season-player-tier-color)");
    expect(builderStyles).toContain("color: var(--season-player-roles-color)");
  });

  it("optimizes complete lobbies and leaves the remaining players in reserve", () => {
    const lobbies = builder.indexOf('className="season-builder-lobbies"');
    const reserveComponent = builder.indexOf("<SeasonLobbyReserve", lobbies);

    expect(builder).toContain("Оптимальный состав");
    expect(builder).toContain('mutate("optimize",');
    expect(builder).toContain("По тиру сверху вниз");
    expect(builder).toContain('mutate("sortTier")');
    expect(reserveComponent).toBeGreaterThan(lobbies);
    expect(reserve).toContain("Запас");
    expect(optimizationActions).toContain("optimizeSeasonLobbyPlayers");
    expect(optimizationActions).toContain("ORDER BY roster.created_at, roster.player_id");
    expect(optimizationActions).toContain("reservePlayerIds");
    expect(optimizationActions).toContain("sortSeasonLobbyTeamByTier");
  });

  it("opens five optimal lineup choices and both challenge modes", () => {
    expect(optimizationMenu).toContain("Оптимальный состав");
    expect(optimizationMenu).toContain("OPTIMAL_SEASON_LOBBY_VARIANTS.map");
    expect(source("./season-lobby-variants.ts")).toContain('"optimal5"');
    expect(source("./season-lobby-variants.ts")).not.toMatch(/"optimal[6-9]"/);
    expect(optimizationMenu).toContain("Играли вместе");
    expect(optimizationMenu).toContain("Челлендж");
    expect(optimizationMenu).toContain("Челлендж ALT");
    expect(optimizationMenu).toContain('selectVariant("optimal")');
    expect(builder).toContain("optimizationVariant: variant");
    expect(optimizationMenuStyles).toContain(
      ".season-builder-optimization-menu:hover .season-builder-optimization-options",
    );
    expect(optimizationMenuStyles).toContain(
      ".season-builder-optimization-menu:focus-within .season-builder-optimization-options",
    );
    expect(optimizationActions).toContain("loadSeasonLobbyPairHistory");
    expect(source("./season-lobby-pair-history.ts")).toContain(
      "historical_round.round_number < current.round_number",
    );
  });

  it("shows tier badges with shared corners in reserve and assigned lobby slots", () => {
    expect(reserve).toContain(
      'className="season-builder-player-tier season-builder-tier-badge"',
    );
    expect(builderLobby).toContain(
      'className="season-builder-slot-tier season-builder-tier-badge"',
    );
    expect(builderStyles).toMatch(
      /\.season-builder-tier-badge \{[\s\S]*?border-radius: var\(--site-corner\);/,
    );
  });

  it("shows seasonal win rates without feeding them into lineup optimization", () => {
    expect(builder).toContain(
      "season.data?.previewStandings ?? season.data?.standings",
    );
    expect(builder).toContain("showWinRates={!singleLobby}");
    expect(builderLobby).toContain("season-builder-win-rate-badge");
    expect(builderLobby).toContain("Средний винрейт пятёрки");
    expect(winRateHints).toContain("MINIMUM_ROUNDS_FOR_REAL_WIN_RATE = 3");
    expect(winRateHints).toContain('label: "~50%"');
    expect(winRateStyles).toContain("color: var(--season-player-tier-color)");
    expect(winRateStyles).toContain("min-width: 64px");
    expect(optimizationActions).not.toContain("winRate");
    expect(optimizationActions).not.toContain("playedRounds");
  });
});
