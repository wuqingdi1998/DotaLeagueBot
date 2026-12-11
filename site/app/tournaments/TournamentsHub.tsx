"use client";

import { fetchSiteRequest } from "@/lib/site-request";
import { LeagueBackdrop } from "./[slug]/components/LeagueBackdrop";
import { tournamentDirectoryBackdropId } from "./[slug]/model/league-backdrops";
import "@/app/styles/league-backdrop-preview.css";

import { useCallback, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import dynamic from "next/dynamic";
import {
  FiArrowUpRight,
  FiCalendar,
  FiCrosshair,
  FiPlus,
} from "react-icons/fi";
import {
  SiteHeader,
  type SessionUser,
} from "@/app/components/SiteHeader";
import type { TournamentStatus } from "@/lib/tournaments";
import { OrganizerAccess } from "./OrganizerAccess";
import { OrganizerArchiveLink } from "./OrganizerArchiveLink";
import { TournamentCard } from "./hub/TournamentCard";
import {
  filterTournamentSummaries,
  loadSavedTheme,
  type TournamentDirectoryFilter,
  type TournamentListResponse,
} from "./hub/tournament-hub-model";
import { useTournamentArchivePreference } from "./hooks/useTournamentArchivePreference";

const TournamentForm = dynamic(
  () => import("./hub/TournamentForm").then((module) => module.TournamentForm),
  { ssr: false },
);

function useTournamentList(initialUser: SessionUser | null = null) {
  const [data, setData] = useState<TournamentListResponse>({
    tournaments: [],
    user: initialUser,
    preferences: { shouldHideArchivedTournaments: false },
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const reload = useCallback(async () => {
    try {
      const response = await fetchSiteRequest("/api/tournaments", { cache: "no-store" });
      const result = (await response.json()) as TournamentListResponse & {
        error?: string;
      };
      if (!response.ok) {
        throw new Error(result.error ?? "Не удалось загрузить турниры");
      }
      setData(result);
      setError("");
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : "Не удалось загрузить турниры",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => void reload(), 0);
    return () => window.clearTimeout(timer);
  }, [reload]);

  return { data, loading, error, reload };
}

export function PlatformShell({
  children,
  user,
  hasFooter = true,
  profileMenuExtras,
  hasLeagueBackdrop = false,
  isCommunityHome = false,
}: {
  children: React.ReactNode;
  user: SessionUser | null;
  hasFooter?: boolean;
  profileMenuExtras?: React.ReactNode;
  hasLeagueBackdrop?: boolean;
  isCommunityHome?: boolean;
}) {
  const [theme, setTheme] = useState<"light" | "dark">("dark");
  useEffect(() => {
    const timer = window.setTimeout(() => setTheme(loadSavedTheme()), 0);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <main
      className={`site-shell platform-shell${hasFooter ? " has-platform-footer" : ""}${isCommunityHome ? " community-shell" : ""}${hasLeagueBackdrop ? " league-backdrop-preview-shell" : ""}`}
      data-theme={theme}
    >
      {hasLeagueBackdrop && <LeagueBackdrop variantId={tournamentDirectoryBackdropId} />}
      <SiteHeader
        theme={theme}
        setTheme={setTheme}
        user={user}
        profileMenuExtras={profileMenuExtras}
      />
      {children}
      {hasFooter && (
        <footer className="site-footer platform-footer">
          {!isCommunityHome && (
            <>
              <Link className="brand" href="/">
                <Image
                  src="/linkens-sphere-logo.png"
                  alt=""
                  width={48}
                  height={48}
                  unoptimized
                />
                <span>
                  <strong>Linken&apos;s Sphere</strong>
                  <small>Esports community</small>
                </span>
              </Link>
              <p>Турниры, лиги и события нашего Dota-сообщества</p>
            </>
          )}
          <div className="platform-footer-links">
            <Link className="fearless-footer-link" href="/fearless-draft">
              <FiCrosshair /> Fearless Draft
            </Link>
            <a
              className="discord-link"
              href="https://discord.gg/lsesports"
              target="_blank"
              rel="noreferrer"
            >
              Discord <FiArrowUpRight />
            </a>
            <OrganizerArchiveLink isOrganizer={user?.isAdmin ?? false} />
          </div>
          <OrganizerAccess user={user} />
        </footer>
      )}
    </main>
  );
}

export function TournamentsDirectory({
  initialUser = null,
}: { initialUser?: SessionUser | null } = {}) {
  const { data, loading, error, reload } = useTournamentList(initialUser);
  const [createOpen, setCreateOpen] = useState(false);
  const [filter, setFilter] = useState<TournamentDirectoryFilter>("all");
  const [toast, setToast] = useState("");
  const {
    shouldHideArchivedTournaments,
    isSavingPreference,
    isPreferenceReady,
    changeShouldHideArchivedTournaments,
  } = useTournamentArchivePreference({
    playerId: data.user?.discordId ?? null,
    savedShouldHideArchivedTournaments:
      data.preferences.shouldHideArchivedTournaments,
    isLoading: loading,
  });

  const visibleTournaments = useMemo(
    () =>
      filterTournamentSummaries(
        data.tournaments,
        filter,
        shouldHideArchivedTournaments,
      ),
    [data.tournaments, filter, shouldHideArchivedTournaments],
  );

  async function changeStatus(id: number, status: TournamentStatus) {
    const response = await fetchSiteRequest("/api/tournaments", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    const result = (await response.json()) as { error?: string };
    setToast(
      response.ok
        ? status === "archived"
          ? "Турнир перенесён в архив"
          : "Турнир возвращён из архива"
        : result.error ?? "Не удалось изменить статус",
    );
    if (response.ok) await reload();
  }

  async function changeArchivePreference(nextValue: boolean) {
    try {
      await changeShouldHideArchivedTournaments(nextValue);
    } catch (reason) {
      setToast(
        reason instanceof Error
          ? reason.message
          : "Не удалось сохранить настройку турниров",
      );
    }
  }

  return (
    <PlatformShell user={data.user} hasLeagueBackdrop>
      <section className="directory-hero">
        <div>
          <h1>Турниры</h1>
          <p>
            Будущие регистрации, идущие соревнования и полная история
            завершённых событий.
          </p>
        </div>
        {data.user?.isAdmin && (
          <button className="primary-button" onClick={() => setCreateOpen(true)}>
            <FiPlus /> Добавить турнир
          </button>
        )}
      </section>

      <section className="directory-content">
        <div className="directory-toolbar">
          <div className="directory-filter-controls">
            <div className="directory-filters" role="tablist">
              {(
                [
                  ["all", "Все"],
                  ["seasonal", "Сезонные"],
                ] as const
              ).map(([value, label]) => (
                <button
                  key={value}
                  className={filter === value ? "active" : ""}
                  onClick={() => setFilter(value)}
                  role="tab"
                  aria-selected={filter === value}
                >
                  {label}
                </button>
              ))}
            </div>
            <label className="archive-filter-checkbox">
              <input
                type="checkbox"
                checked={shouldHideArchivedTournaments}
                disabled={!isPreferenceReady || isSavingPreference}
                onChange={(event) =>
                  void changeArchivePreference(event.target.checked)
                }
              />
              <span>Скрыть архивные турниры</span>
            </label>
          </div>
          <span>{visibleTournaments.length} событий</span>
        </div>

        {loading ? (
          <div className="directory-empty">Загружаем турниры…</div>
        ) : error ? (
          <div className="directory-empty">{error}</div>
        ) : visibleTournaments.length ? (
          <div className="tournament-directory-grid">
            {visibleTournaments.map((tournament) => (
              <TournamentCard
                key={tournament.id}
                tournament={tournament}
                isAdmin={Boolean(data.user?.isAdmin)}
                onStatusChange={changeStatus}
              />
            ))}
          </div>
        ) : (
          <div className="directory-empty">
            <FiCalendar />
            <h2>
              {filter === "seasonal"
                ? "Сезонных турниров пока нет"
                : "В этом разделе пока нет турниров"}
            </h2>
            <p>
              {data.user?.isAdmin
                ? "Добавьте событие через панель организатора."
                : "Следите за анонсами в нашем Discord."}
            </p>
          </div>
        )}
      </section>

      {createOpen && data.user?.isAdmin && (
        <TournamentForm
          onClose={() => setCreateOpen(false)}
          onCreated={(slug) =>
            window.location.assign(`/tournaments/${slug}?manage=1`)
          }
        />
      )}
      {toast && (
        <div className="toast" role="status">
          <span>✓</span>
          {toast}
        </div>
      )}
    </PlatformShell>
  );
}
