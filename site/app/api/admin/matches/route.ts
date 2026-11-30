import { requireAdmin, responseFromAuthError } from "@/lib/auth";
import { query, transaction } from "@/lib/db";
import { validateFinishedMatchScore } from "@/lib/match-validation";
import { normalizeMatchScheduledAt } from "@/lib/match-scheduled-at";

import { parseCupMapMatchIds } from "@/lib/cup-map-match-ids";
import { validMatch, type MatchBody } from "./match-input";

async function referencesBelongToTournament(body: MatchBody) {
  const rows = await query<{ valid: boolean }>(
    `SELECT
       EXISTS (SELECT 1 FROM tournaments WHERE id = $1)
       AND (
         $2::bigint IS NULL OR EXISTS (
           SELECT 1 FROM tournament_groups
           WHERE id = $2 AND tournament_id = $1
         )
       )
       AND (
         $3::bigint IS NULL OR EXISTS (
           SELECT 1 FROM tournament_team_applications
           WHERE id = $3 AND tournament_id = $1
         )
       )
       AND (
         $4::bigint IS NULL OR EXISTS (
           SELECT 1 FROM tournament_team_applications
           WHERE id = $4 AND tournament_id = $1
         )
       ) AS valid`,
    [
      body.tournamentId,
      body.groupId ?? null,
      body.teamAId ?? null,
      body.teamBId ?? null,
    ],
  );
  return rows[0]?.valid === true;
}

export async function POST(request: Request) {
  try {
    const admin = await requireAdmin();
    const body = (await request.json()) as MatchBody;
    body.scheduledAt ??= null;
    if (!normalizeMatchScheduledAt(body)) {
      return Response.json(
        { error: "Укажите корректные дату и время матча" },
        { status: 400 },
      );
    }
    const validationError = validMatch(body);
    if (validationError) {
      return Response.json({ error: validationError }, { status: 400 });
    }
    if (!(await referencesBelongToTournament(body))) {
      return Response.json(
        { error: "Группа и команды должны относиться к выбранному турниру" },
        { status: 400 },
      );
    }
    const created = await transaction(async (client) => {
      await client.query(
        "SELECT pg_advisory_xact_lock(71003, $1::int)",
        [body.tournamentId],
      );
      const existing = await client.query<{ id: number }>(
        `SELECT id::int
         FROM tournament_matches
         WHERE tournament_id = $1
           AND group_id IS NOT DISTINCT FROM $2::bigint
           AND scheduled_at IS NOT DISTINCT FROM $3::timestamptz
           AND stage = $4
           AND team_a_application_id IS NOT DISTINCT FROM $5::bigint
           AND team_b_application_id IS NOT DISTINCT FROM $6::bigint
           AND team_a_placeholder IS NOT DISTINCT FROM $7
           AND team_b_placeholder IS NOT DISTINCT FROM $8
           AND best_of = $9
           AND sort_order = $10
           AND bracket_round IS NOT DISTINCT FROM $11::int
           AND bracket_side IS NOT DISTINCT FROM $12
           AND bracket_slot IS NOT DISTINCT FROM $13::int
           AND stage_detail IS NOT DISTINCT FROM $14
         LIMIT 1`,
        [
          body.tournamentId,
          body.groupId ?? null,
          body.scheduledAt,
          body.stage?.trim(),
          body.teamAId ?? null,
          body.teamBId ?? null,
          body.teamAPlaceholder?.trim() || null,
          body.teamBPlaceholder?.trim() || null,
          body.bestOf,
          body.sortOrder ?? 0,
          body.bracketRound ?? null,
          body.bracketSide ?? null,
          body.bracketSlot ?? null,
          body.stageDetail?.trim() ?? null,
        ],
      );
      if (existing.rowCount) {
        return { id: existing.rows[0].id, isExisting: true };
      }
      const result = await client.query<{ id: number }>(
        `INSERT INTO tournament_matches (
          tournament_id, group_id, scheduled_at, stage,
          team_a_application_id, team_b_application_id,
          team_a_placeholder, team_b_placeholder, best_of, sort_order,
          result_type, bracket_round, bracket_side, bracket_slot, stage_detail
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)
        RETURNING id::int`,
        [
          body.tournamentId,
          body.groupId ?? null,
          body.scheduledAt,
          body.stage?.trim(),
          body.teamAId ?? null,
          body.teamBId ?? null,
          body.teamAPlaceholder?.trim() || null,
          body.teamBPlaceholder?.trim() || null,
          body.bestOf,
          body.sortOrder ?? 0,
          body.resultType ?? "normal",
          body.bracketRound ?? null,
          body.bracketSide ?? null,
          body.bracketSlot ?? null,
          body.stageDetail?.trim() ?? null,
        ],
      );
      const id = result.rows[0].id;
      await client.query(
        `INSERT INTO tournament_audit_log
          (tournament_id, actor_discord_id, action, entity_type, entity_id)
         VALUES ($1, $2, 'create', 'match', $3)`,
        [body.tournamentId, admin.actorDiscordId, String(id)],
      );
      return { id, isExisting: false };
    });
    return Response.json(
      { ok: true, id: created.id },
      { status: created.isExisting ? 200 : 201 },
    );
  } catch (error) {
    return responseFromAuthError(error);
  }
}

export async function PATCH(request: Request) {
  try {
    const admin = await requireAdmin();
    const body = (await request.json()) as MatchBody;
    if (!normalizeMatchScheduledAt(body)) {
      return Response.json(
        { error: "Укажите корректные дату и время матча" },
        { status: 400 },
      );
    }
    if (!body.id || !body.status) {
      return Response.json(
        { error: "Не указан матч или статус" },
        { status: 400 },
      );
    }
    const fullMatchUpdate = Boolean(
      body.tournamentId && body.scheduledAt !== undefined && body.stage?.trim() && body.bestOf,
    );
    if (fullMatchUpdate) {
      const validationError = validMatch(body);
      if (validationError) {
        return Response.json({ error: validationError }, { status: 400 });
      }
    }
    const allowedStatuses = [
      "scheduled",
      "ready",
      "live",
      "finished",
      "cancelled",
    ];
    if (!allowedStatuses.includes(body.status)) {
      return Response.json({ error: "Некорректный статус" }, { status: 400 });
    }
    const allowedResultTypes = ["normal", "technical", "forfeit", "cancelled"];
    if (!allowedResultTypes.includes(body.resultType ?? "normal")) {
      return Response.json({ error: "Некорректный тип результата" }, { status: 400 });
    }
    const currentMatchRows = await query<{
      tournament_id: number;
      best_of: number;
      tournament_type: string;
    }>(
      `SELECT match.tournament_id::int, match.best_of::int, tournament.tournament_type
       FROM tournament_matches match
       JOIN tournaments tournament ON tournament.id = match.tournament_id
       WHERE match.id = $1`,
      [body.id],
    );
    if (!currentMatchRows.length) {
      return Response.json({ error: "Матч не найден" }, { status: 404 });
    }
    if (
      fullMatchUpdate &&
      (body.tournamentId !== currentMatchRows[0].tournament_id ||
        !(await referencesBelongToTournament(body)))
    ) {
      return Response.json(
        { error: "Группа и команды должны относиться к выбранному турниру" },
        { status: 400 },
      );
    }
    for (const [targetId, targetSlot] of [
      [body.winnerToMatchId, body.winnerToSlot],
      [body.loserToMatchId, body.loserToSlot],
    ] as const) {
      if ((targetId && !targetSlot) || (!targetId && targetSlot)) {
        return Response.json(
          { error: "Для связи сетки укажите и следующий матч, и сторону A/B" },
          { status: 400 },
        );
      }
      if (targetId === body.id) {
        return Response.json(
          { error: "Матч нельзя связать с самим собой" },
          { status: 400 },
        );
      }
    }
    const linkedMatchIds = [
      body.winnerToMatchId,
      body.loserToMatchId,
    ].filter((value): value is number => Boolean(value));
    if (linkedMatchIds.length) {
      const linkedMatches = await query<{
        id: number;
        tournament_id: number;
      }>(
        `SELECT id::int, tournament_id::int
         FROM tournament_matches
         WHERE id = ANY($1::bigint[])
            OR id = $2`,
        [linkedMatchIds, body.id],
      );
      const source = linkedMatches.find((match) => match.id === body.id);
      const validTargets = new Set(
        linkedMatches
          .filter(
            (match) =>
              match.id !== body.id &&
              match.tournament_id === source?.tournament_id,
          )
          .map((match) => match.id),
      );
      if (
        !source ||
        linkedMatchIds.some((targetId) => !validTargets.has(targetId))
      ) {
        return Response.json(
          { error: "Связанные матчи должны находиться в этом же турнире" },
          { status: 400 },
        );
      }
    }
    const currentMatch = currentMatchRows[0];
    const bestOf = fullMatchUpdate ? Number(body.bestOf) : currentMatch.best_of;
    const cupMapMatchIds = parseCupMapMatchIds(body.cupMapMatchIds, bestOf);
    if (cupMapMatchIds.error) {
      return Response.json({ error: cupMapMatchIds.error }, { status: 400 });
    }
    if (cupMapMatchIds.ids && currentMatch.tournament_type !== "seasonal_cup") {
      return Response.json(
        { error: "Ручной ввод ссылок на карты доступен для Сезонного кубка" },
        { status: 400 },
      );
    }
    const scoreError =
      body.status === "finished" &&
      (body.resultType ?? "normal") === "normal"
        ? validateFinishedMatchScore(
            body.teamAScore,
            body.teamBScore,
            bestOf,
          )
        : "";
    if (scoreError) {
      return Response.json(
        { error: scoreError },
        { status: 400 },
      );
    }
    if (
      body.status === "finished" &&
      (body.resultType ?? "normal") !== "normal" &&
      (!body.teamAResultLabel?.trim() || !body.teamBResultLabel?.trim())
    ) {
      return Response.json(
        { error: "Для технического результата укажите обозначения обеих команд" },
        { status: 400 },
      );
    }
    if (
      body.eliminatedTeamId !== null &&
      body.eliminatedTeamId !== undefined
    ) {
      if (!Number.isInteger(body.eliminatedTeamId)) {
        return Response.json(
          { error: "Некорректно выбрана выбывшая команда" },
          { status: 400 },
        );
      }
      const sourceMatch = await query<{
        team_a_application_id: number | null;
        team_b_application_id: number | null;
        bracket_side: string | null;
      }>(
        `SELECT team_a_application_id::int, team_b_application_id::int,
           bracket_side
         FROM tournament_matches
         WHERE id = $1`,
        [body.id],
      );
      if (
        !sourceMatch.length ||
        !(fullMatchUpdate
          ? body.bracketSide
          : sourceMatch[0].bracket_side) ||
        (fullMatchUpdate
          ? body.bracketSide
          : sourceMatch[0].bracket_side) === "group" ||
        ![
          fullMatchUpdate
            ? body.teamAId
            : sourceMatch[0].team_a_application_id,
          fullMatchUpdate
            ? body.teamBId
            : sourceMatch[0].team_b_application_id,
        ].includes(body.eliminatedTeamId)
      ) {
        return Response.json(
          { error: "Выбывшая команда должна участвовать в этом матче" },
          { status: 400 },
        );
      }
    }
    const updated = await query<{ tournament_id: number }>(
      `UPDATE tournament_matches
       SET team_a_score = $1, team_b_score = $2, status = $3,
         result_type = $4, team_a_result_label = $5,
         team_b_result_label = $6, decision_note = $7,
         bracket_round = $8, bracket_side = $9, bracket_slot = $10,
         winner_to_match_id = $11, winner_to_slot = $12,
         loser_to_match_id = $13, loser_to_slot = $14,
         group_id = CASE WHEN $15 THEN $16 ELSE group_id END,
         scheduled_at = CASE WHEN $15 THEN $17 ELSE scheduled_at END,
         stage = CASE WHEN $15 THEN $18 ELSE stage END,
         stage_detail = CASE WHEN $15 THEN $27 ELSE stage_detail END,
         team_a_application_id = CASE WHEN $15 THEN $19 ELSE team_a_application_id END,
         team_b_application_id = CASE WHEN $15 THEN $20 ELSE team_b_application_id END,
         team_a_placeholder = CASE WHEN $15 THEN $21 ELSE team_a_placeholder END,
         team_b_placeholder = CASE WHEN $15 THEN $22 ELSE team_b_placeholder END,
         best_of = CASE WHEN $15 THEN $23 ELSE best_of END,
         sort_order = CASE WHEN $15 THEN COALESCE($24, sort_order) ELSE sort_order END,
         eliminated_team_application_id = $25,
         cup_map_match_ids = COALESCE($28::text[], cup_map_match_ids),
         updated_at = NOW()
       WHERE id = $26
       RETURNING tournament_id::int`,
      [
        body.teamAScore ?? null,
        body.teamBScore ?? null,
        body.status,
        body.resultType ?? "normal",
        body.teamAResultLabel?.trim() || null,
        body.teamBResultLabel?.trim() || null,
        body.decisionNote?.trim() || null,
        body.bracketRound ?? null,
        body.bracketSide ?? null,
        body.bracketSlot ?? null,
        body.winnerToMatchId ?? null,
        body.winnerToSlot ?? null,
        body.loserToMatchId ?? null,
        body.loserToSlot ?? null,
        fullMatchUpdate,
        body.groupId ?? null,
        body.scheduledAt ?? null,
        body.stage?.trim() ?? null,
        body.teamAId ?? null,
        body.teamBId ?? null,
        body.teamAPlaceholder?.trim() || null,
        body.teamBPlaceholder?.trim() || null,
        body.bestOf ?? null,
        body.sortOrder ?? null,
        body.eliminatedTeamId ?? null,
        body.id,
        body.stageDetail?.trim() ?? null,
        cupMapMatchIds.ids ?? null,
      ],
    );
    if (!updated.length) {
      return Response.json({ error: "Матч не найден" }, { status: 404 });
    }
    await query(
      `INSERT INTO tournament_audit_log
        (tournament_id, actor_discord_id, action, entity_type, entity_id, details)
       VALUES ($1, $2, 'result_update', 'match', $3, $4::jsonb)`,
      [
        updated[0].tournament_id,
        admin.actorDiscordId,
        String(body.id),
        JSON.stringify({
          status: body.status,
          teamAScore: body.teamAScore,
          teamBScore: body.teamBScore,
          resultType: body.resultType ?? "normal",
          teamAResultLabel: body.teamAResultLabel,
          teamBResultLabel: body.teamBResultLabel,
          decisionNote: body.decisionNote,
          scheduledAt: body.scheduledAt,
          stage: body.stage,
          teamAId: body.teamAId,
          teamBId: body.teamBId,
          bestOf: body.bestOf,
          eliminatedTeamId: body.eliminatedTeamId,
          cupMapMatchIds: cupMapMatchIds.ids,
        }),
      ],
    );
    return Response.json({ ok: true });
  } catch (error) {
    return responseFromAuthError(error);
  }
}

export async function DELETE(request: Request) {
  try {
    await requireAdmin();
    const id = Number(new URL(request.url).searchParams.get("id"));
    if (!id) {
      return Response.json({ error: "Не указан матч" }, { status: 400 });
    }
    await query("DELETE FROM tournament_matches WHERE id = $1", [id]);
    return Response.json({ ok: true });
  } catch (error) {
    return responseFromAuthError(error);
  }
}
