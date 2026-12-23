import type { SeasonPlacement } from "../model/season-nine-results";

export function SeasonPlacements({ placements, winnerPrize }: {
  placements: readonly SeasonPlacement[];
  winnerPrize: string;
}) {
  return (
    <ol className="season-placements">
      {placements.map(({ place, team, players, coach }) => (
        <li key={place} className={place === 1 ? "season-placement is-winner" : "season-placement"}>
          <div className="season-placement-heading">
            <span>{place}-е место</span>
            <strong>{team}</strong>
            {place === 1 && <span className="season-placement-prize">{winnerPrize}</span>}
          </div>
          {players && <p>{players.join(" · ")}</p>}
          {coach && <p>Тренер · {coach}</p>}
        </li>
      ))}
    </ol>
  );
}
