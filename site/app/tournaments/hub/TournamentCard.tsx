"use client";

import Link from "next/link";
import {
  FiArchive,
  FiArrowRight,
  FiChevronDown,
  FiEdit3,
} from "react-icons/fi";
import {
  isPastTournament,
  type TournamentStatus,
} from "@/lib/tournaments";
import {
  formatTournamentDateRange,
  formatTournamentDirectoryDateRange,
} from "@/lib/tournament-date";
import {
  isSeasonLeague,
  isSeasonalTournament,
} from "@/lib/tournament-type";
import { shortTournamentName, type TournamentSummary } from "./tournament-hub-model";
import { TournamentStatusBadge } from "./TournamentStatusBadge";

export function TournamentCard({
  tournament,
  isAdmin,
  onStatusChange,
}: {
  tournament: TournamentSummary;
  isAdmin: boolean;
  onStatusChange: (id: number, status: TournamentStatus) => Promise<void>;
}) {
  const isPast = isPastTournament(tournament.status);
  const isCloseTournament = tournament.close_event_id !== null;
  const isSeasonLeagueTournament =
    !isCloseTournament && isSeasonLeague(tournament.tournament_type);
  const hasSeasonalBadge =
    !isCloseTournament && isSeasonalTournament(tournament.tournament_type);

  const title = shortTournamentName(tournament.name);
  const format = tournament.format.split("·").slice(0, 2).join("·").trim();
  const fullDate = formatTournamentDateRange(tournament.start_at, tournament.end_at);
  const date = formatTournamentDirectoryDateRange(tournament.start_at, tournament.end_at, isPast);

  return (
    <article className={`tournament-card status-${tournament.status}`}>
      <div className="tournament-card-row">
        <div className="tournament-card-heading">
          <h2 title={tournament.name}>{title}</h2>
          <span>{format}</span>
        </div>
        <span className="tournament-card-date" title={fullDate}>{date}</span>
        <div className="tournament-card-badges">
          <TournamentStatusBadge status={tournament.status} variant="compact" />
        </div>
        <Link
          className="tournament-card-link"
          href={`/tournaments/${tournament.slug}`}
          aria-label={(isPast ? "Результаты — " : "Открыть турнир — ") + tournament.name}
        >
          {isPast ? "Результаты" : "Открыть"} <FiArrowRight aria-hidden="true" />
        </Link>
      </div>

      <details className="tournament-card-details">
        <summary aria-label={"Подробности — " + tournament.name}>
          <FiChevronDown aria-hidden="true" />
        </summary>
        <div className="tournament-card-info">
          {(hasSeasonalBadge || isCloseTournament) && (
            <span className="tournament-seasonal-badge">
              {isCloseTournament ? "Клоз" : "Сезонный"}
            </span>
          )}
          {tournament.description && (
            <p className="tournament-card-description">{tournament.description}</p>
          )}
          <dl className="tournament-card-stats">
            <div>
              <dt>Формат</dt>
              <dd>{tournament.format}</dd>
            </div>
            <div>
              <dt>{isSeasonLeagueTournament || isCloseTournament ? "Участники" : "Команды"}</dt>
              <dd>
                {isSeasonLeagueTournament || isCloseTournament
                  ? tournament.participant_count
                  : isPast
                    ? tournament.team_count
                    : tournament.team_count + " / " + tournament.max_teams}
              </dd>
            </div>
            <div>
              <dt>{isCloseTournament ? "Матч" : isSeasonLeagueTournament ? "Туры" : "Результаты"}</dt>
              <dd>
                {isCloseTournament
                  ? "1"
                  : isSeasonLeagueTournament
                    ? tournament.season_round_count
                    : tournament.finished_match_count + " из " + tournament.match_count + " матчей"}
              </dd>
            </div>
          </dl>
          {isAdmin && (
            <div className="tournament-card-actions">
              <Link
                className="secondary-button compact"
                href={`/tournaments/${tournament.slug}?manage=1`}
              >
                <FiEdit3 aria-hidden="true" /> Управление
              </Link>
              {tournament.status === "finished" && (
                <button
                  className="text-action"
                  onClick={() => void onStatusChange(tournament.id, "archived")}
                  type="button"
                >
                  <FiArchive aria-hidden="true" /> В архив
                </button>
              )}
            </div>
          )}
        </div>
      </details>
    </article>
  );
}
