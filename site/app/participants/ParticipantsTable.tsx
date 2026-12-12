"use client";

import Link from "next/link";
import dynamic from "next/dynamic";
import { useMemo, useState } from "react";
import { FiArchive, FiEdit3, FiSearch, FiX } from "react-icons/fi";
import { PlayerServiceIcon } from "@/app/components/PlayerServiceIcon";
import {
  filterParticipantDirectory,
  getParticipantTierGroup,
  participantTierOptions,
  type ParticipantTierFilter,
  type ParticipantTierOrder,
} from "@/lib/participant-filter";
import { compactDiscordAvatarUrl } from "@/lib/avatar-url";
import { AvatarImage } from "@/app/components/AvatarImage";
import type { ParticipantDirectoryPlayer } from "@/lib/participants";
import { OctoberClanBadge } from "@/app/components/october-clan-badges/OctoberClanBadge";
import {
  getSubscriptionRuneVariant,
  SubscriptionRuneNickname,
} from "@/app/components/SubscriptionRuneNickname";

const ParticipantAdminDialog = dynamic(
  () =>
    import("./ParticipantAdminDialog").then(
      (module) => module.ParticipantAdminDialog,
    ),
  { ssr: false },
);

export function ParticipantsTable({
  players,
  isOrganizer,
  organizerDotaId,
  requiresPasswordConfirmation,
}: {
  players: ParticipantDirectoryPlayer[];
  isOrganizer: boolean;
  organizerDotaId: string | null;
  requiresPasswordConfirmation: boolean;
}) {
  const [search, setSearch] = useState("");
  const [role, setRole] = useState<number | null>(null);
  const [tier, setTier] = useState<ParticipantTierFilter | null>(null);
  const [tierOrder, setTierOrder] = useState<ParticipantTierOrder>("desc");
  const [showArchived, setShowArchived] = useState(false);
  const [showManualTiers, setShowManualTiers] = useState(false);
  const [editedPlayer, setEditedPlayer] =
    useState<ParticipantDirectoryPlayer | null>(null);

  const visiblePlayers = useMemo(() => {
    return filterParticipantDirectory(players, {
      search,
      role,
      tier,
      tierOrder,
      showArchived,
      showManualTiers,
    });
  }, [players, role, search, showArchived, showManualTiers, tier, tierOrder]);

  return (
    <>
      <div className="participant-toolbar">
        <label className="hall-search participant-search">
          <FiSearch aria-hidden="true" />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Найти участника или архивный ник"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              aria-label="Очистить поиск"
            >
              <FiX aria-hidden="true" />
            </button>
          )}
        </label>
        <label>
          <span>Порядок тиров</span>
          <select
            value={tierOrder}
            onChange={(event) =>
              setTierOrder(event.target.value as ParticipantTierOrder)
            }
          >
            <option value="desc">12 → 1</option>
            <option value="asc">1 → 12</option>
          </select>
        </label>
        <label className="participant-tier-select">
          <span>Тир</span>
          <select
            value={tier ?? ""}
            onChange={(event) => {
              const value = event.target.value;
              setTier(participantTierOptions.find((option) => String(option) === value) ?? null);
            }}
          >
            <option value="">Все тиры</option>
            {participantTierOptions.map((value) => (
              <option value={value} key={value}>
                {value === "NA" ? value : "Тир " + value}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span>Роль</span>
          <select
            value={role ?? ""}
            onChange={(event) =>
              setRole(event.target.value ? Number(event.target.value) : null)
            }
          >
            <option value="">Все роли</option>
            {[1, 2, 3, 4, 5].map((value) => (
              <option value={value} key={value}>
                Роль {value}
              </option>
            ))}
          </select>
        </label>
        <div className="participant-tier-filter" role="group" aria-labelledby="participant-tier-label">
          <span id="participant-tier-label">Тир</span>
          <div className="participant-tier-options">
            {participantTierOptions.map((value) => (
              <button
                key={value}
                type="button"
                aria-label={value === "NA" ? "NA, тиры 1, 2 и 3" : "Тир " + value}
                aria-pressed={tier === value}
                onClick={() => setTier((selected) => selected === value ? null : value)}
              >
                {value}
              </button>
            ))}
          </div>
        </div>
        {isOrganizer && (
          <label className="participant-archive-toggle">
            <input
              type="checkbox"
              checked={showArchived}
              onChange={(event) => {
                setShowArchived(event.target.checked);
                if (event.target.checked) setShowManualTiers(false);
              }}
            />
            <FiArchive aria-hidden="true" />
            Показать только архивных
          </label>
        )}
        {isOrganizer && (
          <label className="participant-archive-toggle">
            <input
              type="checkbox"
              checked={showManualTiers}
              onChange={(event) => {
                setShowManualTiers(event.target.checked);
                if (event.target.checked) setShowArchived(false);
              }}
            />
            <FiEdit3 aria-hidden="true" />
            Показать ручные тиры
          </label>
        )}
      </div>

      <ul className="participants-card-grid" aria-label="Карточки участников">
        {visiblePlayers.map((player) => (
          <li
            className="participant-card"
            data-subscription-rune={getSubscriptionRuneVariant(player.subscriptionRole)}
            key={`${player.kind}-${player.identityId}`}
          >
            <ParticipantIdentity player={player} />
            <div className="participant-card-meta">
              <ParticipantLinks player={player} />
              <span className="participant-roles" title="Роли">
                {player.positions ?? "—"}
              </span>
              <ParticipantTierCell
                player={player}
                isOrganizer={isOrganizer}
                onEdit={() => setEditedPlayer(player)}
              />
            </div>
          </li>
        ))}
      </ul>

      <div
        className={`hall-table participants-table${isOrganizer ? " organizer" : ""}`}
        role="table"
        aria-label="Список участников"
      >
        <div className="hall-row hall-head participants-row" role="row">
          <span role="columnheader">№</span>
          <span role="columnheader">Участник</span>
          <span role="columnheader">Роли</span>
          <span role="columnheader">Тир</span>
          <span role="columnheader">Профили</span>
        </div>
        {visiblePlayers.map((player, index) => (
          <div
            className={`hall-row participants-row ${player.kind}`}
            role="row"
            key={`${player.kind}-${player.identityId}`}
          >
            <strong role="cell">{index + 1}</strong>
            <ParticipantIdentity player={player} isTableCell />
            <span className="participant-roles" role="cell">
              {player.positions ?? "—"}
            </span>
            <ParticipantTierCell
              player={player}
              isOrganizer={isOrganizer}
              onEdit={() => setEditedPlayer(player)}
              isTableCell
            />
            <ParticipantLinks player={player} isTableCell />
          </div>
        ))}
      </div>
      {!visiblePlayers.length && (
        <div className="hall-empty" role="status">
          Участники с выбранными условиями не найдены
        </div>
      )}
      {isOrganizer && editedPlayer && (
        <ParticipantAdminDialog
          player={editedPlayer}
          canArchive={editedPlayer.dotaId !== organizerDotaId}
          requiresPasswordConfirmation={requiresPasswordConfirmation}
          onClose={() => setEditedPlayer(null)}
        />
      )}
    </>
  );
}

function ParticipantTierCell({
  player,
  isOrganizer,
  onEdit,
  isTableCell = false,
}: {
  player: ParticipantDirectoryPlayer;
  isOrganizer: boolean;
  onEdit: () => void;
  isTableCell?: boolean;
}) {
  const isOutdated = player.tierStatus !== "current";
  const tierGroup = getParticipantTierGroup(player.tier);
  const value = isOutdated ? "!" : (tierGroup ?? "—");
  const tierStyle = isOutdated ? " outdated" : tierGroup === "NA" ? " participant-tier-na" : "";
  const title = isOutdated
    ? "Ранг неактуален"
    : `Тир игрока ${player.nickname}`;
  return (
    <span className="participant-tier-cell" role={isTableCell ? "cell" : undefined}>
      {isOrganizer && player.tierStatus === "inactive" && (
        <span className="participant-inactive-badge">Инактив</span>
      )}
      {isOrganizer && player.kind === "registered" ? (
        <button
          className={`participant-tier editable${tierStyle}`}
          type="button"
          onClick={onEdit}
          title={isOutdated ? "Ранг неактуален" : `Изменить ${title.toLowerCase()}`}
          aria-label={isOutdated ? `Ранг игрока ${player.nickname} неактуален` : title}
        >
          {value}
        </button>
      ) : (
        <span
          className={`participant-tier${tierStyle}`}
          title={isOutdated ? "Ранг неактуален" : undefined}
        >
          {value}
        </span>
      )}
    </span>
  );
}

function ParticipantIdentity({
  player,
  isTableCell = false,
}: {
  player: ParticipantDirectoryPlayer;
  isTableCell?: boolean;
}) {
  const content = (
    <>
      <AvatarImage
        source={
          player.avatarUrl
            ? compactDiscordAvatarUrl(player.avatarUrl)
            : null
        }
        alt=""
        width={46}
        height={46}
        unoptimized
        fallback={<i>{player.nickname.slice(0, 1).toUpperCase()}</i>}
      />
      <span title={player.nickname}>
        <b>
          <SubscriptionRuneNickname
            nickname={player.nickname}
            subscriptionRole={player.subscriptionRole}
          />
          <OctoberClanBadge dotaId={player.dotaId} />
        </b>
        {player.kind === "archive" && <small>Архивный профиль</small>}
      </span>
    </>
  );
  return player.kind === "registered" && player.dotaId ? (
    <Link
      className="hall-player participants-player"
      href={`/players/${player.dotaId}`}
      role={isTableCell ? "cell" : undefined}
    >
      {content}
    </Link>
  ) : (
    <Link
      className="hall-player participants-player archive"
      href={`/archive-players/${player.identityId}`}
      role={isTableCell ? "cell" : undefined}
    >
      {content}
    </Link>
  );
}

function ParticipantLinks({
  player,
  isTableCell = false,
}: {
  player: ParticipantDirectoryPlayer;
  isTableCell?: boolean;
}) {
  if (!player.links) {
    return (
      <span className="participant-links empty" role={isTableCell ? "cell" : undefined}>
        —
      </span>
    );
  }
  return (
    <span className="participant-links" role={isTableCell ? "cell" : undefined}>
      {(["dotabuff", "stratz", "steam"] as const).map((service) => (
        <a
          href={player.links?.[service]}
          target="_blank"
          rel="noreferrer"
          aria-label={`Открыть ${service} игрока ${player.nickname}`}
          title={service}
          key={service}
        >
          <PlayerServiceIcon service={service} />
        </a>
      ))}
    </span>
  );
}
