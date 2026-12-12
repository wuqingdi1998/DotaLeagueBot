import type { SessionUser } from "@/app/components/SiteHeader";
import { moscowDateTimeInputToIso } from "../../../lib/moscow-date-time";
import {
  isSeasonalTournament,
  type TournamentType,
} from "../../../lib/tournament-type";
import type { TournamentStatus } from "@/lib/tournaments";

export type TournamentSummary = {
  id: number;
  slug: string;
  name: string;
  eyebrow: string;
  description: string;
  start_at: string;
  end_at: string;
  registration_starts_at: string | null;
  registration_deadline: string | null;
  status_label: string;
  format: string;
  team_size: number;
  max_teams: number;
  region: string;
  status: TournamentStatus;
  tournament_type: TournamentType;
  season_round_count: number;
  close_event_id: number | null;
  participant_count: number;
  team_count: number;
  match_count: number;
  finished_match_count: number;
};

export function shortTournamentName(name: string) {
  const season = /^Linken['’]s Sphere Esports (5[x×]5 League|League Cup) Season (\d+)$/i.exec(name);
  if (!season) return name;

  const [, category, number] = season;
  const title = category.toLowerCase() === "league cup" ? "Кубок лиги" : "Лига 5×5";
  return title + " · Сезон " + number;
}

export type TournamentListResponse = {
  tournaments: TournamentSummary[];
  user: SessionUser | null;
  preferences: TournamentDirectoryPreferences;
};

export type TournamentDirectoryFilter = "all" | "seasonal";

export type TournamentDirectoryPreferences = {
  shouldHideArchivedTournaments: boolean;
};

export function filterTournamentSummaries(
  tournaments: TournamentSummary[],
  filter: TournamentDirectoryFilter,
  shouldHideArchivedTournaments = false,
) {
  return tournaments.filter((tournament) => {
    const matchesDirectoryFilter =
      filter === "all" || (
        tournament.close_event_id === null &&
        isSeasonalTournament(tournament.tournament_type)
      );
    const matchesArchiveFilter =
      !shouldHideArchivedTournaments || tournament.status !== "archived";

    return matchesDirectoryFilter && matchesArchiveFilter;
  });
}

export type NewTournament = {
  tournament_type: TournamentType;
  season_round_count: number;
  slug: string;
  name: string;
  eyebrow: string;
  headline: string;
  headline_accent: string;
  description: string;
  about: string;
  start_at: string;
  end_at: string;
  playoff_starts_on: string;
  registration_starts_at: string;
  registration_deadline: string;
  status_label: string;
  format: string;
  team_size: number;
  max_teams: number;
  max_team_tier: number | null;
  show_tiers: boolean;
  region: string;
  server: string;
  check_in_minutes: number | null;
  show_start_in_overview: boolean;
  group_format: string;
  playoff_format: string;
  playoff_type: "single_elimination" | "double_elimination";
  final_format: string;
  discord_url: string;
  status: TournamentStatus;
};

export const emptyTournament: NewTournament = {
  tournament_type: "ordinary",
  season_round_count: 14,
  slug: "",
  name: "",
  eyebrow: "",
  headline: "",
  headline_accent: "",
  description: "",
  about: "",
  start_at: "",
  end_at: "",
  playoff_starts_on: "",
  registration_starts_at: "",
  registration_deadline: "",
  status_label: "",
  format: "",
  team_size: 5,
  max_teams: 8,
  max_team_tier: null,
  show_tiers: false,
  region: "EU / RU",
  server: "EU West",
  check_in_minutes: null,
  show_start_in_overview: true,
  group_format: "",
  playoff_format: "",
  playoff_type: "double_elimination",
  final_format: "",
  discord_url: "https://discord.gg/lsesports",
  status: "draft",
};

export const statusDetails: Record<
  TournamentStatus,
  { label: string; short: string }
> = {
  draft: { label: "Черновик", short: "Черновик организатора" },
  planned: { label: "Турнир запланирован", short: "Турнир запланирован" },
  registration: { label: "Регистрация", short: "Регистрация открыта" },
  active: { label: "Идёт сейчас", short: "Турнир идёт" },
  finished: { label: "Завершён", short: "Результаты опубликованы" },
  archived: { label: "Архив", short: "Архивный турнир" },
};

export function toTournamentIso(value: string) {
  return moscowDateTimeInputToIso(value) ?? value;
}

export function loadSavedTheme() {
  if (typeof window === "undefined") return "dark" as const;
  return window.localStorage.getItem("ls-theme") === "light"
    ? ("light" as const)
    : ("dark" as const);
}
