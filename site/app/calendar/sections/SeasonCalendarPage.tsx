"use client";

import dynamic from "next/dynamic";
import { FiCalendar, FiInfo } from "react-icons/fi";
import { CalendarGrid } from "../components/CalendarGrid";
import { useCalendarEvents } from "../hooks/useCalendarEvents";
import type { CalendarSchedule, SeasonCalendarEvent } from "@/lib/season-calendar";

const CalendarEventEditor = dynamic(
  () =>
    import("../admin/CalendarEventEditor").then(
      (module) => module.CalendarEventEditor,
    ),
  { ssr: false },
);

export function SeasonCalendarPage({
  currentMoscowDate,
  initialEvents,
  schedule,
  isOrganizer,
}: {
  currentMoscowDate: string;
  initialEvents: SeasonCalendarEvent[];
  isOrganizer: boolean;
  schedule: CalendarSchedule;
}) {
  const { events, saveEvent, deleteEvent } = useCalendarEvents(initialEvents);

  return (
    <>
      <section className="calendar-hero">
        <div className="calendar-hero-icon" aria-hidden="true">
          <FiCalendar />
        </div>
        <div>
          <h1>{schedule.title}</h1>
          <span>{schedule.subtitle}</span>
        </div>
      </section>

      <section className="calendar-content">
        {(events.length > 0 || schedule.periods.length > 0) && (
          <div className="calendar-hint">
            <FiInfo aria-hidden="true" />
            <span>
              Наведите на заливку дня или контур периода, чтобы увидеть название
              события.
            </span>
          </div>
        )}
        <CalendarGrid
          currentMoscowDate={currentMoscowDate}
          events={events}
          schedule={schedule}
        />
        {isOrganizer && (
          <CalendarEventEditor
            events={events}
            schedule={schedule}
            onSave={saveEvent}
            onDelete={deleteEvent}
          />
        )}
      </section>
    </>
  );
}
