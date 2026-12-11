import Link from "next/link";
import { FiArrowUpRight } from "react-icons/fi";
import { leagueOverview } from "@/app/season/model/season-overview-model";
import { formatHomeEventDates, type UpcomingHomeEvent } from "../model/upcoming-events";

export function CommunityHome({ events }: { events: UpcomingHomeEvent[] | null }) {
  return (
    <div className="community-home">
      <div className="community-home-main">
        <section className="community-intro" aria-labelledby="community-title">
          <div className="community-mark" aria-hidden="true" />
          <h1 id="community-title">Турниры <span>по Dota 2</span></h1>
          <Link className="community-calendar-link" href={leagueOverview.calendarHref}>
            Смотреть календарь <FiArrowUpRight aria-hidden="true" />
          </Link>
        </section>

        <section className="community-schedule" aria-labelledby="community-schedule-title">
          <h2 id="community-schedule-title">Ближайшие события</h2>
          {events?.length ? (
            <ul className="community-event-list">
              {events.map(({ id, title, url, startDate, endDate }) => (
                <li key={id}>
                  <Link href={url ?? leagueOverview.calendarHref}>
                    <span className="community-event-date">{formatHomeEventDates(startDate, endDate)}</span>
                    <span>{title}</span>
                    <FiArrowUpRight aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="community-schedule-empty">
              {events ? "Ближайшие даты пока не объявлены." : "Расписание сейчас недоступно."}
            </p>
          )}
        </section>
      </div>

      <div className="community-shortcuts">
        <Link href={leagueOverview.tournamentHref}>Лига 5×5 <FiArrowUpRight aria-hidden="true" /></Link>
        <Link href="/season#league-cup">Кубок лиги <FiArrowUpRight aria-hidden="true" /></Link>
      </div>
    </div>
  );
}
