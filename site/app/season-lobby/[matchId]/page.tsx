import { isDraftSpectator } from "@/app/fearless-draft/server/spectator-access";
import { DraftBroadcast } from "./components/DraftBroadcast";
import { notFound, redirect } from "next/navigation";
import { PlatformShell } from "@/app/tournaments/TournamentsHub";
import { getSession } from "@/lib/auth";
import { loadFearlessDraftSnapshot } from
  "@/app/fearless-draft/server/snapshot-service";
import { SeasonLobbyRoomError } from "./server/errors";
import { loadSeasonLobbyRoomSnapshot } from "./server/room-query";
import { SeasonLobbyRoomScreen } from "./SeasonLobbyRoomScreen";
import { shouldShowSeasonLobbyDraft } from "./model/draft-visibility";

export const dynamic = "force-dynamic";

async function loadRoomPage(
  user: NonNullable<Awaited<ReturnType<typeof getSession>>>,
  matchId: number,
) {
  try {
    const room = await loadSeasonLobbyRoomSnapshot(user, matchId);
    const draft = room.usesFearlessDraft &&
      shouldShowSeasonLobbyDraft(room.status) && room.currentUserTeamSide
      ? await loadFearlessDraftSnapshot(user, { seasonMatchId: matchId })
      : null;
    return { room, draft };
  } catch (error) {
    if (error instanceof SeasonLobbyRoomError) notFound();
    throw error;
  }
}

export default async function SeasonLobbyRoomPage({
  params,
}: {
  params: Promise<{ matchId: string }>;
}) {
  const { matchId: rawMatchId } = await params;
  const matchId = Number(rawMatchId);
  if (!Number.isInteger(matchId) || matchId <= 0) notFound();
  const user = await getSession();
  if (!user) {
    redirect(
      `/api/auth/discord?returnTo=${encodeURIComponent(`/season-lobby/${matchId}`)}`,
    );
  }
  if (!user.isAdmin && isDraftSpectator(user.discordId, matchId)) {
    const draft = await loadFearlessDraftSnapshot(user, { seasonMatchId: matchId });
    return <PlatformShell user={user}>
      <DraftBroadcast initialDraft={draft} matchId={matchId} />
    </PlatformShell>;
  }
  const { room, draft } = await loadRoomPage(user, matchId);
  const broadcast = room.usesFearlessDraft && !room.currentUserTeamSide &&
    isDraftSpectator(user.discordId, matchId, user.isAdmin)
    ? await loadFearlessDraftSnapshot(user, { seasonMatchId: matchId })
    : null;
  return (
    <PlatformShell user={user}>
      <SeasonLobbyRoomScreen initialRoom={room} initialDraft={draft} />
      {broadcast && <DraftBroadcast initialDraft={broadcast} matchId={matchId} />}
    </PlatformShell>
  );
}
