"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { announcePlayerActionNotificationsChanged } from "@/lib/player-action-notification-events";
import type { TournamentTab } from "../model/types";
import type { SeasonData } from "../model/season-types";
import {
  readTournamentRoundSelection,
  tournamentRoundHref,
  tournamentTabHref,
} from "../model/tournament-route";
import {
  fetchSeasonRequest,
  readSeasonMutationResponse,
} from "../services/season-request";
import { checkStratzWithRetries } from "../services/ranked-win-retry";

export function useSeasonController({
  enabled,
  setMessage,
  slug,
}: {
  enabled: boolean;
  setMessage: (message: string) => void;
  slug: string;
}) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const requestedRound = readTournamentRoundSelection(searchParams.get("round"));
  const isFinalsRequested = requestedRound === "finals";
  const roundNumber = typeof requestedRound === "number" ? requestedRound : null;
  const [data, setData] = useState<SeasonData | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [registrationRoundId, setRegistrationRoundId] = useState<number | null>(
    null,
  );
  const [checkInRoundId, setCheckInRoundId] = useState<number | null>(null);
  const [checkingRankedWins, setCheckingRankedWins] = useState(false);
  const [rankedWinsStatus, setRankedWinsStatus] = useState("");
  const activeRoundNumber =
    isFinalsRequested
      ? data?.rounds.find((round) => round.round_kind === "finals")?.round_number ?? null
      : roundNumber;

  const load = useCallback(async () => {
    if (!enabled) {
      setData(null);
      setError("");
      return;
    }
    setLoading(true);
    try {
      const roundQuery =
        roundNumber !== null ? `&round=${roundNumber}` : "";
      const response = await fetchSeasonRequest(
        `/api/season?slug=${encodeURIComponent(slug)}${roundQuery}`,
        {
          cache: "no-store",
        },
      );
      const result = (await response.json()) as SeasonData & { error?: string };
      if (!response.ok) {
        setData(null);
        setError(result.error ?? "Не удалось загрузить сезон");
        return;
      }
      setData(result);
      setError("");
    } catch {
      setError("Не удалось связаться с сервером");
    } finally {
      setLoading(false);
    }
  }, [enabled, roundNumber, slug]);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  useEffect(() => {
    if (!enabled) return;

    const refreshVisibleSeason = () => {
      if (document.visibilityState === "visible") void load();
    };
    const interval = window.setInterval(refreshVisibleSeason, 60_000);
    window.addEventListener("focus", refreshVisibleSeason);
    document.addEventListener("visibilitychange", refreshVisibleSeason);

    return () => {
      window.clearInterval(interval);
      window.removeEventListener("focus", refreshVisibleSeason);
      document.removeEventListener("visibilitychange", refreshVisibleSeason);
    };
  }, [enabled, load]);

  function openRound(roundNumber: number, matchId?: number) {
    router.push(tournamentRoundHref(slug, roundNumber), { scroll: false });
    window.requestAnimationFrame(() => {
      const targetId = matchId ? `season-match-${matchId}` : "tournament";
      document.getElementById(targetId)?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    });
  }

  function openTab(
    tab: Extract<
      TournamentTab,
      "overview" | "standings" | "admin"
    >,
  ) {
    router.push(tournamentTabHref(slug, tab), { scroll: false });
  }

  async function mutate(
    method: "POST" | "PATCH" | "DELETE",
    body: Record<string, unknown>,
    successMessage = "Изменения сезонного турнира сохранены",
  ) {
    try {
      const response = await fetchSeasonRequest("/api/admin/season", {
        method,
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      });
      const result = await readSeasonMutationResponse(response);
      if (!response.ok) {
        setMessage(result.error ?? "Не удалось сохранить изменения");
        return { ...result, ok: false };
      }
      if (!result.requiresConfirmation) {
        setMessage(successMessage);
        await load();
      }
      return { ...result, ok: true };
    } catch {
      const errorMessage =
        "Сервер недоступен или долго отвечает. Обновите страницу перед повторной попыткой";
      setMessage(errorMessage);
      return { error: errorMessage, ok: false };
    }
  }

  async function updateRoundRegistration(
    roundId: number,
    isRegistered: boolean,
  ) {
    if (registrationRoundId !== null) return;
    setRegistrationRoundId(roundId);
    try {
      const response = await fetchSeasonRequest("/api/season/registration", {
        method: isRegistered ? "DELETE" : "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ roundId }),
      });
      const result = await readSeasonMutationResponse(response);
      if (!response.ok) {
        setMessage(result.error ?? "Не удалось изменить регистрацию на тур");
        return;
      }
      setMessage(
        isRegistered
          ? "Регистрация на тур отменена"
          : result.isCheckedIn
            ? "Вы зарегистрированы на тур и автоматически прошли чек-ин"
            : "Вы зарегистрированы на тур",
      );
      await load();
    } catch {
      setMessage("Сервер недоступен. Попробуйте ещё раз");
    } finally {
      setRegistrationRoundId(null);
    }
  }

  async function checkIn(roundId: number) {
    if (checkInRoundId !== null) return;
    setCheckInRoundId(roundId);
    try {
      const response = await fetchSeasonRequest("/api/season/check-in", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ roundId }),
      });
      const result = await readSeasonMutationResponse(response);
      if (!response.ok) {
        setMessage(result.error ?? "Не удалось пройти чек-ин тура");
        return;
      }
      setMessage("Чек-ин тура пройден");
      await load();
      announcePlayerActionNotificationsChanged();
    } catch {
      setMessage("Сервер недоступен. Попробуйте ещё раз");
    } finally {
      setCheckInRoundId(null);
    }
  }

  async function checkMyRankedWins(roundId: number) {
    if (checkingRankedWins) return;
    setCheckingRankedWins(true);
    setRankedWinsStatus("");
    try {
      const rankedWins = await checkStratzWithRetries({
        onProgress: ({ message }) => setRankedWinsStatus(message),
        check: async () => {
          const response = await fetchSeasonRequest("/api/season/ranked-wins", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ roundId, forceRefresh: true }),
          });
          const result = await readSeasonMutationResponse(response);
          if (!response.ok || !result.rankedWins) {
            throw new Error(
              result.error ?? "Не удалось проверить рейтинговые победы",
            );
          }
          return result.rankedWins;
        },
      });
      setMessage(
        `Проверка завершена. Максимум: основная – ${rankedWins.primaryWins}, дополнительная – ${rankedWins.secondaryWins}`,
      );
      await load();
    } catch (error) {
      setMessage(error instanceof Error
        ? error.message
        : "Сервер недоступен. Попробуйте проверить победы ещё раз");
    } finally {
      setCheckingRankedWins(false);
      setRankedWinsStatus("");
    }
  }

  return {
    activeRoundNumber,
    isFinalsRequested,
    checkIn,
    checkInRoundId,
    checkMyRankedWins,
    checkingRankedWins,
    data,
    error,
    load,
    loading,
    mutate,
    openRound,
    openTab,
    rankedWinsStatus,
    registrationRoundId,
    updateRoundRegistration,
  };
}
