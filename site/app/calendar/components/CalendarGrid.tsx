import {
  buildCalendarPeriodSegments,
  buildSeasonCalendarMonths,
  calendarWeekdayLabels,
  type CalendarSchedule,
  type SeasonCalendarEvent,
} from "@/lib/season-calendar";
import { CalendarPeriodOutline } from "./CalendarPeriodOutline";

function eventAccessibleLabel(event: SeasonCalendarEvent) {
  const date = new Intl.DateTimeFormat("ru-RU", {
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  }).format(new Date(`${event.date}T00:00:00Z`));
  return `${date}: ${event.title}`;
}

function calendarDayClassName(
  date: string | null,
  currentMoscowDate: string,
) {
  if (!date) return "calendar-day is-empty";
  return `calendar-day${date === currentMoscowDate ? " is-today" : ""}`;
}

export function CalendarGrid({
  currentMoscowDate,
  events,
  schedule,
}: {
  currentMoscowDate: string;
  events: SeasonCalendarEvent[];
  schedule: CalendarSchedule;
}) {
  const months = buildSeasonCalendarMonths(events, schedule);

  return (
    <div className="season-calendar-grid">
      {months.map((month) => (
        <article className="season-calendar-month" key={month.monthIndex}>
          <header>
            <h2>{month.name}</h2>
            <span>{month.year}</span>
          </header>
          <div className="calendar-weekdays" aria-hidden="true">
            {calendarWeekdayLabels.map((weekday) => (
              <span key={weekday}>{weekday}</span>
            ))}
          </div>
          <div
            className="calendar-days"
            role="grid"
            aria-label={`${month.name} ${month.year}`}
          >
            {month.days.map((day, cellIndex) => (
              <div
                aria-current={
                  day.date === currentMoscowDate ? "date" : undefined
                }
                className={calendarDayClassName(day.date, currentMoscowDate)}
                key={day.date ?? `empty-${cellIndex}`}
                role="gridcell"
              >
                {day.dayNumber && (
                  <>
                    <span className="calendar-day-number">{day.dayNumber}</span>
                    <span className="calendar-event-fills">
                      {day.events.map((event) => {
                        const sharedProps = {
                          className: `calendar-event-fill${event.url ? " is-linked" : ""}`,
                          style: { backgroundColor: event.color },
                          "aria-label": eventAccessibleLabel(event),
                          "data-tooltip": event.title,
                        };
                        return event.url ? (
                          <a
                            {...sharedProps}
                            href={event.url}
                            key={event.id}
                            rel="noopener noreferrer"
                            target="_blank"
                          />
                        ) : (
                          <button {...sharedProps} key={event.id} type="button" />
                        );
                      })}
                    </span>
                  </>
                )}
              </div>
            ))}
            {buildCalendarPeriodSegments(month, schedule.periods).map((period) => (
              <CalendarPeriodOutline key={period.id} period={period} />
            ))}
          </div>
        </article>
      ))}
    </div>
  );
}
