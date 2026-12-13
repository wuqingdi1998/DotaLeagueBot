import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

function source(path: string) {
  return readFileSync(new URL(path, import.meta.url), "utf8");
}

const tournamentListRoute = source("../app/api/tournaments/route.ts");
const tournamentCard = source(
  "../app/tournaments/hub/TournamentCard.tsx",
);
const tournamentDirectory = source("../app/tournaments/TournamentsHub.tsx");
const tournamentStatusBadge = source(
  "../app/tournaments/hub/TournamentStatusBadge.tsx",
);
const tournamentDirectoryStyles = source(
  "../app/styles/11-tournament-directory.css",
);
const tournamentStatusStyles = source("../app/styles/10-community-home.css");
const tournamentPreferenceMigration = source(
  "../../bot/database/migrations/0128_tournament_directory_preferences.sql",
);
const tournamentPreferenceRoute = source(
  "../app/api/tournament-directory-preferences/route.ts",
);
const tournamentPreferenceHook = source(
  "../app/tournaments/hooks/useTournamentArchivePreference.ts",
);

describe("tournament directory contract", () => {
  it("loads season participant and round totals", () => {
    expect(tournamentListRoute).toContain("t.tournament_type");
    expect(tournamentListRoute).toContain("t.season_round_count::int");
    expect(tournamentListRoute).toContain("AS participant_count");
    expect(tournamentListRoute).toContain(
      "participant.tournament_id = t.id",
    );
  });

  it("orders tournaments by their end date within each status", () => {
    expect(tournamentListRoute).toContain(
      "CASE WHEN t.status IN ('active', 'registration') THEN t.end_at END ASC",
    );
    expect(tournamentListRoute).toContain("t.end_at DESC");
    expect(tournamentListRoute).not.toContain(
      "CASE WHEN t.status IN ('active', 'registration') THEN t.start_at END ASC",
    );
  });

  it("uses season statistics only for seasonal tournament cards", () => {
    expect(tournamentCard).toContain(
      "isSeasonLeague(tournament.tournament_type)",
    );
    expect(tournamentCard).toContain(
      'isSeasonLeagueTournament || isCloseTournament ? "Участники" : "Команды"',
    );
    expect(tournamentCard).toContain(
      'isSeasonLeagueTournament ? "Туры" : "Результаты"',
    );
    expect(tournamentCard).toContain("tournament.participant_count");
    expect(tournamentCard).toContain("tournament.season_round_count");
    expect(tournamentCard).toContain("tournament-seasonal-badge");
    expect(tournamentCard).toContain("Сезонный");
  });

  it("offers all, seasonal, and archived tournament filters", () => {
    expect(tournamentDirectory).toContain('["all", "Все"]');
    expect(tournamentDirectory).toContain('["seasonal", "Сезонные"]');
    expect(tournamentDirectory).toContain('type="checkbox"');
    expect(tournamentDirectory).toContain("Скрыть архивные турниры");
    expect(tournamentDirectory).not.toContain("Текущие и будущие");
    expect(tournamentDirectory).not.toContain('["archive", "Архив"]');
  });

  it("restores and saves the archive checkbox for each logged-in participant", () => {
    expect(tournamentPreferenceMigration).toContain(
      "should_hide_archived_tournaments BOOLEAN NOT NULL DEFAULT FALSE",
    );
    expect(tournamentListRoute).toMatch(
      /loadTournamentDirectoryPreferences\(\s*user\?\.discordId \?\? null,?\s*\)/,
    );
    expect(tournamentPreferenceRoute).toContain("requireSession()");
    expect(tournamentPreferenceRoute).toContain(
      "saveTournamentDirectoryPreferences",
    );
    expect(tournamentPreferenceHook).toContain(
      '"/api/tournament-directory-preferences"',
    );
    expect(tournamentDirectory).toContain("useTournamentArchivePreference");
  });

  it("keeps details and organizer actions available in each compact row", () => {
    expect(tournamentDirectoryStyles).toMatch(
      /\.tournament-card-row\s*\{[^}]*min-height:\s*71px;/,
    );
    expect(tournamentCard).toMatch(/<h2>\s*<Link\s+className="tournament-card-link"/);
    expect(tournamentDirectoryStyles).toMatch(
      /\.tournament-card-link:hover,[\s\S]*?color:\s*var\(--text\);[^}]*text-decoration:\s*underline;/,
    );
    expect(tournamentCard).toMatch(
      /<details className="tournament-card-details">[\s\S]*?tournament-card-description[\s\S]*?tournament-card-stats[\s\S]*?Управление[\s\S]*?В архив[\s\S]*?<\/details>/,
    );
  });

  it("pulses only the registration status in every tournament card", () => {
    expect(tournamentCard).toContain("<TournamentStatusBadge");
    expect(tournamentDirectory).toContain("<TournamentCard");
    expect(tournamentStatusBadge).toMatch(
      /status === "registration" && \(\s*<i className="tournament-status-pulse"/,
    );
    expect(tournamentStatusStyles).toContain(
      ".tournament-status.registration .tournament-status-pulse",
    );
    expect(tournamentStatusStyles).toContain(
      "animation: tournament-registration-pulse",
    );
    expect(tournamentStatusStyles).toContain("margin-right: 40px");
    expect(tournamentStatusStyles).toContain("right: -30px");
    expect(tournamentStatusStyles).toMatch(
      /\.tournament-status\.registration \.tournament-status-pulse\s*\{[^}]*width:\s*16px;[^}]*height:\s*16px;/,
    );
    expect(tournamentStatusStyles).toContain(
      "@media (prefers-reduced-motion: reduce)",
    );
  });
});
