import { addDays, format } from "date-fns";
import type { AppleCalendarInfo, AppleEvent, AppleEventInput, AppleReminder, AppleStatus } from "@/types/apple";
import type { CalendarEvent } from "@/types/planner";
import { parseBirthday } from "@/lib/birthdays";
import { toLocalDate } from "@/lib/eventUtils";

const day = (d: Date) => format(d, "yyyy-MM-dd");
const REMINDERS: AppleReminder[] = ["5min", "15min", "30min", "1h", "2h", "1d"];

/** Where new birthdays go. */
export const birthdayCalendar = (status: AppleStatus | null) => status?.calendars.find((c) => c.birthdays && !c.hidden);

// Older than any iPhone: nobody starts a series back then unless it is the day of birth
const SURELY_BIRTH = 2007;

export function fromApple(e: AppleEvent, calendars: AppleCalendarInfo[]): CalendarEvent {
  const calendar = calendars.find((c) => c.url === e.calendar);
  const birthday = calendar?.birthdays ? parseBirthday(e.title) : null;
  const birthYear = e.birthYear ?? birthday?.year ?? (e.since && e.since < SURELY_BIRTH ? e.since : undefined);
  return {
    id: `apple:${e.ref}#${e.occurrence ?? ""}`,
    title: birthday?.name ?? e.title,
    date: toLocalDate(e.day),
    endDate: e.endDay !== e.day ? toLocalDate(e.endDay) : undefined,
    time: birthday ? undefined : e.time, endTime: birthday ? undefined : e.endTime, isAllDay: !!birthday || !e.time,
    assignedTo: e.people ?? calendar?.people ?? [],
    recurrence: "none", // the server already splits a series into its days
    eventType: birthday ? "birthday" : "default", birthYear: birthday ? birthYear : undefined, source: "apple",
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
    people: e.assignedTo, isPrivate: e.isPrivate, birthYear: e.birthYear,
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
    ...(differs("birthYear") && pick("birthYear")),
    ...(differs("reminder") && pick("reminder")),
  };
}
