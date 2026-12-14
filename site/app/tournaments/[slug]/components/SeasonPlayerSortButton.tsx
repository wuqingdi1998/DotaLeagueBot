import { FiArrowUp, FiArrowDown } from "react-icons/fi";
import type { SeasonRegistrationDirection } from "../model/season-registration";

export function SeasonPlayerSortButton({
  active,
  direction,
  label,
  onClick,
}: {
  active: boolean;
  direction: SeasonRegistrationDirection;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      className={active ? "active" : ""}
      type="button"
      onClick={onClick}
      aria-pressed={active}
    >
      {label}
      {active &&
        (direction === "ascending" ? (
          <FiArrowUp aria-hidden="true" />
        ) : (
          <FiArrowDown aria-hidden="true" />
        ))}
    </button>
  );
}
