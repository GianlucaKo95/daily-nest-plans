import { addDays, set } from "date-fns";
import type { CalendarEvent } from "@/types/planner";
import { eventOccursOnDate, hoursOnDay, occurrenceStart, sortEvents } from "@/lib/eventUtils";

const at = (day: Date, hour: number) => set(day, { hours: Math.floor(hour), minutes: Math.round((hour % 1) * 60), seconds: 0, milliseconds: 0 });

export interface UpNext { event: CalendarEvent; start: Date }

/** The next event with a time, today or tomorrow. Two starting together are both returned. */
export function upNext(events: CalendarEvent[], now: Date): UpNext[] {
  for (const day of [now, addDays(now, 1)]) {
    const coming = events
      .filter((e) => !e.isAllDay && e.time && eventOccursOnDate(e, day))
      .flatMap((event) => {
        const span = hoursOnDay(event, day);
        const began = occurrenceStart(event, day);
        // An event that goes on from the day before has begun long ago
        return span && began?.toDateString() === day.toDateString() ? [{ event, start: at(day, span.from) }] : [];
      })
      .filter((x) => x.start > now)
      .sort((a, b) => a.start.getTime() - b.start.getTime());
    if (coming.length) return coming.filter((x) => x.start.getTime() === coming[0].start.getTime()).slice(0, 2);
  }
  return [];
}

export function whenText(start: Date, now: Date): string {
  const time = `${String(start.getHours()).padStart(2, "0")}:${String(start.getMinutes()).padStart(2, "0")}`;
  if (start.toDateString() !== now.toDateString()) return `Morgen um ${time}`;
  const minutes = Math.ceil((start.getTime() - now.getTime()) / 60_000);
  return minutes <= 90 ? `${time}, in ${minutes === 1 ? "1 Minute" : `${minutes} Minuten`}` : `Um ${time}`;
}

/** In the evening tomorrow matters more, unless something is still ahead today. */
export function planDay(events: CalendarEvent[], now: Date): "today" | "tomorrow" {
  if (now.getHours() < 18) return "today";
  const ahead = events.some((e) => {
    if (e.isAllDay || !e.time || !eventOccursOnDate(e, now)) return false;
    const span = hoursOnDay(e, now);
    return !!span && span.to > now.getHours() + now.getMinutes() / 60;
  });
  return ahead ? "today" : "tomorrow";
}

export const eventsOn = (events: CalendarEvent[], day: Date) => sortEvents(events.filter((e) => eventOccursOnDate(e, day)));
