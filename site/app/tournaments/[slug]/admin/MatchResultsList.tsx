"use client";

import { matchStageLabels } from "@/lib/match-stage-labels";
import { tournamentGroupLabel } from "@/lib/tournament-group-name";

import { useState } from "react";
import { CUP_MAP_MATCH_ID_FIELD } from "@/lib/cup-map-match-ids";
import { matchUsesBracketRouting } from "@/lib/bracket";
import { useTournament } from "../hooks/TournamentContext";
import {
  formatDayMonth,
  formatTime,
  toDateTimeInput,
} from "../model/formatters";
import type {
  TeamApplication,
  TournamentMatch,
} from "../model/types";

export function MatchResultsList() {
  const { approvedTeams, data, deleteMatch, saveMatchResult } = useTournament();
  const [openMatchId, setOpenMatchId] = useState<number | null>(null);
  if (!data) return null;

  return (
    <div className="match-result-list">
      {data.matches.map((match) => (
        <article className="match-result-card" key={match.id}>
          <details
            open={openMatchId === match.id}
            onToggle={(event) => {
              const isOpen = event.currentTarget.open;
              setOpenMatchId((current) =>
                isOpen ? match.id : current === match.id ? null : current,
              );
            }}
          >
            <summary>
              <span>
                <strong>
                  {match.team_a} — {match.team_b}
                </strong>
                <small>
                  {matchStageLabels(match, data.matches).title} · {matchStageLabels(match, data.matches).detail} ·{" "}
                  <time dateTime={match.scheduled_at ?? undefined}>
                    {match.scheduled_at ? `${formatDayMonth(match.scheduled_at)} ${formatTime(match.scheduled_at)}` : "TBA"}
                  </time>{" "}
                  · BO{match.best_of}
                </small>
              </span>
              <b>Редактировать</b>
            </summary>
            {openMatchId === match.id && (
              <form
                className="match-result-form"
                onSubmit={(event) => void saveMatchResult(event, match)}
              >
                <MatchBaseFields match={match} />
                <fieldset className="match-editor-section">
                  <legend>Команды, счёт и вылет</legend>
                  <div className="match-team-editor-grid">
                    <TeamResultEditor
                      side="A"
                      match={match}
                      teams={approvedTeams}
                    />
                    <TeamResultEditor
                      side="B"
                      match={match}
                      teams={approvedTeams}
                    />
                  </div>
                </fieldset>
                <input type="hidden" name="bracketSide" value={match.bracket_side ?? ""} />
                <input type="hidden" name="bracketRound" value={match.bracket_round ?? ""} />
                <input type="hidden" name="bracketSlot" value={match.bracket_slot ?? ""} />
                <BracketRoutingFields match={match} />
                <label className="match-decision-editor">
                  <span>Комментарий организатора</span>
                  <textarea
                    name="decisionNote"
                    defaultValue={match.decision_note ?? ""}
                    placeholder="Например: техническое поражение из-за игры с чужого аккаунта"
                  />
                </label>
                <div className="match-result-actions">
                  <button className="tournament-save-button" type="submit">
                    Сохранить изменения
                  </button>
                  <button
                    className="danger"
                    type="button"
                    onClick={() => void deleteMatch(match)}
                  >
                    Удалить матч
                  </button>
                </div>
              </form>
            )}
          </details>
        </article>
      ))}
    </div>
  );
}

function MatchBaseFields({ match }: { match: TournamentMatch }) {
  const { data } = useTournament();
  const [bestOf, setBestOf] = useState(match.best_of);
  if (!data) return null;

  return (
    <>
      <fieldset className="match-editor-section">
        <legend>Основные данные матча</legend>
        <div className="match-form-grid">
          <label>
            <span>Верхняя строка</span>
            <input
              name="stage"
              required
              defaultValue={matchStageLabels(match, data.matches).title}
              placeholder="Этап"
            />
          </label>
          <label>
            <span>Нижняя строка</span>
            <input name="stageDetail" maxLength={100} defaultValue={matchStageLabels(match, data.matches).detail} />
          </label>
          <label>
            <span>Дата и время (пусто – TBA)</span>
            <input
              name="scheduledAt"
              type="datetime-local"
              defaultValue={toDateTimeInput(match.scheduled_at)}
            />
          </label>
          <label>
            <span>Группа</span>
            <select name="groupId" defaultValue={match.group_id ?? ""}>
              <option value="">Без группы</option>
              {data.groups.map((group) => (
                <option value={group.id} key={group.id}>
                  {tournamentGroupLabel(group)}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span>Формат серии</span>
            <select name="bestOf" value={bestOf} onChange={(event) => setBestOf(Number(event.target.value))}>
              {[1, 2, 3, 5].map((bestOf) => (
                <option value={bestOf} key={bestOf}>
                  BO{bestOf}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span>Статус матча</span>
            <select name="status" defaultValue={match.status}>
              <option value="scheduled">Запланирован</option>
              <option value="ready">Команды готовы</option>
              <option value="live">Идёт</option>
              <option value="finished">Завершён</option>
              <option value="cancelled">Отменён</option>
            </select>
          </label>
          <label>
            <span>Тип результата</span>
            <select name="resultType" defaultValue={match.result_type}>
              <option value="normal">Обычный результат</option>
              <option value="technical">Технический результат</option>
              <option value="forfeit">Отказ от игры</option>
              <option value="cancelled">Матч отменён</option>
            </select>
          </label>
        </div>
      </fieldset>
      {data.tournament.tournament_type === "seasonal_cup" && (
        <CupMapMatchFields match={match} bestOf={bestOf} />
      )}
    </>
  );
}

function CupMapMatchFields({ match, bestOf }: { match: TournamentMatch; bestOf: number }) {
  return (
    <fieldset className="match-editor-section">
      <legend>Ссылки на карты</legend>
      <div className="match-form-grid">
        {Array.from({ length: bestOf }, (_, index) => {
          const gameNumber = index + 1;
          const game = match.games.find((item) => item.game_number === gameNumber);
          return (
            <label key={gameNumber}>
              <span>Карта {gameNumber}</span>
              <input
                name={CUP_MAP_MATCH_ID_FIELD}
                defaultValue={game?.dota_match_id ?? ""}
                placeholder="ID матча или ссылка Dotabuff / STRATZ"
              />
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

type TeamResultEditorProps = {
  side: "A" | "B";
  match: TournamentMatch;
  teams: TeamApplication[];
};

function TeamResultEditor({
  side,
  match,
  teams,
}: TeamResultEditorProps) {
  const isA = side === "A";
  const teamName = isA ? match.team_a : match.team_b;
  const applicationId = isA
    ? match.team_a_application_id
    : match.team_b_application_id;
  const placeholder = isA
    ? match.team_a_placeholder
    : match.team_b_placeholder;
  const score = isA ? match.team_a_score : match.team_b_score;
  const resultLabel = isA
    ? match.team_a_result_label
    : match.team_b_result_label;
  const fieldPrefix = isA ? "teamA" : "teamB";
  const otherEliminatedField = isA
    ? "teamBEliminated"
    : "teamAEliminated";
  const canEliminate =
    match.bracket_side &&
    match.bracket_side !== "group" &&
    applicationId;

  return (
    <div className={`match-team-admin-card team-${side.toLowerCase()}`}>
      <header>
        <span>Команда {side}</span>
        <strong>{teamName}</strong>
      </header>
      <label>
        <span>Зарегистрированная команда</span>
        <select
          name={`${fieldPrefix}Id`}
          defaultValue={applicationId ?? ""}
        >
          <option value="">Использовать подпись ниже</option>
          {teams.map((team) => (
            <option value={team.id} key={team.id}>
              {team.team_name}
            </option>
          ))}
        </select>
      </label>
      <label>
        <span>Подпись-заполнитель</span>
        <input
          name={`${fieldPrefix}Placeholder`}
          defaultValue={placeholder ?? ""}
          placeholder={`Например: победитель группы ${side}`}
        />
      </label>
      <div className="match-team-result-grid">
        <label>
          <span>Счёт</span>
          <input
            name={`${fieldPrefix}Score`}
            type="number"
            min="0"
            defaultValue={score ?? ""}
          />
        </label>
        <label>
          <span>Обозначение</span>
          <input
            name={`${fieldPrefix}ResultLabel`}
            maxLength={20}
            defaultValue={resultLabel ?? ""}
            placeholder="tw / tl"
          />
        </label>
      </div>
      {canEliminate && (
        <label className="elimination-checkbox">
          <input
            name={`${fieldPrefix}Eliminated`}
            type="checkbox"
            defaultChecked={
              match.eliminated_team_application_id === applicationId
            }
            onChange={(event) => {
              if (!event.currentTarget.checked) return;
              const other =
                event.currentTarget.form?.elements.namedItem(
                  otherEliminatedField,
                );
              if (other instanceof HTMLInputElement) other.checked = false;
            }}
          />
          <span>Вылетела из турнира после этого матча</span>
        </label>
      )}
    </div>
  );
}

function BracketRoutingFields({ match }: { match: TournamentMatch }) {
  const { data } = useTournament();
  if (!data) return null;

  if (!matchUsesBracketRouting(match)) {
    const isGroupMatch =
      match.group_id !== null || match.bracket_side === "group";
    return (
      <div className="match-routing-note">
        <strong>
          {isGroupMatch
            ? "Выход определяется итогами группы"
            : "Переходы по сетке не заданы"}
        </strong>
        <span>
          {isGroupMatch
            ? "В отдельном групповом матче победитель и проигравший никуда не переходят. Слоты в плей-офф распределяются по итоговой таблице и настройкам группы."
            : "Сначала выберите для матча секцию плей-офф и сохраните изменения. После этого можно будет связать его со следующими матчами."}
        </span>
      </div>
    );
  }

  const targets = data.matches.filter(
    (target) =>
      target.id !== match.id && matchUsesBracketRouting(target),
  );

  return (
    <fieldset className="bracket-link-editor">
      <legend>Куда проходят команды</legend>
      <MatchTargetSelect
        label="Победитель проходит в матч"
        name="winnerToMatchId"
        defaultValue={match.winner_to_match_id}
        targets={targets}
      />
      <SlotSelect
        name="winnerToSlot"
        defaultValue={match.winner_to_slot}
      />
      <MatchTargetSelect
        label="Проигравший проходит в матч"
        name="loserToMatchId"
        defaultValue={match.loser_to_match_id}
        targets={targets}
      />
      <SlotSelect name="loserToSlot" defaultValue={match.loser_to_slot} />
    </fieldset>
  );
}

function MatchTargetSelect({
  label,
  name,
  defaultValue,
  targets,
}: {
  label: string;
  name: string;
  defaultValue: number | null;
  targets: TournamentMatch[];
}) {
  return (
    <label>
      <span>{label}</span>
      <select name={name} defaultValue={defaultValue ?? ""}>
        <option value="">Не задано</option>
        {targets.map((target) => (
          <option value={target.id} key={target.id}>
            {target.stage}: {target.team_a} — {target.team_b}
          </option>
        ))}
      </select>
    </label>
  );
}

function SlotSelect({
  name,
  defaultValue,
}: {
  name: string;
  defaultValue: "a" | "b" | null;
}) {
  return (
    <label>
      <span>Занимает сторону</span>
      <select name={name} defaultValue={defaultValue ?? ""}>
        <option value="">—</option>
        <option value="a">Команда A</option>
        <option value="b">Команда B</option>
      </select>
    </label>
  );
}
