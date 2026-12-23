import { Fragment } from "react";
import { PlayerProfileLink } from "@/app/components/PlayerProfileLink";
import type { SeasonPlacement } from "../model/season-nine-results";

export function SeasonPlacements({ placements, winnerPrize }: {
  placements: readonly SeasonPlacement[];
  winnerPrize: string;
}) {
  return (
    <ol className="season-placements">
      {placements.map(({ place, final, team, players, coach }) => (
        <li key={team} className={place === 1 ? "season-placement is-winner" : "season-placement"}>
          <div className="season-placement-heading">
            <span>{place}-е место{final && ` · ${final}`}</span>
            <strong>{team}</strong>
            {place === 1 && <span className="season-placement-prize">{winnerPrize}</span>}
          </div>
          {players && (
            <p>
              {players.map((player, index) => (
                <Fragment key={player.dotaId}>
                  {index > 0 && " · "}
                  <PlayerProfileLink {...player} showClanBadge={false} />
                </Fragment>
              ))}
            </p>
          )}
          {coach && (
            <p>Тренер · <PlayerProfileLink {...coach} showClanBadge={false} /></p>
          )}
        </li>
      ))}
    </ol>
  );
}
