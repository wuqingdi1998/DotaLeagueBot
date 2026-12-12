import { describe, expect, it } from "vitest";
import {
  filterParticipantDirectory,
  getParticipantTierGroup,
  participantTierOptions,
  type ParticipantDirectoryFilters,
} from "./participant-filter";
import type { ParticipantDirectoryPlayer } from "./participants";

function player(
  nickname: string,
  tier: number,
  primaryRole: number,
  secondaryRole: number,
  tierStatus: ParticipantDirectoryPlayer["tierStatus"] = "current",
  hasManualTier = false,
): ParticipantDirectoryPlayer {
  return {
    kind: "registered",
    identityId: nickname,
    discordId: nickname,
    dotaId: "1",
    nickname,
    aliases: [],
    avatarUrl: null,
    subscriptionRole: null,
    positions: `${primaryRole}/${secondaryRole}`,
    primaryRole,
    secondaryRole,
    tier,
    tierStatus,
    hasManualTier,
    links: {
      dotabuff: "#",
      stratz: "#",
      steam: "#",
    },
  };
}

const defaultFilters: ParticipantDirectoryFilters = {
  search: "",
  role: null,
  tiers: [],
  tierOrder: "desc",
  showArchived: false,
  showManualTiers: false,
};

describe("participant directory filters", () => {
  it("places the selected primary role before the secondary role", () => {
    const players = [
      player("secondary-12", 12, 2, 1),
      player("primary-7", 7, 1, 3),
      player("primary-10", 10, 1, 2),
      player("secondary-8", 8, 4, 1),
    ];
    expect(
      filterParticipantDirectory(players, {
        ...defaultFilters,
        role: 1,
      }).map(({ nickname }) => nickname),
    ).toEqual(["primary-10", "primary-7", "secondary-12", "secondary-8"]);
  });

  it("sorts tiers in either direction and accepts tier 12", () => {
    const players = [
      player("tier-6", 6, 1, 2),
      player("tier-12", 12, 2, 3),
      player("tier-1", 1, 3, 4),
    ];
    expect(
      filterParticipantDirectory(players, defaultFilters).map(
        ({ tier }) => tier,
      ),
    ).toEqual([12, 6, 1]);
    expect(
      filterParticipantDirectory(players, {
        ...defaultFilters,
        tierOrder: "asc",
      }).map(({ tier }) => tier),
    ).toEqual([1, 6, 12]);
  });

  it("groups current tiers 1 through 3 as NA without changing stored tiers", () => {
    const players = [
      player("tier-1", 1, 1, 2),
      player("tier-2", 2, 1, 2),
      player("tier-3", 3, 1, 2),
      player("tier-4", 4, 1, 2),
      player("outdated-2", 2, 1, 2, "outdated"),
      { ...player("no-tier", 0, 1, 2), tier: null },
    ];

    expect(participantTierOptions).toEqual([4, 5, 6, 7, 8, 9, 10, 11, 12, "NA"]);
    expect(players.map(({ tier }) => getParticipantTierGroup(tier))).toEqual(["NA", "NA", "NA", 4, "NA", null]);
    expect(
      filterParticipantDirectory(players, { ...defaultFilters, tiers: ["NA"] })
        .map(({ tier }) => tier),
    ).toEqual([3, 2, 1]);
  });

  it("matches any selected tier and supports excluding a single tier", () => {
    const players = [3, 5, 6, 7, 8, 10].map((tier) => player(String(tier), tier, 1, 2));
    const visibleTiers = (tiers: ParticipantDirectoryFilters["tiers"]) =>
      filterParticipantDirectory(players, { ...defaultFilters, tiers })
        .map(({ tier }) => tier);

    expect(visibleTiers([5, 10])).toEqual([10, 5]);
    expect(visibleTiers([6, 7, 8])).toEqual([8, 7, 6]);
    expect(visibleTiers(["NA", 8])).toEqual([8, 3]);
    expect(visibleTiers(participantTierOptions.filter((tier) => tier !== 7)))
      .toEqual([10, 8, 6, 5, 3]);
    expect(visibleTiers([])).toEqual([10, 8, 7, 6, 5, 3]);
  });

  it("always places outdated tiers last and excludes them from tier filters", () => {
    const players = [
      player("outdated-12", 12, 1, 2, "outdated"),
      player("current-6", 6, 2, 1),
      player("current-1", 1, 1, 2),
    ];
    expect(
      filterParticipantDirectory(players, defaultFilters).map(
        ({ nickname }) => nickname,
      ),
    ).toEqual(["current-6", "current-1", "outdated-12"]);
    expect(
      filterParticipantDirectory(players, {
        ...defaultFilters,
        tierOrder: "asc",
        role: 1,
      }).map(({ nickname }) => nickname),
    ).toEqual(["current-1", "current-6", "outdated-12"]);
    expect(
      filterParticipantDirectory(players, {
        ...defaultFilters,
        tiers: [12],
      }),
    ).toEqual([]);
  });

  it("switches from registered players to archive identities", () => {
    const archive = {
      ...player("archive", 5, 1, 2),
      kind: "archive" as const,
      dotaId: null,
      discordId: null,
      links: null,
    };
    const registered = player("registered", 6, 2, 3);
    expect(
      filterParticipantDirectory([registered, archive], defaultFilters),
    ).toEqual([registered]);
    expect(
      filterParticipantDirectory([registered, archive], {
        ...defaultFilters,
        showArchived: true,
      }),
    ).toEqual([archive]);
  });

  it("shows only registered players with a non-zero manual tier", () => {
    const automatic = player("automatic", 6, 1, 2);
    const manual = player("manual", 8, 2, 3, "current", true);
    expect(
      filterParticipantDirectory([automatic, manual], {
        ...defaultFilters,
        showManualTiers: true,
      }),
    ).toEqual([manual]);
  });

  it("finds a current participant by a remembered nickname", () => {
    const renamed = {
      ...player("DDD", 8, 2, 1),
      aliases: ["Confuse"],
    };
    expect(
      filterParticipantDirectory([renamed], {
        ...defaultFilters,
        search: "confuse",
      }),
    ).toEqual([renamed]);
  });
});
