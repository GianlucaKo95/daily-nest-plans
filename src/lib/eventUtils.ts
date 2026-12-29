import type { CalendarEvent } from "@/types/planner";
import { addDays, differenceInCalendarDays, getDaysInMonth, startOfDay } from "date-fns";

/** Date-only strings are UTC for `new Date`, which can shift them by a day. */
export function toLocalDate(input: string | Date): Date {
  if (input instanceof Date) return input;
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(input);
  return m ? new Date(+m[1], +m[2] - 1, +m[3]) : new Date(input);
}

export const isHolidayEvent = (event: CalendarEvent) =>
  event.source === "holiday-sync" || event.category === "Feiertage";

/** "Oma Inge wird 72" for birthdays with a known year, otherwise the title. */
export function getEventDisplayTitle(event: CalendarEvent, year = new Date().getFullYear()): string {
  if (event.eventType !== "birthday") return event.title;
  const age = event.birthYear ? year - event.birthYear : 0;
  return age > 0 ? `${event.title} wird ${age}` : `Geburtstag ${event.title}`;
}

function spanInDays(event: CalendarEvent, start: Date): number {
  if (event.endDate) {
    return Math.max(0, differenceInCalendarDays(toLocalDate(event.endDate), start));
  }
  const overnight = !event.isAllDay && event.time && event.endTime && event.endTime < event.time;
  return overnight ? 1 : 0;
}

/** Does an occurrence start on this day? */
function startsOn(event: CalendarEvent, start: Date, day: Date): boolean {
  const diff = differenceInCalendarDays(day, start);
  if (diff === 0) return true;
  if (diff < 0) return false;
  // A series on the 31st (or 29 February) falls on the last day of shorter months
  const sameDayOfMonth = day.getDate() === Math.min(start.getDate(), getDaysInMonth(day));
  switch (event.recurrence) {
    case "daily": return true;
    case "weekly": return diff % 7 === 0;
    case "monthly": return sameDayOfMonth;
    case "yearly": return day.getMonth() === start.getMonth() && sameDayOfMonth;
    default: return false;
  }
}

/** The day the occurrence visible on `day` started, or null if there is none. */
export function occurrenceStart(event: CalendarEvent, day: Date): Date | null {
  const start = startOfDay(toLocalDate(event.date));
  const target = startOfDay(day);
  const span = spanInDays(event, start);
  for (let back = 0; back <= span; back++) {
    const candidate = addDays(target, -back);
    if (startsOn(event, start, candidate)) return candidate;
  }
  return null;
}

export const eventOccursOnDate = (event: CalendarEvent, day: Date) =>
  occurrenceStart(event, day) !== null;

const hours = (time: string) => {
  const [h, m] = time.split(":").map(Number);
  return (h || 0) + (m || 0) / 60;
};

/** Visible part of a timed event on `day`, in hours from 0 to 24. */
export function hoursOnDay(event: CalendarEvent, day: Date): { from: number; to: number } | null {
  if (event.isAllDay || !event.time) return null;
  const start = occurrenceStart(event, day);
  if (!start) return null;
  const offset = differenceInCalendarDays(day, start);
  const span = spanInDays(event, startOfDay(toLocalDate(event.date)));
  const begin = hours(event.time);
  const end = event.endTime ? hours(event.endTime) : span === 0 ? Math.min(24, begin + 1) : 24;
  const from = offset === 0 ? begin : 0;
  const to = offset === span ? end : 24;
  return { from, to: Math.max(to, Math.min(24, from + 0.25)) };
}

/** All-day first, then by time. */
export function sortEvents(events: CalendarEvent[]): CalendarEvent[] {
  return [...events].sort((a, b) =>
    a.isAllDay !== b.isAllDay ? (a.isAllDay ? -1 : 1) : (a.time ?? "").localeCompare(b.time ?? "")
  );
}

export interface Placed<T> { item: T; from: number; to: number; column: number; columns: number }

/** Puts overlapping blocks next to each other. */
export function placeBlocks<T>(blocks: { item: T; from: number; to: number }[]): Placed<T>[] {
  const sorted = [...blocks].sort((a, b) => a.from - b.from || b.to - a.to);
  const out: Placed<T>[] = [];
  let group: Placed<T>[] = [];
  let groupEnd = -1;
  const close = () => {
    const columns = Math.max(1, ...group.map((g) => g.column + 1));
    group.forEach((g) => { g.columns = columns; });
    out.push(...group);
    group = [];
  };
  for (const b of sorted) {
    if (b.from >= groupEnd) { close(); groupEnd = -1; }
    let column = 0;
    while (group.some((g) => g.column === column && g.to > b.from)) column++;
    group.push({ ...b, column, columns: 1 });
    groupEnd = Math.max(groupEnd, b.to);
  }
  close();
  return out;
}

/** Moves an event by the distance between two days, including its end. */
export function shiftEvent(event: CalendarEvent, from: Date, to: Date): CalendarEvent {
  const days = differenceInCalendarDays(to, from);
  if (days === 0) return event;
  return {
    ...event,
    date: addDays(toLocalDate(event.date), days),
    endDate: event.endDate && addDays(toLocalDate(event.endDate), days),
  };
}

export const toTime = (value: number) => {
  const minutes = Math.min(24 * 60 - 1, Math.max(0, Math.round(value * 4) * 15));
  return `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
};

export const timeRange = (event: CalendarEvent) =>
  event.isAllDay || !event.time ? "Ganztägig" : event.endTime ? `${event.time}–${event.endTime}` : event.time;
