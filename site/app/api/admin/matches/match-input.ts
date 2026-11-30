export type MatchBody = {
  id?: number;
  cupMapMatchIds?: unknown;
  tournamentId?: number;
  groupId?: number | null;
  scheduledAt?: string | null;
  stage?: string;
  stageDetail?: string | null;
  teamAId?: number | null;
  teamBId?: number | null;
  teamAPlaceholder?: string | null;
  teamBPlaceholder?: string | null;
  teamAScore?: number | null;
  teamBScore?: number | null;
  bestOf?: number;
  status?: string;
  sortOrder?: number;
  resultType?: "normal" | "technical" | "forfeit" | "cancelled";
  teamAResultLabel?: string | null;
  teamBResultLabel?: string | null;
  decisionNote?: string | null;
  bracketRound?: number | null;
  bracketSide?: "group" | "upper" | "lower" | "grand_final" | null;
  bracketSlot?: number | null;
  winnerToMatchId?: number | null;
  winnerToSlot?: "a" | "b" | null;
  loserToMatchId?: number | null;
  loserToSlot?: "a" | "b" | null;
  eliminatedTeamId?: number | null;
};

export function validMatch(body: MatchBody): string {
  if (!body.tournamentId || body.scheduledAt === undefined || !body.stage?.trim()) {
    return "Заполните турнир и этап матча";
  }
  if (!body.teamAId && !body.teamAPlaceholder?.trim()) {
    return "Укажите первую команду или подпись-заполнитель";
  }
  if (!body.teamBId && !body.teamBPlaceholder?.trim()) {
    return "Укажите вторую команду или подпись-заполнитель";
  }
  if (![1, 2, 3, 5].includes(Number(body.bestOf))) {
    return "Формат серии должен быть BO1, BO2, BO3 или BO5";
  }
  if (body.scheduledAt !== null && Number.isNaN(Date.parse(body.scheduledAt))) {
    return "Укажите корректные дату и время матча";
  }
  if (body.stage.trim().length > 100 || (body.stageDetail?.trim().length ?? 0) > 100) {
    return "Название этапа не может быть длиннее 100 символов";
  }
  if (
    (body.teamAPlaceholder?.trim().length ?? 0) > 100 ||
    (body.teamBPlaceholder?.trim().length ?? 0) > 100
  ) {
    return "Название команды или заполнителя не может быть длиннее 100 символов";
  }
  for (const id of [
    body.tournamentId,
    body.groupId,
    body.teamAId,
    body.teamBId,
  ]) {
    if (id !== null && id !== undefined && !Number.isInteger(id)) {
      return "Некорректно выбран турнир или команда";
    }
  }
  if (body.teamAId && body.teamAId === body.teamBId) {
    return "Команда не может играть сама с собой";
  }
  return "";
}
