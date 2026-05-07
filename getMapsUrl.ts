import { CalendarEvent } from "@/types/planner";
import { addDays, addWeeks, addMonths, addYears, isBefore, isAfter, isSameDay, startOfDay } from "date-fns";

// Parse date strings safely in local timezone (avoids UTC midnight → previous day bug in EU timezones)
function parseLocalDate(dateInput: string | Date): Date {
  if (dateInput instanceof Date) return dateInput;
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateInput)) {
    const [y, m, d] = dateInput.split("-").map(Number);
    return new Date(y, m - 1, d);
  }
  return new Date(dateInput);
}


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
 * taking recurrence, multi-day spans, and overnight events into account.
 * Single source of truth — used by DashboardTab, CalendarTab, WeeklyView.
 */
export function eventOccursOnDate(event: CalendarEvent, checkDate: Date): boolean {
  const eventStartDate = startOfDay(parseLocalDate(event.date));
  const targetDate = startOfDay(checkDate);

  // Determine effective end date (handles multi-day and overnight events)
  const eventEndDate = event.endDate
    ? startOfDay(parseLocalDate(event.endDate))
    : (!event.isAllDay && event.time && event.endTime && event.endTime < event.time)
      ? startOfDay(addDays(new Date(event.date), 1)) // overnight
      : eventStartDate;

  const spanDays = Math.round(
    (eventEndDate.getTime() - eventStartDate.getTime()) / (1000 * 60 * 60 * 24)
  );

  const isInRange = (start: Date): boolean => {
    const end = addDays(start, spanDays);
    return (isSameDay(targetDate, start) || isAfter(targetDate, start)) &&
           (isSameDay(targetDate, end) || isBefore(targetDate, end));
  };

  if (isInRange(eventStartDate)) return true;
  if (event.recurrence === "none") return false;

  const maxDate = addYears(eventStartDate, 2);
  if (isAfter(targetDate, maxDate)) return false;

  const addFn: Record<string, (d: Date) => Date> = {
    daily:   (d) => addDays(d, 1),
    weekly:  (d) => addWeeks(d, 1),
    monthly: (d) => addMonths(d, 1),
    yearly:  (d) => addYears(d, 1),
  };

  let current = eventStartDate;
  while (isBefore(current, addDays(targetDate, 1))) {
    if (isInRange(current)) return true;
    current = addFn[event.recurrence](current);
    if (isAfter(current, maxDate)) break;
  }
  return false;
}
