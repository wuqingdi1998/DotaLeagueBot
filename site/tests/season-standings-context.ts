import type { SeasonStanding } from "@/lib/season";
import { seasonNineSlug } from "@/lib/season-standings-order";

const scenario = new URLSearchParams(window.location.search);
const isHistorical = scenario.has("historical");
const isOrganizer = !scenario.has("participant");
const rows: SeasonStanding[] = Array.from({ length: 13 }, (_, index) => ({
  playerId: String(index + 1), dotaId: String(index + 1),
  nickname: index === 0 ? "ОченьДлинныйНикнеймУчастника" : `Player ${index + 1}`,
  avatarUrl: null, playedRounds: 9, wins: 5, draws: 3, losses: 1,
  mapWins: 13, mapLosses: 5, winRate: .7222, adjustmentPoints: 0, hasAdjustments: false,
  activityPoints: isHistorical ? 2 : 0, hasActivityPoints: isHistorical, points: 13,
  rounds: Object.fromEntries(Array.from({ length: 15 }, (_, round) => [String(round + 1), {
    outcome: round % 3 === 0 ? "win" : round % 3 === 1 ? "draw" : "loss",
    points: round % 3 === 0 ? 2 : round % 3 === 1 ? 1 : 0, matchIds: [round + 1],
  }])), section: index === 12 ? "inactive" : "active", inactiveReason: null,
  penaltyFires: 0, penaltyStrikes: 0, penaltyStages: [null, null, null, null],
  suspendedRoundNumbers: [], rankSnapshot: null,
  place: !isHistorical && (index === 2 || index === 3) ? "3–4" : undefined,
}));

export function useTournament() {
  return {
    activeTab: "standings",
    adminMode: isOrganizer,
    data: { tournament: { slug: isHistorical ? "league-season-8" : seasonNineSlug, tournament_type: "seasonal", season_activity_points_note: "Базовые очки за активность этого сезона." } },
    season: {
      activeRoundNumber: null,
      data: {
        isOrganizer, standings: rows, previewStandings: rows,
        finalists: [{ player_id: "1" }, { player_id: "13" }],
        rounds: Array.from({ length: 15 }, (_, i) => ({ id: i + 1, round_number: i + 1, round_kind: "regular", is_visible: i < 14 })),
        coolingProgress: [], penaltyEvents: [],
      },
      error: "",
      openRound: (round: number) => { document.documentElement.dataset.openedRound = String(round); },
    },
  };
}
