import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";
import { SeasonRoundPanel } from "./SeasonRoundsPanel";

vi.mock("next/dynamic", () => ({ default: () => () => null }));
vi.mock("../hooks/TournamentContext", () => ({
  useTournament: () => ({
    activeTab: "round",
    data: { tournament: { tournament_type: "seasonal", status: "active" } },
    season: {
      activeRoundNumber: 15,
      data: {
        isOrganizer: false,
        finalists: [],
        standings: [],
        rounds: [{
          name: "Финалы",
          round_number: 15,
          round_kind: "finals",
          scheduled_at: "0001-01-01T18:00:00Z",
          played_match_count: 0,
          lobbies: [
            { id: 1, name: "Верхнее лобби", sort_order: 1, scheduled_at: "2026-12-19T18:00:00Z" },
            { id: 2, name: "Нижнее лобби", sort_order: 2, scheduled_at: "2026-12-18T18:00:00Z" },
          ].map((lobby) => ({
            ...lobby,
            matches: [{
              id: lobby.id, status: "published", participants: [], substitutions: [], games: [],
            }],
          })),
        }],
      },
    },
  }),
}));

it("shows the published finals lobbies before the finalists", () => {
  const html = renderToStaticMarkup(<SeasonRoundPanel />);
  const headings = [...html.matchAll(/<h[34]>([^<]+)<\/h[34]>/g)].map((match) => match[1]);
  expect(headings).toEqual([
    "Финалы", "Верхнее лобби", "Нижнее лобби", "Подтверждённые участники финалов",
  ]);
});
