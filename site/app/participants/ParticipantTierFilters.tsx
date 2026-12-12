import { useRef } from "react";
import { FiChevronDown } from "react-icons/fi";
import { participantTierOptions, type ParticipantTierFilter } from "@/lib/participant-filter";

export function ParticipantTierFilters({
  layout,
  selected,
  onChange,
}: {
  layout: "desktop" | "mobile";
  selected: readonly ParticipantTierFilter[];
  onChange: (tiers: readonly ParticipantTierFilter[]) => void;
}) {
  const dropdown = useRef<HTMLDetailsElement>(null);
  const trigger = useRef<HTMLElement>(null);

  const tierName = (tier: ParticipantTierFilter) =>
    tier === "NA" ? "NA, тиры 1, 2 и 3" : "Тир " + tier;
  const toggle = (tier: ParticipantTierFilter) => {
    onChange(selected.includes(tier) ? selected.filter((value) => value !== tier) : [...selected, tier]);
  };
  const close = () => {
    if (dropdown.current) dropdown.current.open = false;
    trigger.current?.focus();
  };

  const actions = (
    <div className="participant-tier-actions">
      <button type="button" onClick={() => onChange(participantTierOptions)} disabled={selected.length === participantTierOptions.length}>
        Выбрать все
      </button>
      <button type="button" onClick={() => onChange([])} disabled={selected.length === 0}>
        Сбросить
      </button>
    </div>
  );

  if (layout === "mobile") {
    const count = selected.length + " из " + participantTierOptions.length;
    const summary = selected.length > 0 ? count : "Все тиры";
    const summaryLabel = selected.length > 0 ? "Тир: выбрано " + count : "Тир: все тиры";
    return (
      <div className="participant-tier-select">
        <span>Тир</span>
        <details ref={dropdown} onKeyDown={(event) => {
          if (event.key === "Escape" && dropdown.current?.open) {
            event.preventDefault();
            close();
          }
        }}>
          <summary ref={trigger} aria-label={summaryLabel}>
            {summary}
            <FiChevronDown aria-hidden="true" />
          </summary>
          <div className="participant-tier-menu">
            {actions}
            <div className="participant-tier-checkboxes" role="group" aria-label="Тиры">
              {participantTierOptions.map((tier) => (
                <label key={tier}>
                  <input
                    type="checkbox"
                    aria-label={tierName(tier)}
                    checked={selected.includes(tier)}
                    onChange={() => toggle(tier)}
                  />
                  {tier}
                </label>
              ))}
            </div>
            <button type="button" className="participant-tier-done" onClick={close}>Готово</button>
          </div>
        </details>
      </div>
    );
  }

  return (
    <div className="participant-tier-filter">
      <div className="participant-tier-filter-heading">
        <span>Тир</span>
        {actions}
      </div>
      <div className="participant-tier-options" role="group" aria-label="Тиры">
        {participantTierOptions.map((tier) => (
          <button
            key={tier}
            type="button"
            aria-label={tierName(tier)}
            aria-pressed={selected.includes(tier)}
            onClick={() => toggle(tier)}
          >
            {tier}
          </button>
        ))}
      </div>
    </div>
  );
}
