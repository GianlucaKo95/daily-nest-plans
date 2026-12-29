import { addDays, format } from "date-fns";
import type { AppleCalendarInfo, AppleEvent, AppleEventInput, AppleReminder } from "@/types/apple";
import type { CalendarEvent } from "@/types/planner";
import { toLocalDate } from "@/lib/eventUtils";

const day = (d: Date) => format(d, "yyyy-MM-dd");
const REMINDERS: AppleReminder[] = ["5min", "15min", "30min", "1h", "2h", "1d"];

export function fromApple(e: AppleEvent, calendars: AppleCalendarInfo[]): CalendarEvent {
  return {
    id: `apple:${e.ref}#${e.occurrence ?? ""}`,
    title: e.title,
    date: toLocalDate(e.day),
    endDate: e.endDay !== e.day ? toLocalDate(e.endDay) : undefined,
    time: e.time, endTime: e.endTime, isAllDay: !e.time,
    assignedTo: e.people ?? calendars.find((c) => c.url === e.calendar)?.people ?? [],
    recurrence: "none", // the server already splits a series into its days
    eventType: "default", source: "apple",
    location: e.location, locationLat: e.lat, locationLng: e.lng,
    reminder: e.reminder, isPrivate: e.isPrivate,
    apple: { ref: e.ref, calendar: e.calendar, occurrence: e.occurrence, series: e.series },
  };
}

export function toApple(e: CalendarEvent): AppleEventInput {
  const start = toLocalDate(e.date);
  const end = e.endDate ? toLocalDate(e.endDate) : start;
  const overnight = !e.isAllDay && !!e.time && !!e.endTime && e.endTime < e.time && day(end) === day(start);
  return {
    title: e.title,
    day: day(start), endDay: day(overnight ? addDays(end, 1) : end),
    time: e.isAllDay ? undefined : e.time, endTime: e.isAllDay ? undefined : e.endTime ?? e.time,
    location: e.location, lat: e.locationLat, lng: e.locationLng,
    people: e.assignedTo, isPrivate: e.isPrivate,
    reminder: REMINDERS.find((r) => r === e.reminder),
    recurrence: e.recurrence,
  };
}

/** Only what changed, so that everything else in the event stays as Apple has it. */
export function applePatch(before: CalendarEvent, after: CalendarEvent): Partial<AppleEventInput> {
  const a = toApple(before);
  const b = toApple(after);
  const differs = (...keys: (keyof AppleEventInput)[]) => keys.some((k) => JSON.stringify(a[k]) !== JSON.stringify(b[k]));
  // Missing values would get lost in JSON, null says "remove this"
  const pick = (...keys: (keyof AppleEventInput)[]) => Object.fromEntries(keys.map((k) => [k, b[k] ?? null]));
  return {
    ...(differs("title") && pick("title")),
    ...(differs("day", "endDay", "time", "endTime") && pick("day", "endDay", "time", "endTime")),
    ...(differs("location", "lat", "lng") && pick("location", "lat", "lng")),
    ...(differs("people") && pick("people")),
    ...(differs("isPrivate") && pick("isPrivate")),
    ...(differs("reminder") && pick("reminder")),
  };
}
