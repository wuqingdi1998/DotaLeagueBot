import { AvatarImage } from "@/app/components/AvatarImage";
import { PlayerProfileLink } from "@/app/components/PlayerProfileLink";
import type { SeasonRoundRegistration } from "../model/season-types";

export function SeasonRegistrationPlayer({
  player,
}: {
  player: Pick<SeasonRoundRegistration, "avatar_url" | "dota_id" | "nickname">;
}) {
  return (
    <>
      <AvatarImage
        source={player.avatar_url}
        className="season-registration-player-avatar"
        width={30}
        height={30}
        alt=""
        unoptimized
        fallback={
          <i className="season-registration-player-avatar">
            {player.nickname.slice(0, 1).toUpperCase()}
          </i>
        }
      />
      <PlayerProfileLink dotaId={player.dota_id} nickname={player.nickname} />
    </>
  );
}
