"use client";

import Link from "next/link";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type FocusEvent,
  type UIEvent,
} from "react";
import { FaMedal } from "react-icons/fa";
import { FiSearch, FiX } from "react-icons/fi";
import { AvatarImage } from "@/app/components/AvatarImage";
import { HorizontalDragScroll } from "@/app/components/HorizontalDragScroll";
import { OctoberClanBadge } from "@/app/components/october-clan-badges/OctoberClanBadge";
import type {
  HallOfFameMedal,
  HallOfFamePlayer,
  HallOfFameTournament,
} from "@/lib/hall-of-fame";

const medalLabels: Record<HallOfFameMedal, string> = {
  gold: "Золото",
  silver: "Серебро",
  bronze: "Бронза",
};

export function HallOfFameTable({
  players,
  tournaments,
}: {
  players: HallOfFamePlayer[];
  tournaments: HallOfFameTournament[];
}) {
  const [search, setSearch] = useState("");
  const tableRef = useRef<HTMLDivElement>(null);
  const visiblePlayers = useMemo(() => {
    const normalizedSearch = search.trim().toLocaleLowerCase("ru-RU");
    return players
      .map((player, index) => ({ player, rank: index + 1 }))
      .filter(({ player }) =>
        player.nickname
          .toLocaleLowerCase("ru-RU")
          .includes(normalizedSearch),
      );
  }, [players, search]);

  useEffect(() => {
    const table = tableRef.current;
    const siteHeader = table?.closest(".platform-shell")?.querySelector(".site-header");
    if (!table || !siteHeader) return;
    const update = () => {
      table.style.setProperty("--hall-site-header-height", `${siteHeader.getBoundingClientRect().height}px`);
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(siteHeader);
    return () => observer.disconnect();
  }, []);

  function syncTournamentHeading(event: UIEvent<HTMLDivElement>) {
    tableRef.current?.style.setProperty("--hall-scroll-left", `${event.currentTarget.scrollLeft}px`);
  }

  function revealFocusedTournament(event: FocusEvent<HTMLDivElement>) {
    const viewport = event.currentTarget.getBoundingClientRect();
    const link = event.target.getBoundingClientRect();
    const offset = link.left < viewport.left
      ? link.left - viewport.left
      : Math.max(0, link.right - viewport.right);
    if (offset) tableRef.current?.querySelector(".hall-medal-scroll")?.scrollBy({ left: offset });
  }

  return (
    <>
      <label className="hall-search">
        <FiSearch aria-hidden="true" />
        <input
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Найти игрока по никнейму"
        />
        {search && (
          <button
            type="button"
            onClick={() => setSearch("")}
            aria-label="Очистить поиск"
          >
            <FiX aria-hidden="true" />
          </button>
        )}
      </label>

      <div
        ref={tableRef}
        className="hall-table hall-medal-table"
        role="region"
        aria-label="Медальный зачёт"
        style={{ "--hall-season-count": tournaments.length } as CSSProperties}
      >
        <div className="hall-medal-grid hall-sticky-head">
          <div className="hall-player-row hall-panel-head hall-head">
            <span>Место</span>
            <span>Игрок</span>
          </div>
          <div className="hall-season-head" onFocus={revealFocusedTournament}>
            <div className="hall-season-track hall-season-row hall-panel-head hall-head">
              {tournaments.map((tournament) => (
                <Link
                  className="hall-season-tournament"
                  href={`/tournaments/${tournament.slug}`}
                  title={tournament.name}
                  key={tournament.id}
                >
                  {tournament.name}
                </Link>
              ))}
            </div>
          </div>
          <div className="hall-totals-row hall-panel-head hall-head">
            <span className="hall-medal-heading gold">
              <FaMedal aria-hidden="true" />
              <b>Золото</b>
            </span>
            <span className="hall-medal-heading silver">
              <FaMedal aria-hidden="true" />
              <b>Серебро</b>
            </span>
            <span className="hall-medal-heading bronze">
              <FaMedal aria-hidden="true" />
              <b>Бронза</b>
            </span>
          </div>
        </div>

        <div className="hall-medal-grid">
          <div className="hall-player-panel">
            {visiblePlayers.map(({ player, rank }) => {
              const playerContent = (
                <>
                  <strong>{rank}</strong>
                  <span className="hall-player">
                    <AvatarImage
                      source={player.avatarUrl}
                      alt=""
                      width={46}
                      height={46}
                      unoptimized
                      fallback={
                        <i>{player.nickname.slice(0, 1).toUpperCase()}</i>
                      }
                    />
                    <b>
                      {player.nickname}
                      <OctoberClanBadge dotaId={player.dotaId} />
                    </b>
                  </span>
                </>
              );
              return player.isArchive || !player.dotaId ? (
                <div
                  className="hall-player-row hall-panel-row hall-archive-row"
                  key={player.identityId}
                >
                  {playerContent}
                </div>
              ) : (
                <Link
                  className="hall-player-row hall-panel-row"
                  href={`/players/${player.dotaId}`}
                  key={player.identityId}
                >
                  {playerContent}
                </Link>
              );
            })}
          </div>

          <HorizontalDragScroll
            className="hall-medal-scroll"
            role="region"
            aria-label="Прокрутка сезонных турниров"
            tabIndex={0}
            onScroll={syncTournamentHeading}
          >
            <div className="hall-season-track hall-season-panel">
              {visiblePlayers.map(({ player }) => (
                <div
                  className="hall-season-row hall-panel-row"
                  key={player.identityId}
                >
                  {tournaments.map((tournament) => {
                    const medal = player.tournamentMedals[tournament.id];
                    return (
                      <span
                        className={`hall-season-medal ${medal ?? "none"}`}
                        aria-label={`${tournament.name}: ${medal ? medalLabels[medal] : "без медали"}`}
                        title={medal ? medalLabels[medal] : "Без медали"}
                        key={tournament.id}
                      >
                        {medal ? <FaMedal aria-hidden="true" /> : "—"}
                      </span>
                    );
                  })}
                </div>
              ))}
            </div>
          </HorizontalDragScroll>

          <div className="hall-totals-panel">
            {visiblePlayers.map(({ player }) => (
              <div className="hall-totals-row hall-panel-row" key={player.identityId}>
                <span className="hall-medal gold">
                  <FaMedal aria-hidden="true" /> {player.medals.gold}
                </span>
                <span className="hall-medal silver">
                  <FaMedal aria-hidden="true" /> {player.medals.silver}
                </span>
                <span className="hall-medal bronze">
                  <FaMedal aria-hidden="true" /> {player.medals.bronze}
                </span>
              </div>
            ))}
          </div>
        </div>

        {!visiblePlayers.length && (
          <div className="hall-empty">
            По запросу «{search.trim()}» игроки не найдены
          </div>
        )}
      </div>
    </>
  );
}
