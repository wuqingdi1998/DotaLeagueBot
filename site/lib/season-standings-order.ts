import type { SeasonStanding, SeasonStandingMatch } from "./season";

export const seasonNineSlug = "league-season-9";

export type SeasonStandingPerformance = {
  nickname: string;
  points: number;
  winRate: number | null;
  playedRounds: number;
};

export type SeasonPenaltyStageOrder = {
  nickname: string;
  penaltyStages: Array<number | null>;
};

export function compareSeasonStandingPerformance(
  left: SeasonStandingPerformance,
  right: SeasonStandingPerformance,
) {
  return compareSeasonStandingTotals(left, right) ||
    left.nickname.localeCompare(right.nickname, "ru");
}

function compareSeasonStandingTotals(
  left: SeasonStandingPerformance,
  right: SeasonStandingPerformance,
) {
  return (
    right.points - left.points ||
    (right.winRate ?? -1) - (left.winRate ?? -1) ||
    right.playedRounds - left.playedRounds
  );
}

export function trackSeasonStandingResults() {
  const latestResults = new Map<string, {
    roundNumber: number;
    scheduledAt: number;
    matchId: number;
    points: number;
  }>();

  return {
    record(playerId: string, roundNumber: number, match: SeasonStandingMatch, points: number) {
      const scheduledAt = Date.parse(match.scheduledAt ?? "") || 0;
      const previous = latestResults.get(playerId);
      if (!previous || (roundNumber - previous.roundNumber ||
        scheduledAt - previous.scheduledAt || match.id - previous.matchId) > 0) {
        latestResults.set(playerId, { roundNumber, scheduledAt, matchId: match.id, points });
      }
    },
    pointsFor(playerId: string) {
      return latestResults.get(playerId)?.points ?? -1;
    },
  };
}

export function rankSeasonStandings(
  rows: SeasonStanding[],
  usesFinalTieBreakers: boolean,
  lastResultPointsFor: (playerId: string) => number,
) {
  if (!usesFinalTieBreakers) {
    return rows.sort((left, right) =>
      (left.rankSnapshot ?? Number.MAX_SAFE_INTEGER) -
        (right.rankSnapshot ?? Number.MAX_SAFE_INTEGER) ||
      compareSeasonStandingPerformance(left, right),
    );
  }

  const compare = (left: SeasonStanding, right: SeasonStanding) =>
    compareSeasonStandingTotals(left, right) ||
    left.penaltyStrikes - right.penaltyStrikes ||
    lastResultPointsFor(right.playerId) - lastResultPointsFor(left.playerId);
  rows.sort((left, right) => compare(left, right) || left.nickname.localeCompare(right.nickname, "ru"));

  const ranked = rows.filter((row) => row.section === "active");
  for (let first = 0; first < ranked.length;) {
    let end = first + 1;
    while (end < ranked.length && compare(ranked[first], ranked[end]) === 0) end += 1;
    const place = end === first + 1 ? end : `${first + 1}–${end}`;
    for (let index = first; index < end; index += 1) ranked[index].place = place;
    first = end;
  }
  return rows;
}

export function compareSeasonPenaltyStages(
  left: SeasonPenaltyStageOrder,
  right: SeasonPenaltyStageOrder,
) {
  const stageCount = Math.max(
    left.penaltyStages.length,
    right.penaltyStages.length,
  );
  for (let index = 0; index < stageCount; index += 1) {
    const difference =
      (right.penaltyStages[index] ?? -1) -
      (left.penaltyStages[index] ?? -1);
    if (difference !== 0) return difference;
  }
  return left.nickname.localeCompare(right.nickname, "ru");
}
