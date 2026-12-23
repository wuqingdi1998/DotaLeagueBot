import Link from "next/link";
import type { ReactNode } from "react";
import { FiArrowRight, FiAward, FiCalendar, FiStar, FiUserCheck } from "react-icons/fi";
import { leagueCupOverview } from "../model/season-overview-model";

type LeagueCupOverviewCardProps = {
  tournamentHref: string | null;
  linkEditor?: ReactNode;
  results?: ReactNode;
};

export function LeagueCupOverviewCard({
  tournamentHref,
  linkEditor,
  results,
}: LeagueCupOverviewCardProps) {
  return (
    <article id="league-cup" className="season-feature-card season-cup-card">
      <div className="season-card-heading">
        <div>
          <span className="season-card-kicker">Специальный турнир</span>
          <h2>{leagueCupOverview.title}</h2>
        </div>
        <span className="season-format-badge">{leagueCupOverview.descriptor}</span>
      </div>

      <p className="season-card-period">
        <FiCalendar aria-hidden="true" />
        {leagueCupOverview.period}
      </p>

      {results ?? (
        <>
          <p className="season-card-summary">{leagueCupOverview.summary}</p>

          <div className="season-registration-callout">
            <FiUserCheck aria-hidden="true" />
            <strong>{leagueCupOverview.roster}</strong>
          </div>

          <div className="season-scoring-line">
            <FiStar aria-hidden="true" />
            <div>
              <strong>{leagueCupOverview.groupStage}</strong>
              <span>{leagueCupOverview.playoffs}</span>
            </div>
          </div>

          <div className="season-league-outcome">
            <div className="season-final-callout">
              <strong>{leagueCupOverview.stageTimelineLabel}</strong>
              <span>{leagueCupOverview.stageTimelineExplanation}</span>
            </div>
            <div className="season-prize">
              <FiAward aria-hidden="true" />
              <span>Призовой фонд</span>
              <strong>{leagueCupOverview.prize}</strong>
            </div>
          </div>
        </>
      )}

      <div className="season-card-action">
        {tournamentHref ? (
          <Link className="season-tournament-link" href={tournamentHref}>
            Открыть кубок
            <FiArrowRight aria-hidden="true" />
          </Link>
        ) : (
          <span
            className="season-tournament-link is-disabled"
            aria-disabled="true"
          >
            Открыть кубок
            <FiArrowRight aria-hidden="true" />
          </span>
        )}
        {linkEditor}
      </div>
    </article>
  );
}
