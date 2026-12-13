import Image from "next/image";
import Link from "next/link";
import { FiArrowUpRight, FiCalendar, FiChevronDown } from "react-icons/fi";
import { leagueCupOverview, leagueOverview } from "@/app/season/model/season-overview-model";
import { tournamentTabHref } from "@/app/tournaments/[slug]/model/tournament-route";
import { formatHomeEventDates, type UpcomingHomeEvent } from "../model/upcoming-events";

export function CommunityHome({ events }: { events: UpcomingHomeEvent[] | null }) {
  return (
    <div className="community-home">
      <div className="community-home-main">
        <section className="community-intro" aria-labelledby="community-title">
          <div className="community-hero-art" aria-hidden="true">
            <Image
              src="https://cdn.cloudflare.steamstatic.com/steamcommunity/public/images/items/570/324c55a744431d2584db3c9ad7600ded752510de.jpg"
              alt=""
              fill
              preload
              sizes="(max-width: 760px) 64vw, 36vw"
            />
          </div>
          <div>
            <h1 id="community-title">Турниры <span>по Dota 2</span></h1>
            <p className="community-hero-copy">Любительские турниры<br />для игроков от &quot;Героя&quot;</p>
          </div>
          <div className="community-hero-actions">
            <Link className="community-calendar-link" href={leagueOverview.calendarHref}>
              <FiCalendar aria-hidden="true" />
              Смотреть календарь
              <FiArrowUpRight aria-hidden="true" />
            </Link>
            <details className="community-hero-help">
              <summary>Как принять участие <FiChevronDown aria-hidden="true" /></summary>
              <div className="community-hero-help-content">
                <ol>
                  <li>
                    Вступи в <a href="https://discord.gg/lsesports">Discord</a> и заполни анкету в{" "}
                    <a href="https://discord.com/channels/328205360466755584/1457019432034504776">#регистрация</a>.
                  </li>
                  <li>Войди на сайт через тот же Discord.</li>
                  <li>Выбери <Link href="/tournaments">турнир</Link> или запишись на тур сезонной лиги.</li>
                </ol>
                <p>
                  Вопросы по рангу, тиру или участию —{" "}
                  <a href="https://discord.com/users/311247030422863882">@frokeng</a>.
                </p>
              </div>
            </details>
          </div>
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
        <Link href={leagueOverview.tournamentHref}>Сезонная лига <FiArrowUpRight aria-hidden="true" /></Link>
        <Link href={tournamentTabHref(leagueCupOverview.linkId, "overview")}>Кубок лиги <FiArrowUpRight aria-hidden="true" /></Link>
      </div>
    </div>
  );
}
