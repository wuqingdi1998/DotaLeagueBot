import type { FastCupOverview } from "./season-overview-model";

type SeasonParticipant = {
  nickname: string;
  dotaId: string;
};

export type SeasonPlacement = {
  place: 1 | 2 | 3;
  team: string;
  final?: "Верхний финал" | "Нижний финал";
  players?: readonly SeasonParticipant[];
  coach?: SeasonParticipant;
};

function participant(nickname: string, dotaId: string): SeasonParticipant {
  return { nickname, dotaId };
}

const confuse = participant("confuse~", "1216602098");
const lavchik = participant("lavchik", "331626541");
const wuqing = participant("Wuqing", "170929900");
const gavr = participant("Gavr", "222237842");
const dravzen = participant("dravzen", "1089679341");
const logu = participant("10gu", "897074346");
const escapist = participant("escap1st", "1162734512");
const darkspice = participant("Drksp1ce", "221270591");
const ls = participant("ls~", "161829464");

// Rosters and places are a snapshot of the public tournament results.
// League team names are from the final announcements.
export const leagueFinalPlacements: readonly SeasonPlacement[] = [
  {
    place: 1,
    final: "Верхний финал",
    team: "Чистый спорт",
    players: [confuse, lavchik, wuqing, participant("Gary", "137755885"), participant("chep", "90420279")],
  },
  {
    place: 2,
    final: "Верхний финал",
    team: "Команда Гаврюшков",
    players: [participant("Fayde", "1072025211"), participant("Shima~", "329595942"), participant("Sanraizu", "149981874"), gavr, participant("Lydskoe", "1021711695")],
  },
  {
    place: 1,
    final: "Нижний финал",
    team: "Sven'ые яйца",
    players: [dravzen, logu, escapist, participant("Sinister=)", "35638622"), participant("1lynya<3", "1045639364")],
  },
  {
    place: 2,
    final: "Нижний финал",
    team: "MYCOP",
    players: [darkspice, ls, participant("frokeng", "301109815"), participant("G*59", "357237570"), participant("aura", "256548737")],
  },
];

export const leagueFinalPrize = "6 000 ₽";

export const leagueCupPlacements: readonly SeasonPlacement[] = [
  {
    place: 1,
    team: "Влитые",
    players: [dravzen, ls, gavr, participant("N4ZE", "313574076"), participant("MirrorShard", "1021711695")],
    coach: participant("DiroJu", "922814738"),
  },
  {
    place: 2,
    team: "Greencats",
    players: [darkspice, lavchik, participant("Mapes", "145791273"), participant("sobriety", "388508797"), participant("TeMan", "1076116485")],
    coach: participant("greencat", "811141014"),
  },
  {
    place: 3,
    team: "Пять диагнозов",
    players: [confuse, escapist, wuqing, participant("cy119", "897648390"), participant("dAViHci", "1445006131")],
    coach: logu,
  },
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
