import type { SeasonStanding } from "@/lib/season";
import { sortSeasonRegistrations, type SeasonRegistrationDirection } from "./season-registration";
import type { SeasonFinalist } from "./season-types";

export type SeasonFinalistSort = "place" | "nickname" | "tier";

export function seasonFinalistPlaces(standings: SeasonStanding[]) {
  return new Map(
    standings
      .filter((row) => row.section === "active")
      .map((row, index) => [row.playerId, row.place ?? index + 1]),
  );
}

export function sortSeasonFinalists(
  finalists: SeasonFinalist[],
  places: ReturnType<typeof seasonFinalistPlaces>,
  sort: SeasonFinalistSort,
  direction: SeasonRegistrationDirection,
) {
  if (sort !== "place") return sortSeasonRegistrations(finalists, sort, direction);

  const alphabetical = sortSeasonRegistrations(finalists, "nickname", "ascending");
  return alphabetical.sort((left, right) => {
    const leftPlace = places.get(left.player_id);
    const rightPlace = places.get(right.player_id);
    if (leftPlace === undefined) return rightPlace === undefined ? 0 : 1;
    if (rightPlace === undefined) return -1;
    const comparison = Number.parseInt(String(leftPlace), 10) - Number.parseInt(String(rightPlace), 10);
    return direction === "ascending" ? comparison : -comparison;
  });
}
