import type { ParticipantDirectoryPlayer } from "./participants";

export type ParticipantTierOrder = "desc" | "asc";

export const participantTierOptions = [4, 5, 6, 7, 8, 9, 10, 11, 12, "NA"] as const;
export type ParticipantTierFilter = (typeof participantTierOptions)[number];

export function getParticipantTierGroup(tier: number | null) {
  return tier !== null && tier >= 1 && tier <= 3 ? "NA" : tier;
}

export type ParticipantDirectoryFilters = {
  search: string;
  role: number | null;
  tiers: readonly ParticipantTierFilter[];
  tierOrder: ParticipantTierOrder;
  showArchived: boolean;
  showManualTiers: boolean;
};

function compareTier(
  left: ParticipantDirectoryPlayer,
  right: ParticipantDirectoryPlayer,
  order: ParticipantTierOrder,
) {
  const leftTier = left.tier ?? (order === "desc" ? -1 : 99);
  const rightTier = right.tier ?? (order === "desc" ? -1 : 99);
  return order === "desc" ? rightTier - leftTier : leftTier - rightTier;
}

function tierStatusPriority(player: ParticipantDirectoryPlayer) {
  return player.tierStatus === "current" ? 0 : 1;
}

function rolePriority(player: ParticipantDirectoryPlayer, role: number | null) {
  if (!role) return 0;
  if (player.primaryRole === role) return 0;
  if (player.secondaryRole === role) return 1;
  return 2;
}

export function filterParticipantDirectory(
  players: ParticipantDirectoryPlayer[],
  filters: ParticipantDirectoryFilters,
) {
  const normalizedSearch = filters.search
    .trim()
    .toLocaleLowerCase("ru-RU");
  return players
    .filter((player) =>
      filters.showArchived
        ? player.kind === "archive"
        : player.kind === "registered" &&
          (!filters.showManualTiers || player.hasManualTier),
    )
    .filter((player) => {
      if (!normalizedSearch) return true;
      return [player.nickname, ...player.aliases].some((nickname) =>
        nickname.toLocaleLowerCase("ru-RU").includes(normalizedSearch),
      );
    })
    .filter(
      (player) =>
        !filters.role ||
        player.primaryRole === filters.role ||
        player.secondaryRole === filters.role,
    )
    .filter((player) => {
      if (filters.tiers.length === 0) return true;
      const group = getParticipantTierGroup(player.tier);
      return player.tierStatus === "current" && filters.tiers.some((tier) => tier === group);
    })
    .sort((left, right) => {
      const tierStatusDifference =
        tierStatusPriority(left) - tierStatusPriority(right);
      if (tierStatusDifference) return tierStatusDifference;
      const roleDifference =
        rolePriority(left, filters.role) -
        rolePriority(right, filters.role);
      if (roleDifference) return roleDifference;
      const tierDifference = compareTier(left, right, filters.tierOrder);
      if (tierDifference) return tierDifference;
      return left.nickname.localeCompare(right.nickname, "ru-RU");
    });
}
