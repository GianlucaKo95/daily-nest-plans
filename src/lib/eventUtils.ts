import { CalendarEvent } from "@/types/planner";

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
