import { describe, expect, it } from "vitest";
import {
  calculateSeasonStandings,
  isSeasonPlayerDatabaseId,
  isValidSeasonTierSnapshot,
  seasonMatchLinks,
  validateSeasonResult,
  validateSeasonTeams,
  visibleSeasonRounds,
  type SeasonStandingMatch,
} from "./season";

describe("season player database identifiers", () => {
  it("accepts registered and archived player identifiers", () => {
    expect(isSeasonPlayerDatabaseId("656899242593484823")).toBe(true);
    expect(isSeasonPlayerDatabaseId("-8400000000000228")).toBe(true);
  });

  it.each([
    "",
    "0",
    "-0",
    "12.5",
    "player",
    "9223372036854775808",
    "-9223372036854775809",
  ])("rejects an invalid player identifier: %j", (playerId) => {
    expect(isSeasonPlayerDatabaseId(playerId)).toBe(false);
  });
});

const rounds = [
  { id: 1, roundNumber: 1, isVisible: true },
  { id: 2, roundNumber: 2, isVisible: false },
  { id: 3, roundNumber: 3, isVisible: true },
];

const matches: SeasonStandingMatch[] = [
  {
    id: 11,
    roundId: 1,
    status: "completed",
    result: "team_a",
    teamAScore: 2,
    teamBScore: 0,
    participants: [
      { playerId: "100", dotaId: "1000", nickname: "Alpha", avatarUrl: null, teamSide: "a" },
      { playerId: "200", dotaId: "2000", nickname: "Bravo", avatarUrl: null, teamSide: "b" },
    ],
  },
  {
    id: 12,
    roundId: 2,
    status: "completed",
    result: "team_a",
    teamAScore: 2,
    teamBScore: 0,
    participants: [
      { playerId: "200", dotaId: "2000", nickname: "Bravo", avatarUrl: null, teamSide: "a" },
      { playerId: "100", dotaId: "1000", nickname: "Alpha", avatarUrl: null, teamSide: "b" },
    ],
  },
  {
    id: 13,
    roundId: 3,
    status: "published",
    result: "draw",
    teamAScore: 1,
    teamBScore: 1,
    participants: [
      { playerId: "100", dotaId: "1000", nickname: "Alpha", avatarUrl: null, teamSide: "a" },
      { playerId: "200", dotaId: "2000", nickname: "Bravo", avatarUrl: null, teamSide: "b" },
    ],
  },
];

describe("season standings", () => {
  it("counts only visible rounds in the public table", () => {
    const standings = calculateSeasonStandings(
      visibleSeasonRounds(rounds, false),
      matches,
    );

    expect(standings[0]).toMatchObject({
      playerId: "100",
      dotaId: "1000",
      playedRounds: 2,
      wins: 1,
      draws: 1,
      losses: 0,
      mapWins: 3,
      mapLosses: 1,
      winRate: 0.75,
      points: 3,
    });
    expect(standings[1]).toMatchObject({
      playerId: "200",
      dotaId: "2000",
      playedRounds: 2,
      wins: 0,
      draws: 1,
      losses: 1,
      points: 1,
    });
    expect(standings[0].rounds).not.toHaveProperty("2");
  });

  it("can calculate an organizer preview including hidden rounds", () => {
    const standings = calculateSeasonStandings(
      visibleSeasonRounds(rounds, true),
      matches,
    );

    expect(standings.find((row) => row.playerId === "200")).toMatchObject({
      wins: 1,
      draws: 1,
      losses: 1,
      points: 3,
    });
  });

  it("sorts equal points by map win rate and then games played", () => {
    const tiedMatches: SeasonStandingMatch[] = [
      {
        id: 21,
        roundId: 1,
        status: "completed",
        result: "team_a",
        teamAScore: 2,
        teamBScore: 1,
        participants: [
          {
            playerId: "100",
            dotaId: "1000",
            nickname: "Alpha",
            avatarUrl: null,
            teamSide: "a",
          },
          {
            playerId: "200",
            dotaId: "2000",
            nickname: "Bravo",
            avatarUrl: null,
            teamSide: "b",
          },
        ],
      },
      {
        id: 22,
        roundId: 3,
        status: "completed",
        result: "team_a",
        teamAScore: 2,
        teamBScore: 0,
        participants: [
          {
            playerId: "300",
            dotaId: "3000",
            nickname: "Charlie",
            avatarUrl: null,
            teamSide: "a",
          },
          {
            playerId: "400",
            dotaId: "4000",
            nickname: "Delta",
            avatarUrl: null,
            teamSide: "b",
          },
        ],
      },
    ];

    const standings = calculateSeasonStandings(rounds, tiedMatches, [], {
      adjustments: [
        { playerId: "100", amount: -1 },
        { playerId: "300", amount: -1 },
      ],
    });

    expect(standings.slice(0, 2).map((row) => row.nickname)).toEqual([
      "Charlie",
      "Alpha",
    ]);
  });

  it("does not award points for an unresolved result", () => {
    const standings = calculateSeasonStandings(rounds.slice(0, 1), [
      { ...matches[0], result: null },
    ]);

    expect(standings[0]).toMatchObject({
      playedRounds: 0,
      points: 0,
    });
    expect(standings[0].rounds["1"].outcome).toBe("pending");
  });

  it("ranks season nine by penalty, then latest scored series, and shares unresolved places", () => {
    const fixtures = [
      ["A penalized winner", "team_b", "team_a"],
      ["B last loss", "team_a", "team_b"],
      ["C first draw", "draw", "draw"],
      ["D second draw", "draw", "draw"],
      ["E last win", "team_b", "team_a"],
      ["F fewer points", "team_b", "draw"],
      ["G last win", "team_b", "team_a"],
    ] as const;
    const completedMatches = fixtures.flatMap(([nickname, first, last], index) => {
      const participant = {
        playerId: String(index + 1), dotaId: String(index + 1), nickname,
        avatarUrl: null, teamSide: "a" as const,
      };
      return [last, first].map((result, matchIndex): SeasonStandingMatch => ({
        id: index * 2 + matchIndex + 1,
        roundId: matchIndex === 0 ? 3 : 1,
        status: "completed",
        result,
        teamAScore: result === "team_a" ? 2 : result === "draw" ? 1 : 0,
        teamBScore: result === "team_b" ? 2 : result === "draw" ? 1 : 0,
        participants: [participant],
      }));
    });
    const draftMatch: SeasonStandingMatch = {
      ...completedMatches[8], id: 21, roundId: 4, status: "draft", result: "team_b",
    };
    const hiddenMatch: SeasonStandingMatch = {
      ...completedMatches[8], id: 22, roundId: 5, result: "team_b",
    };
    const standings = calculateSeasonStandings(
      visibleSeasonRounds([
        ...rounds,
        { id: 4, roundNumber: 4, isVisible: true },
        { id: 5, roundNumber: 5, isVisible: false },
      ], false),
      [draftMatch, hiddenMatch, ...completedMatches],
      [],
      {
        usesFinalTieBreakers: true,
        adjustments: [{ playerId: "1", amount: 1 }],
        penalties: [{ playerId: "1", totalFires: 5, strikes: 1, stages: [5, 0, null, null],
          suspendedRoundNumbers: [], pointAdjustment: -1, isExcluded: false }],
        participantStates: [{ playerId: "7", section: "inactive", inactiveReason: "inactive" }],
      },
    );

    const ranked = standings.filter((row) => row.section === "active")
      .map(({ nickname, place, points }) => [nickname, place, points]);
    expect(ranked).toEqual([
      ["E last win", 1, 2],
      ["C first draw", "2–3", 2],
      ["D second draw", "2–3", 2],
      ["B last loss", 4, 2],
      ["A penalized winner", 5, 2],
      ["F fewer points", 6, 1],
    ]);
    expect(standings.find((row) => row.playerId === "7")?.place).toBeUndefined();
  });

  it("keeps historical activity points separate from manual p", () => {
    const standings = calculateSeasonStandings(
      rounds.slice(0, 1),
      [],
      [
        {
          playerId: "100",
          dotaId: "1000",
          nickname: "Alpha",
          avatarUrl: null,
        },
      ],
      {
        adjustments: [
          { playerId: "100", amount: -1 },
          { playerId: "100", amount: 2, kind: "activity" },
        ],
      },
    );

    expect(standings[0]).toMatchObject({
      adjustmentPoints: -1,
      activityPoints: 2,
      hasActivityPoints: true,
      points: 1,
    });
  });

  it("uses frozen Excel totals for historical archive standings", () => {
    const standings = calculateSeasonStandings(
      rounds.slice(0, 1),
      [],
      [
        {
          playerId: "100",
          dotaId: "1000",
          nickname: "Alpha",
          avatarUrl: null,
        },
      ],
      {
        participantStates: [
          {
            playerId: "100",
            section: "active",
            inactiveReason: null,
            rankSnapshot: 1,
            standingsSnapshot: {
              playedRounds: 14,
              wins: 6,
              draws: 6,
              losses: 2,
              adjustmentPoints: -1,
              activityPoints: 4,
              points: 21,
              winRate: 0.64,
              supportsActivityPoints: true,
              rounds: {
                "1": { points: 2, outcome: "win" },
              },
            },
          },
        ],
      },
    );

    expect(standings[0]).toMatchObject({
      playedRounds: 14,
      wins: 6,
      draws: 6,
      losses: 2,
      adjustmentPoints: -1,
      activityPoints: 4,
      points: 21,
      winRate: 0.64,
      rankSnapshot: 1,
      rounds: {
        "1": { points: 2, outcome: "win", matchIds: [] },
      },
    });
  });

  it("uses explicit penalty suspensions from historical Excel standings", () => {
    const standings = calculateSeasonStandings(
      rounds,
      [matches[1]],
      [
        {
          playerId: "100",
          dotaId: "1000",
          nickname: "Alpha",
          avatarUrl: null,
        },
      ],
      {
        participantStates: [
          {
            playerId: "100",
            section: "active",
            inactiveReason: null,
            standingsSnapshot: {
              playedRounds: 0,
              wins: 0,
              draws: 0,
              losses: 0,
              adjustmentPoints: 0,
              activityPoints: 0,
              points: 0,
              winRate: null,
              supportsActivityPoints: false,
              suspendedRoundNumbers: [2],
            },
          },
        ],
      },
    );

    const alpha = standings.find((row) => row.playerId === "100");
    expect(alpha?.suspendedRoundNumbers).toEqual([2]);
    expect(alpha?.rounds["2"]).toEqual({
      points: 0,
      outcome: "suspended",
      matchIds: [],
    });
  });
});

describe("season match safety", () => {
  it("accepts only whole tiers from 0 to 12", () => {
    expect(isValidSeasonTierSnapshot(0)).toBe(true);
    expect(isValidSeasonTierSnapshot("10")).toBe(true);
    expect(isValidSeasonTierSnapshot(12)).toBe(true);
    expect(isValidSeasonTierSnapshot(-1)).toBe(false);
    expect(isValidSeasonTierSnapshot(1.5)).toBe(false);
    expect(isValidSeasonTierSnapshot(13)).toBe(false);
  });

  it("limits each temporary team to five players", () => {
    expect(
      validateSeasonTeams(["1", "2", "3", "4", "5", "6"], []),
    ).toBe("В каждой команде может быть не более 5 игроков");
  });

  it("rejects a player selected for both temporary teams", () => {
    expect(validateSeasonTeams(["100", "200"], ["200", "300"])).toBe(
      "Один игрок не может находиться в обеих командах",
    );
  });

  it("rejects a result that contradicts the score", () => {
    expect(validateSeasonResult("team_a", 0, 2)).toBe(
      "При победе команды A её счёт должен быть больше",
    );
    expect(validateSeasonResult("draw", 1, 2)).toBe(
      "Для ничьей счёт команд должен совпадать",
    );
    expect(validateSeasonResult("team_b", 0, 2)).toBe("");
  });

  it("builds external match links without storing them", () => {
    expect(seasonMatchLinks("7890123456")).toEqual({
      dotaBuff: "https://www.dotabuff.com/matches/7890123456",
      stratz: "https://stratz.com/matches/7890123456",
    });
    expect(seasonMatchLinks("")).toBeNull();
  });
});
