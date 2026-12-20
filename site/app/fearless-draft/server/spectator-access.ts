// Access is tied to the Discord account and one match, never a mutable nickname.
export const finalsBroadcast = {
  matchId: 273,
  discordId: "387968063993282580",
} as const;

export function isDraftSpectator(discordId: string, matchId?: number, isAdmin = false) {
  return matchId === finalsBroadcast.matchId && (isAdmin || discordId === finalsBroadcast.discordId);
}
