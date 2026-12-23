import type { FastCupOverview } from "./season-overview-model";

export type SeasonPlacement = {
  place: 1 | 2 | 3;
  team: string;
  players?: readonly string[];
  coach?: string;
};

// Final results from the public tournament records. League team names are from the final announcements.
export const leagueFinalWinners = [
  {
    label: "1-е место · Верхний финал",
    team: "Чистый спорт",
    players: ["confuse~", "lavchik", "Wuqing", "Gary", "chep"],
  },
  {
    label: "1-е место · Нижний финал",
    team: "Sven'ые яйца",
    players: ["dravzen", "10gu", "escap1st", "Sinister=)", "1lynya<3"],
  },
] as const;

export const leagueFinalPrize = "6 000 ₽";

export const leagueCupPlacements: readonly SeasonPlacement[] = [
  { place: 1, team: "Влитые", players: ["dravzen", "ls~", "Gavr", "N4ZE", "MirrorShard"], coach: "DiroJu" },
  { place: 2, team: "Greencats", players: ["Drksp1ce", "lavchik", "Mapes", "sobriety", "TeMan"], coach: "greencat" },
  { place: 3, team: "Пять диагнозов", players: ["confuse~", "escap1st", "Wuqing", "cy119", "dAViHci"], coach: "10gu" },
];

export const fastCupPlacements: Record<FastCupOverview["accent"], readonly SeasonPlacement[]> = {
  cd: [
    { place: 1, team: "Спирит Академия" },
    { place: 2, team: "SashiMi" },
    { place: 3, team: "PorOneTwoZ" },
  ],
  sd: [
    { place: 1, team: "Демьянские Сухарики" },
    { place: 2, team: "Стас" },
    { place: 3, team: "PorOneTwoZ" },
  ],
  cm: [
    { place: 1, team: "Демьянские сухарики" },
    { place: 2, team: "Team Amplify" },
    { place: 3, team: "Ivan Zolo Prime" },
  ],
};
