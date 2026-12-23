import { isDevelopmentSite } from "@/lib/development/environment";
import { one, query } from "@/lib/db";
import {
  seasonCalendar,
  winterCalendar,
  type SeasonCalendarEvent,
  type SeasonCalendarEventInput,
} from "@/lib/season-calendar";

export function getCalendarSchedule() {
  return isDevelopmentSite() ? winterCalendar : seasonCalendar;
}

type CalendarEventRow = {
  id: number;
  event_date: string;
  title: string;
  color: string;
  link_url: string | null;
};

function calendarEventFromRow(row: CalendarEventRow): SeasonCalendarEvent {
  return {
    id: row.id,
    date: row.event_date,
    title: row.title,
    color: row.color.toUpperCase(),
    url: row.link_url,
  };
}

export async function listSeasonCalendarEvents(): Promise<SeasonCalendarEvent[]> {
  const schedule = getCalendarSchedule();
  const rows = await query<CalendarEventRow>(
    `SELECT id, event_date::text, title, color, link_url
     FROM season_calendar_events
     WHERE season_number = $1
       AND event_date BETWEEN $2::date AND $3::date
     ORDER BY event_date, id`,
    [schedule.seasonNumber, schedule.firstDate, schedule.lastDate],
  );
  return rows.map(calendarEventFromRow);
}

export async function createSeasonCalendarEvent(
  input: SeasonCalendarEventInput,
  organizerDiscordId: string | null,
): Promise<SeasonCalendarEvent> {
  const schedule = getCalendarSchedule();
  const row = await one<CalendarEventRow>(
    `INSERT INTO season_calendar_events (
       season_number, event_date, title, color, link_url, created_by, updated_by
     )
     VALUES ($1, $2::date, $3, $4, $5, $6, $6)
     RETURNING id, event_date::text, title, color, link_url`,
    [
      schedule.seasonNumber,
      input.date,
      input.title,
      input.color,
      input.url,
      organizerDiscordId,
    ],
  );
  if (!row) throw new Error("CALENDAR_EVENT_CREATE_FAILED");
  return calendarEventFromRow(row);
}

export async function updateSeasonCalendarEvent(
  id: number,
  input: SeasonCalendarEventInput,
  organizerDiscordId: string | null,
): Promise<SeasonCalendarEvent | null> {
  const schedule = getCalendarSchedule();
  const row = await one<CalendarEventRow>(
    `UPDATE season_calendar_events
     SET event_date = $1::date,
         title = $2,
         color = $3,
         link_url = $4,
         updated_by = $5,
         updated_at = NOW()
     WHERE id = $6 AND season_number = $7
       AND event_date BETWEEN $8::date AND $9::date
     RETURNING id, event_date::text, title, color, link_url`,
    [
      input.date,
      input.title,
      input.color,
      input.url,
      organizerDiscordId,
      id,
      schedule.seasonNumber,
      schedule.firstDate,
      schedule.lastDate,
    ],
  );
  return row ? calendarEventFromRow(row) : null;
}

export async function deleteSeasonCalendarEvent(id: number): Promise<boolean> {
  const schedule = getCalendarSchedule();
  const row = await one<{ id: number }>(
    `DELETE FROM season_calendar_events
     WHERE id = $1 AND season_number = $2
       AND event_date BETWEEN $3::date AND $4::date
     RETURNING id`,
    [id, schedule.seasonNumber, schedule.firstDate, schedule.lastDate],
  );
  return Boolean(row);
}
