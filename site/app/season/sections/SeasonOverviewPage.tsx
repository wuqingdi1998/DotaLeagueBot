import Link from "next/link";
import { FiArrowRight, FiCalendar } from "react-icons/fi";
import { SeasonTournamentLinkEditor } from "../admin/SeasonTournamentLinkEditor";
import { LeagueOverviewCard } from "../components/LeagueOverviewCard";
import { LeagueCupOverviewCard } from "../components/LeagueCupOverviewCard";
import {
  leagueOverview,
  leagueCupOverview,
  seasonIntroduction,
  seasonPeriod,
  type SeasonTournamentLinks,
} from "../model/season-overview-model";
import { SeasonPlacements } from "../components/SeasonPlacements";
import { leagueCupPlacements, leagueFinalPlacements, leagueFinalPrize } from "../model/season-nine-results";
import { FastCupResults } from "./FastCupResults";
import { FastCupsOverview } from "./FastCupsOverview";

type SeasonOverviewPageProps = {
  currentMoscowDate: string;
  isSeasonComplete: boolean;
  isOrganizer: boolean;
  tournamentLinks: SeasonTournamentLinks;
};

export function SeasonOverviewPage({
  currentMoscowDate,
  isSeasonComplete,
  isOrganizer,
  tournamentLinks,
}: SeasonOverviewPageProps) {
  const leagueCupHref =
    tournamentLinks[leagueCupOverview.linkId] ??
    (isSeasonComplete ? `/tournaments/${leagueCupOverview.linkId}` : leagueCupOverview.tournamentHref);

  return (
    <section className="season-overview" aria-labelledby="season-title">
      <header className="season-overview-heading">
        <div className="season-overview-copy">
          <div className="season-overview-title-row">
            <h1 id="season-title">{isSeasonComplete ? "9-й сезон завершён" : "Сезон"}</h1>
            <span>{seasonPeriod}</span>
            <Link
              className="season-title-calendar-link"
              href={leagueOverview.calendarHref}
            >
              <FiCalendar aria-hidden="true" />
              Смотреть календарь
              <FiArrowRight aria-hidden="true" />
            </Link>
          </div>
          {!isSeasonComplete && <p>{seasonIntroduction}</p>}
        </div>
      </header>

      <div className="season-primary-grid">
        <LeagueOverviewCard
          results={isSeasonComplete ? (
            <SeasonPlacements placements={leagueFinalPlacements} winnerPrize={leagueFinalPrize} />
          ) : undefined}
        />
        <LeagueCupOverviewCard
          tournamentHref={leagueCupHref}
          results={isSeasonComplete ? <SeasonPlacements placements={leagueCupPlacements} winnerPrize={leagueCupOverview.prize} /> : undefined}
          linkEditor={
            isOrganizer && !leagueCupHref ? (
              <SeasonTournamentLinkEditor
                linkId={leagueCupOverview.linkId}
                tournamentTitle={leagueCupOverview.title}
              />
            ) : undefined
          }
        />
      </div>
      {isSeasonComplete ? (
        <FastCupResults tournamentLinks={tournamentLinks} />
      ) : (
        <FastCupsOverview
          currentMoscowDate={currentMoscowDate}
          isOrganizer={isOrganizer}
          tournamentLinks={tournamentLinks}
        />
      )}
    </section>
  );
}
