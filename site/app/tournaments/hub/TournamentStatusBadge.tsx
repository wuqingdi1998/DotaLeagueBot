import type { TournamentStatus } from "@/lib/tournaments";
import { statusDetails } from "./tournament-hub-model";

export function TournamentStatusBadge({
  status,
  variant = "label",
}: {
  status: TournamentStatus;
  variant?: "label" | "short" | "compact";
}) {
  const { label, short } = statusDetails[status];
  const compactLabel = status === "active" ? "Идёт" : status === "planned" ? "Запланирован" : label;

  return (
    <span className={`tournament-status ${status}`}>
      {status === "registration" && (
        <i className="tournament-status-pulse" aria-hidden="true" />
      )}
      {variant === "compact" ? compactLabel : variant === "short" ? short : label}
    </span>
  );
}
