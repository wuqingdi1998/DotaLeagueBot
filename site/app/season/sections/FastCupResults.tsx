import Link from "next/link";
import { FiArrowRight } from "react-icons/fi";
import { SeasonPlacements } from "../components/SeasonPlacements";
import { fastCupPlacements } from "../model/season-nine-results";
import { fastCupOverviews, type SeasonTournamentLinks } from "../model/season-overview-model";

export function FastCupResults({ tournamentLinks }: { tournamentLinks: SeasonTournamentLinks }) {
  return (
    <section className="season-fast-cup-results" aria-labelledby="fast-cup-results-title">
      <h2 id="fast-cup-results-title">Fastcup</h2>
      {fastCupOverviews.map((cup) => (
        <article className={`fast-cup-card is-${cup.accent}`} key={cup.linkId}>
          <header className="season-fast-cup-result-header">
            <h3>{cup.title}</h3>
            <div className="season-fast-cup-result-facts">
              <span className="fast-cup-period">{cup.period}</span>
              <span className="fast-cup-format">{cup.format}</span>
            </div>
          </header>
          <SeasonPlacements placements={fastCupPlacements[cup.accent]} winnerPrize={cup.prize} />
          <Link className="fast-cup-open-link" href={tournamentLinks[cup.linkId] ?? `/tournaments/${cup.linkId}`}>
            Открыть турнир <FiArrowRight aria-hidden="true" />
          </Link>
        </article>
      ))}
    </section>
  );
}
