import {
  SEASON_PRIMARY_ROLE_WINS_REQUIRED,
  SEASON_RANKED_WIN_WINDOW_DAYS,
  SEASON_SECONDARY_ROLE_WINS_REQUIRED,
  type RankedWinSnapshot,
} from "@/lib/season-ranked-wins/model";
import type { SeasonRoundRegistration } from "./season-types";

const RANKED_WINS_REFRESH_INTERVAL_MS = 10 * 60 * 1_000;

export const SEASON_RANKED_WINS_ADMISSION_MESSAGE =
  "Ваши победы зафиксированы, вы допущены к участию";

export type SeasonRegistrationSort = "createdAt" | "nickname" | "tier";
export type SeasonRegistrationDirection = "ascending" | "descending";

const nicknameCollator = new Intl.Collator("ru", {
  numeric: true,
  sensitivity: "base",
});

export function sortSeasonRegistrations<
  Player extends Pick<SeasonRoundRegistration, "nickname" | "tier_snapshot" | "created_at">,
>(
  registrations: Player[],
  sort: SeasonRegistrationSort,
  direction: SeasonRegistrationDirection,
) {
  const multiplier = direction === "ascending" ? 1 : -1;
  return [...registrations].sort((left, right) => {
    let comparison = 0;
    if (sort === "nickname") {
      comparison = nicknameCollator.compare(left.nickname, right.nickname);
    } else if (sort === "tier") {
      if (left.tier_snapshot === null && right.tier_snapshot === null) {
        return nicknameCollator.compare(left.nickname, right.nickname);
      }
      if (left.tier_snapshot === null) return 1;
      if (right.tier_snapshot === null) return -1;
      comparison = left.tier_snapshot - right.tier_snapshot;
    } else {
      comparison =
        new Date(left.created_at).getTime() -
        new Date(right.created_at).getTime();
    }
    if (comparison !== 0) return comparison * multiplier;
    return nicknameCollator.compare(left.nickname, right.nickname);
  });
}

export function formatSeasonRegistrationMoment(value: string) {
  return new Intl.DateTimeFormat("ru-RU", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
    timeZone: "Europe/Moscow",
  }).format(new Date(value));
}

export function buildStratzRankedMatchesUrl(dotaId: string) {
  return (
    `https://stratz.com/players/${encodeURIComponent(dotaId)}` +
    "?duration=MONTH&durationAmount=1&lobbyTypeIds=7"
  );
}

export function buildDotabuffRankedMatchesUrl(dotaId: string) {
  return (
    `https://www.dotabuff.com/players/${encodeURIComponent(dotaId)}/matches` +
    "?lobby_type=ranked_matchmaking&date=month"
  );
}

export function hasSeasonRankedWinAdmission(
  snapshot: RankedWinSnapshot | null,
): boolean {
  return Boolean(
    snapshot
      && snapshot.primaryWins >= SEASON_PRIMARY_ROLE_WINS_REQUIRED
      && snapshot.secondaryWins >= SEASON_SECONDARY_ROLE_WINS_REQUIRED,
  );
}

export function shouldShowSeasonRankedWinsButton(
  isRegistered: boolean,
  isOrganizer: boolean,
): boolean {
  return !isRegistered || isOrganizer;
}

export function seasonRankedWinRequirementClass(
  wins: number | null,
  required: number,
  source: SeasonRoundRegistration["wins_source"],
): "manual" | "met" | "missing" {
  if (wins === null || wins < required) return "missing";
  return source === "manual" ? "manual" : "met";
}

export function seasonRankedWinsButtonLabel(
  isLoading: boolean,
  snapshot: RankedWinSnapshot | null,
): string {
  if (isLoading) return "Загружаем победы…";
  if (!snapshot) {
    return `Мои рейтинговые победы за ${SEASON_RANKED_WIN_WINDOW_DAYS} день до старта тура`;
  }
  if (hasSeasonRankedWinAdmission(snapshot)) {
    return SEASON_RANKED_WINS_ADMISSION_MESSAGE;
  }
  return `Осн. (${snapshot.primaryRole}) ${snapshot.primaryWins}/${SEASON_PRIMARY_ROLE_WINS_REQUIRED} · Доп. (${snapshot.secondaryRole}) ${snapshot.secondaryWins}/${SEASON_SECONDARY_ROLE_WINS_REQUIRED}`;
}

export function formatSeasonRankedWinsRefreshCountdown(
  registrations: SeasonRoundRegistration[],
  currentTime: number,
): string | null {
  if (!Number.isFinite(currentTime)) return null;
  const checkedTimes = registrations
    .map((registration) => Date.parse(registration.wins_checked_at ?? ""))
    .filter(Number.isFinite);
  if (!checkedTimes.length) return null;

  const latestCheckedTime = Math.max(...checkedTimes);
  const elapsedTime = Math.max(0, currentTime - latestCheckedTime);
  const completedIntervals = Math.floor(
    elapsedTime / RANKED_WINS_REFRESH_INTERVAL_MS,
  );
  const nextRefreshTime =
    latestCheckedTime +
    (completedIntervals + 1) * RANKED_WINS_REFRESH_INTERVAL_MS;
  const remainingSeconds = Math.max(
    0,
    Math.ceil((nextRefreshTime - currentTime) / 1_000),
  );
  const minutes = Math.floor(remainingSeconds / 60);
  const seconds = remainingSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}
