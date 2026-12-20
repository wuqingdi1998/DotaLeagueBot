import { getSession } from "@/lib/auth";
import { isDevelopmentSite } from "@/lib/development/environment";
import { DevelopmentInfoButton } from "./DevelopmentInfoButton";

export async function DevelopmentTools() {
  if (!isDevelopmentSite()) return null;

  const user = await getSession().catch(() => null);
  return (
    <DevelopmentInfoButton
      participantView={user?.hasOrganizerAccess ? Boolean(user.isParticipantView) : undefined}
    />
  );
}
