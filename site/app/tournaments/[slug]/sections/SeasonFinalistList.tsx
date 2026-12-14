import { useState } from "react";
import type { SeasonStanding } from "@/lib/season";
import { SeasonPlayerSortButton } from "../components/SeasonPlayerSortButton";
import { SeasonRegistrationPlayer } from "../components/SeasonRegistrationPlayer";
import {
  seasonFinalistPlaces,
  sortSeasonFinalists,
  type SeasonFinalistSort,
} from "../model/season-finalists";
import type { SeasonRegistrationDirection } from "../model/season-registration";
import type { SeasonFinalist } from "../model/season-types";

const sortOptions: Array<{ key: SeasonFinalistSort; label: string }> = [
  { key: "place", label: "По месту" },
  { key: "tier", label: "По тиру" },
  { key: "nickname", label: "По нику" },
];

export function SeasonFinalistList({
  finalists,
  standings,
}: {
  finalists: SeasonFinalist[];
  standings: SeasonStanding[];
}) {
  const [sort, setSort] = useState<SeasonFinalistSort>("place");
  const [direction, setDirection] = useState<SeasonRegistrationDirection>("ascending");
  const places = seasonFinalistPlaces(standings);
  const players = sortSeasonFinalists(finalists, places, sort, direction);

  function changeSort(nextSort: SeasonFinalistSort) {
    setDirection(sort === nextSort
      ? direction === "ascending" ? "descending" : "ascending"
      : nextSort === "tier" ? "descending" : "ascending");
    setSort(nextSort);
  }

  return (
    <section className="season-finalists">
      <div className="season-registration-list-heading">
        <h4>Подтверждённые участники финалов</h4>
        {players.length > 0 && (
          <div className="season-registration-sorts" aria-label="Сортировка списка">
            {sortOptions.map(({ key, label }) => (
              <SeasonPlayerSortButton
                key={key}
                label={label}
                active={sort === key}
                direction={direction}
                onClick={() => changeSort(key)}
              />
            ))}
          </div>
        )}
      </div>
      {players.length ? (
        <table className="season-finalist-table">
          <thead>
            <tr>
              <th scope="col">Игрок</th>
              <th scope="col">Тир</th>
              <th scope="col">Роли</th>
              <th scope="col">Место в лиге</th>
            </tr>
          </thead>
          <tbody>
            {players.map((player) => (
              <tr key={player.player_id}>
                <td>
                  <span className="season-registration-player">
                    <SeasonRegistrationPlayer player={player} />
                  </span>
                </td>
                <td><strong className="season-registration-tier">{player.tier_snapshot ?? "–"}</strong></td>
                <td>{player.positions || "–"}</td>
                <td>{places.get(player.player_id) ?? "–"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <p className="season-empty-copy">Подтверждённых игроков пока нет.</p>
      )}
    </section>
  );
}
