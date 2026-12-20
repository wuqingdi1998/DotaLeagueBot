import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

function source(path: string) {
  return readFileSync(new URL(path, import.meta.url), "utf8");
}

const migration = source(
  "../../bot/database/migrations/0087_season_lobby_rooms.sql",
);
const captainSelectionMigration = source(
  "../../bot/database/migrations/0126_three_stage_captain_voting.sql",
);
const roomCommands = source(
  "../app/season-lobby/[matchId]/server/room-commands.ts",
);
const roomQuery = source(
  "../app/season-lobby/[matchId]/server/room-query.ts",
);
const transfer = source(
  "../app/season-lobby/[matchId]/server/captain-transfer.ts",
);
const captainReplacement = source(
  "../app/season-lobby/[matchId]/server/captain-replacement.ts",
);
const hostAction = source(
  "../app/api/admin/season/season-lobby-host-actions.ts",
);
const lobbyDisplay = source(
  "../app/tournaments/[slug]/sections/SeasonLobbyDisplay.tsx",
);
const lobbyChat = source(
  "../app/season-lobby/[matchId]/components/LobbyChat.tsx",
);
const lobbyPlayerTeams = source(
  "../app/season-lobby/[matchId]/components/LobbyPlayerTeams.tsx",
);
const subscriptionRuneNickname = source(
  "../app/components/SubscriptionRuneNickname.tsx",
);
const sharedRuneStyles = source(
  "../app/styles/03-subscription-rune-nicknames.css",
);
const fearlessReliabilityMigration = source(
  "../../bot/database/migrations/0150_fearless_draft_reliability.sql",
);
const sharedMatchRoomChat = source("../app/components/MatchRoomChat.tsx");
const lobbyEntryStyles = source(
  "../app/styles/60-season-lobby-entry-and-shell.css",
);
const lobbyRoomStyles = source("../app/styles/61-season-lobby-chat.css");
const lobbyTeamStyles = source("../app/styles/60-season-lobby-room.css");
const roomScreen = source(
  "../app/season-lobby/[matchId]/SeasonLobbyRoomScreen.tsx",
);
const roomPage = source("../app/season-lobby/[matchId]/page.tsx");
const roomEvents = source(
  "../app/api/season/lobby-room/[matchId]/events/route.ts",
);
const organizerCaptainControls = source(
  "../app/season-lobby/[matchId]/components/OrganizerCaptainControls.tsx",
);
const roomAccess = source(
  "../app/season-lobby/[matchId]/server/room-access.ts",
);
const captainVoting = source(
  "../app/season-lobby/[matchId]/components/CaptainVoting.tsx",
);
const captainCandidateCard = source(
  "../app/season-lobby/[matchId]/components/CaptainCandidateCard.tsx",
);
const captainSelection = source(
  "../app/season-lobby/[matchId]/server/captain-selection.ts",
);
const captainSelectionActions = source(
  "../app/season-lobby/[matchId]/server/captain-selection-actions.ts",
);
const seasonRoute = source("../app/api/season/route.ts");
const fearlessSnapshot = source(
  "../app/fearless-draft/server/snapshot-service.ts",
);

describe("season lobby room contract", () => {
  it("lets players and organizers enter an open match and closes completed rooms", () => {
    expect(roomQuery).toContain("LEFT JOIN season_match_room_players viewer");
    expect(roomQuery).toContain("$3::boolean");
    expect(roomQuery).toContain("${publishedSeasonLobbyCondition}");
    expect(roomAccess).toContain("lobby_configuration_status = 'published'");
    expect(roomQuery).toContain("match.status <> 'completed'");
    expect(roomQuery).toContain("tournament.status NOT IN ('finished', 'archived')");
    expect(roomCommands).toContain("if (actor.isAdmin)");
    expect(roomAccess).toContain(
      "match.status NOT IN ('cancelled', 'completed')",
    );
    expect(roomAccess).toContain("tournament.status NOT IN ('finished', 'archived')");
    expect(roomCommands).toContain(
      "await participantSide(client, matchId, actor.discordId)",
    );
    expect(seasonRoute).toContain("$3::boolean OR EXISTS");
    expect(seasonRoute).toContain("!isPastTournament(tournament.status)");
    expect(seasonRoute).toContain(
      "match.status NOT IN ('cancelled', 'completed')",
    );
    expect(roomScreen).toContain('snapshot.status === "completed"');
    expect(roomScreen).toContain("window.location.replace");
    expect(roomEvents).toContain("canLoadCompleted: true");
    expect(migration).toContain("VARCHAR(500)");
    expect(migration).toContain("season_match_room_players");
  });

  it("lets the assigned host or organizer start and checks all ten players", () => {
    expect(hostAction).toContain("WHERE match_id = $1 AND player_id = $2");
    expect(hostAction).toContain("lobby_configuration_status IN ('locked', 'published')");
    expect(captainSelectionActions).toContain(
      "room.host_player_id !== actor.discordId",
    );
    expect(roomAccess).toContain("counts.online_count !== 10");
    expect(captainSelectionActions).toContain("is_force_started = $2");
    expect(lobbyDisplay).toContain("Войти в лобби");
  });

  it("lets a participating organizer keep player controls beside organizer controls", () => {
    expect(roomCommands).toContain("startSeasonLobbyWithCaptains");
    expect(roomCommands).toContain("manualCaptain");
    expect(transfer).toContain("setSeasonLobbyCaptain");
    expect(organizerCaptainControls).toContain("START_WITH_CAPTAINS");
    expect(organizerCaptainControls).toContain("SET_CAPTAIN");
    expect(roomPage).toContain(
      "shouldShowSeasonLobbyDraft(room.status)",
    );
    expect(roomScreen).toContain(
      "shouldShowSeasonLobbyDraft(snapshot.status)",
    );
    expect(roomScreen).toContain(
      "canAdvanceToNextMap={canAdvanceSeasonLobbyDraft(snapshot.status)}",
    );
    expect(roomScreen).toContain("snapshot.currentUserTeamSide && (");
    expect(roomScreen).not.toContain("!snapshot.isOrganizer && (");
  });

  it("keeps the organizer host control left of the tier on one row", () => {
    const hostControl = lobbyDisplay.indexOf("participantAction?.(match, player)");
    const tier = lobbyDisplay.indexOf('className="player-tier"');

    expect(hostControl).toBeGreaterThan(-1);
    expect(hostControl).toBeLessThan(tier);
    expect(lobbyEntryStyles).toMatch(
      /\.season-temporary-team li > \.season-player-row-actions\s*{[^}]*display: inline-flex;/,
    );
  });

  it("shows the same subscription rune presentation in the lobby", () => {
    expect(roomQuery).toContain("player_discord_roles");
    expect(roomQuery).toContain('subscription.role_name AS "subscriptionRole"');
    expect(roomQuery).toContain("subscriptionRoleNames");
    expect(lobbyPlayerTeams).toContain("SubscriptionRuneNickname");
    expect(lobbyPlayerTeams).toContain('className="season-room-player-identity"');
    expect(captainVoting).toContain('import { CaptainCandidateCard as CandidateCard }');
    expect(captainVoting).toContain("<CandidateCard");
    expect(captainCandidateCard).toContain("SubscriptionRuneNickname");
    expect(subscriptionRuneNickname).toContain("/participant-runes/water.png");
    expect(sharedRuneStyles).toContain(".subscription-rune-icon");
    expect(lobbyTeamStyles).toContain(".season-room-teams li > img");
    expect(lobbyTeamStyles).not.toContain(".season-room-teams li img,");
    expect(lobbyTeamStyles).toMatch(
      /\.season-room-player-identity\s*\{[^}]*display: inline-flex;[^}]*white-space: nowrap;/,
    );
  });

  it("keeps chat level with five players and groups consecutive messages", () => {
    expect(lobbyChat).toContain("MatchRoomChat");
    expect(sharedMatchRoomChat).toContain("previousMessage?.playerId === item.playerId");
    expect(sharedMatchRoomChat).toContain("item.avatarUrl");
    expect(sharedMatchRoomChat).toContain("!isContinuation");
    expect(lobbyRoomStyles).toContain(
      "grid-template-rows: auto minmax(0, 1fr) auto auto",
    );
    expect(lobbyRoomStyles).toContain("min-height: 0");
    expect(lobbyRoomStyles).toMatch(
      /\.season-room-chat\s*\{[\s\S]*?height: 0;[\s\S]*?min-height: 100%;/,
    );
    expect(lobbyRoomStyles).toMatch(
      /\.season-room-messages\s*\{[\s\S]*?overflow-y: auto;/,
    );
  });

  it("uses the compact lobby chat and synchronization labels", () => {
    expect(sharedMatchRoomChat).toContain("<strong>Чат лобби</strong>");
    expect(sharedMatchRoomChat).not.toContain("Только для этих 10 игроков");
    expect(roomScreen).not.toContain(
      "Здесь собираются только десять участников этого матча.",
    );
    expect(roomScreen).toContain("Синхронизация включена");
    expect(roomScreen).not.toContain("Связь активна");
  });

  it("runs three timed captain-selection stages and keeps each choice", () => {
    expect(captainSelectionMigration).toContain("captain_interest");
    expect(captainSelectionMigration).toContain("captain_voting");
    expect(captainSelectionMigration).toContain("captain_tiebreak");
    expect(captainSelectionMigration).toContain("season_match_captain_preferences");
    expect(captainSelectionMigration).toContain("season_match_captain_tiebreaks");
    expect(captainSelection).toContain("SEASON_CAPTAIN_STAGE_SECONDS");
    expect(captainSelection).toContain("advanceCaptainSelection");
    expect(captainVoting).toContain("Вы хотите быть капитаном?");
    expect(captainVoting).toContain("Вы выбираете капитана");
    expect(captainVoting).toContain("После подтверждения изменить ответ нельзя.");
    expect(captainVoting).toContain("confirmation.pendingCandidate.nickname");
    expect(captainSelectionActions).toContain(
      "Голос уже зафиксирован и не может быть изменён",
    );
    expect(captainSelection).toContain("isTeamVotingComplete");
    expect(captainCandidateCard).toContain("season-room-voter-avatar");
    expect(captainVoting).toContain("CaptainVoterStatus");
    expect(captainVoting).toContain('status === "captain_reveal"');
    expect(roomQuery).toContain('state.status === "captain_reveal"');
    expect(fearlessReliabilityMigration).toContain("captain_vote_reveal_until");
    expect(fearlessReliabilityMigration).toContain("FINAL_PICK_REVIEW");
    expect(migration).toContain("PRIMARY KEY (match_id, voter_player_id)");
  });

  it("keeps team viewers read-only and supports captain transfer", () => {
    expect(fearlessSnapshot).toContain("season_match_id = $3");
    expect(fearlessSnapshot).toContain(
      "loadSeries(client, user.discordId, user.isAdmin, options.seasonMatchId)",
    );
    expect(fearlessSnapshot).not.toContain("import { one, query, transaction }");
    expect(roomScreen).toContain("FearlessDraftScreen");
    expect(transfer).toContain("Передать полномочия может только действующий капитан");
    expect(captainReplacement).toContain("UPDATE draft_maps SET");
    expect(captainReplacement).toContain("UPDATE season_match_participants");
  });
});
