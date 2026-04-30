import { CalendarEvent } from "@/types/planner";
import { addDays, addWeeks, addMonths, addYears, isBefore, isAfter, isSameDay, startOfDay } from "date-fns";


/**
 * Returns the display title for an event, including birthday age if applicable.
 * For birthday events with a birthYear, shows "🎂 Title (wird X)" for the given display year.
 */
export function getEventDisplayTitle(event: CalendarEvent, displayYear?: number): string {
  if (event.eventType === "birthday") {
    const year = displayYear ?? new Date().getFullYear();
    const age = event.birthYear ? year - event.birthYear : null;
    const ageText = age !== null && age > 0 ? ` (wird ${age})` : "";
    return `🎂 ${event.title}${ageText}`;
  }
  return event.title;
}

/**
 * Returns true if a CalendarEvent occurs on the given date,
 * taking recurrence and multi-day spans into account.
 * Single source of truth — used by DashboardTab, CalendarTab, WeeklyView.
 */
export function eventOccursOnDate(event: CalendarEvent, checkDate: Date): boolean {
  const eventDate = startOfDay(new Date(event.date));
  const targetDate = startOfDay(checkDate);

  if (isBefore(targetDate, eventDate)) return false;
  if (isSameDay(eventDate, targetDate)) return true;
  if (event.recurrence === "none") return false;

  const maxDate = addYears(eventDate, 2);
  if (isAfter(targetDate, maxDate)) return false;

  const addFn: Record<string, (d: Date) => Date> = {
    daily:   (d) => addDays(d, 1),
    weekly:  (d) => addWeeks(d, 1),
    monthly: (d) => addMonths(d, 1),
    yearly:  (d) => addYears(d, 1),
  };

  let current = eventDate;
  while (isBefore(current, targetDate) || isSameDay(current, targetDate)) {
    if (isSameDay(current, targetDate)) return true;
    current = addFn[event.recurrence](current);
    if (isAfter(current, maxDate)) break;
  }
  return false;
}
