import { leagueFinalPrize, leagueFinalWinners } from "../model/season-nine-results";

export function LeagueWinners() {
  return (
    <ul className="season-placements">
      {leagueFinalWinners.map(({ label, team, players }) => (
        <li className="season-placement is-winner" key={team}>
          <div className="season-placement-heading">
            <span>{label}</span>
            <strong>{team}</strong>
            <span className="season-placement-prize">{leagueFinalPrize}</span>
          </div>
          <p>{players.join(" · ")}</p>
        </li>
      ))}
    </ul>
  );
}
