/** Translates between iCalendar objects and the events of the app. */
import ICAL from "ical.js";
import type { AppleEvent, AppleEventInput, AppleReminder } from "../src/types/apple";

const ZONE = "Europe/Berlin";
const PEOPLE = "x-familienplaner-people";
const NOBODY = "-"; // several people are separated by spaces, servers escape commas in unknown fields
const PRIVATE = "x-familienplaner-private";

const BERLIN = new ICAL.Component(ICAL.parse([
  "BEGIN:VTIMEZONE", `TZID:${ZONE}`,
  "BEGIN:DAYLIGHT", "TZOFFSETFROM:+0100", "TZOFFSETTO:+0200", "TZNAME:CEST", "DTSTART:19700329T020000", "RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU", "END:DAYLIGHT",
  "BEGIN:STANDARD", "TZOFFSETFROM:+0200", "TZOFFSETTO:+0100", "TZNAME:CET", "DTSTART:19701025T030000", "RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU", "END:STANDARD",
  "END:VTIMEZONE",
].join("\r\n")));
const berlinZone = new ICAL.Timezone(BERLIN);

const REMINDERS: Record<AppleReminder, number> = { "5min": 5, "15min": 15, "30min": 30, "1h": 60, "2h": 120, "1d": 1440 };

const wall = new Intl.DateTimeFormat("sv-SE", { timeZone: ZONE, dateStyle: "short", timeStyle: "short" });

/** Date and time on a clock in Germany. All-day values have no time. */
function local(t: ICAL.Time): { day: string; time?: string } {
  if (t.isDate) return { day: t.toString().slice(0, 10) };
  // Without a zone the value means the clock on the wall already
  if (t.zone === ICAL.Timezone.localTimezone) return { day: t.toString().slice(0, 10), time: t.toString().slice(11, 16) };
  const [day, time] = wall.format(t.toJSDate()).split(" ");
  return { day, time };
}

const shiftDay = (day: string, by: number) => {
  const d = new Date(`${day}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + by);
  return d.toISOString().slice(0, 10);
};

function toTime(day: string, time?: string): ICAL.Time {
  const [year, month, date] = day.split("-").map(Number);
  if (!time) return new ICAL.Time({ year, month, day: date, isDate: true }, ICAL.Timezone.localTimezone);
  const [hour, minute] = time.split(":").map(Number);
  return new ICAL.Time({ year, month, day: date, hour, minute, second: 0, isDate: false }, berlinZone);
}

function parse(ics: string) {
  const root = new ICAL.Component(ICAL.parse(ics));
  for (const zone of root.getAllSubcomponents("vtimezone")) {
    const tzid = zone.getFirstPropertyValue("tzid");
    if (tzid && !ICAL.TimezoneService.has(String(tzid))) ICAL.TimezoneService.register(new ICAL.Timezone(zone), String(tzid));
  }
  const all = root.getAllSubcomponents("vevent");
  const exceptions = all.filter((v) => v.hasProperty("recurrence-id"));
  const master = all.find((v) => !v.hasProperty("recurrence-id")) ?? null;
  return { root, all, master, exceptions };
}

const value = (v: ICAL.Component, name: string) => {
  const raw = v.getFirstPropertyValue(name);
  return raw == null || raw === "" ? undefined : String(raw);
};

function reminderOf(v: ICAL.Component): AppleReminder | undefined {
  for (const alarm of v.getAllSubcomponents("valarm")) {
    const trigger = alarm.getFirstPropertyValue("trigger");
    if (!(trigger instanceof ICAL.Duration)) continue;
    const minutes = -trigger.toSeconds() / 60;
    const known = (Object.keys(REMINDERS) as AppleReminder[]).find((k) => REMINDERS[k] === minutes);
    if (known) return known;
  }
  return undefined;
}

function describe(v: ICAL.Component, start: ICAL.Time, end: ICAL.Time, ref: string, calendar: string): AppleEvent {
  const from = local(start);
  const to = local(end);
  const allDay = start.isDate;
  // iCalendar ends all-day events on the day after, and at midnight means the day before for people
  let endDay = to.day;
  if (allDay && endDay > from.day) endDay = shiftDay(endDay, -1);
  const geo = /geo:(-?[\d.]+),(-?[\d.]+)/.exec(value(v, "x-apple-structured-location") ?? "");
  const people = value(v, PEOPLE);
  return {
    ref, calendar,
    title: value(v, "summary") ?? "Ohne Titel",
    day: from.day, time: from.time,
    endDay, endTime: allDay ? undefined : to.time,
    location: value(v, "location")?.replace(/\n+/g, ", "),
    lat: geo ? Number(geo[1]) : undefined, lng: geo ? Number(geo[2]) : undefined,
    people: people === undefined ? undefined : people.split(" ").filter((p) => p && p !== NOBODY),
    isPrivate: value(v, PRIVATE) === "1" || undefined,
    reminder: reminderOf(v),
  };
}

/** All occurrences between two days, both included. */
export function expand(ics: string, ref: string, calendar: string, fromDay: string, toDay: string): AppleEvent[] {
  const { master, exceptions } = parse(ics);
  const out: AppleEvent[] = [];
  const add = (e: AppleEvent) => { if (e.day <= toDay && e.endDay >= fromDay) out.push(e); };

  if (!master) {
    for (const v of exceptions) {
      const e = new ICAL.Event(v);
      add({ ...describe(v, e.startDate, e.endDate, ref, calendar), series: true });
    }
    return out;
  }
  const event = new ICAL.Event(master, { exceptions });
  if (!event.isRecurring()) {
    add(describe(master, event.startDate, event.endDate, ref, calendar));
    return out;
  }
  const iterator = event.iterator();
  for (let i = 0; i < 20_000; i++) {
    const next = iterator.next();
    if (!next || local(next).day > shiftDay(toDay, 1)) break;
    const { item, startDate, endDate, recurrenceId } = event.getOccurrenceDetails(next);
    add({ ...describe(item.component, startDate, endDate, ref, calendar), series: true, since: event.startDate.year, occurrence: recurrenceId.toString() });
  }
  return out;
}

function setText(v: ICAL.Component, name: string, text: string | undefined) {
  if (text) v.updatePropertyWithValue(name, text);
  else v.removeAllProperties(name);
}

function setReminder(v: ICAL.Component, reminder: AppleReminder | undefined) {
  v.removeAllSubcomponents("valarm");
  if (!reminder) return;
  const alarm = new ICAL.Component("valarm");
  alarm.updatePropertyWithValue("action", "DISPLAY");
  alarm.updatePropertyWithValue("description", "Erinnerung");
  alarm.updatePropertyWithValue("trigger", ICAL.Duration.fromSeconds(-REMINDERS[reminder] * 60));
  v.addSubcomponent(alarm);
}

/** Writes the given fields and leaves everything else (notes, guests, links) as it is. */
function apply(v: ICAL.Component, input: Partial<AppleEventInput>) {
  if ("title" in input) setText(v, "summary", input.title);
  if ("location" in input) {
    setText(v, "location", input.location);
    v.removeAllProperties("x-apple-structured-location"); // would still show the old place on the map
    v.removeAllProperties("geo");
    if (input.location && input.lat !== undefined && input.lng !== undefined) {
      const place = new ICAL.Property("x-apple-structured-location");
      place.resetType("uri");
      place.setValue(`geo:${input.lat},${input.lng}`);
      place.setParameter("x-title", input.location);
      place.setParameter("x-apple-radius", "100");
      v.addProperty(place);
    }
  }
  if ("people" in input) {
    // Nobody is information too, it keeps the people of the calendar from being filled in
    v.updatePropertyWithValue(PEOPLE, input.people?.length ? input.people.join(" ") : NOBODY);
  }
  if ("isPrivate" in input) setText(v, PRIVATE, input.isPrivate ? "1" : undefined);
  if ("reminder" in input) setReminder(v, input.reminder);
  if (input.day && input.endDay) {
    const event = new ICAL.Event(v);
    event.startDate = toTime(input.day, input.time);
    event.endDate = input.time
      ? toTime(input.endDay, input.endTime ?? input.time)
      : toTime(shiftDay(input.endDay, 1));
  }
}

function touch(v: ICAL.Component) {
  const now = ICAL.Time.fromJSDate(new Date(), true);
  v.updatePropertyWithValue("dtstamp", now);
  v.updatePropertyWithValue("last-modified", now);
  v.updatePropertyWithValue("sequence", (Number(v.getFirstPropertyValue("sequence")) || 0) + 1);
}

function ensureZone(root: ICAL.Component) {
  const has = root.getAllSubcomponents("vtimezone").some((z) => z.getFirstPropertyValue("tzid") === ZONE);
  if (!has) root.addSubcomponent(new ICAL.Component(ICAL.parse(BERLIN.toString())));
}

export function create(uid: string, input: AppleEventInput): string {
  const root = new ICAL.Component("vcalendar");
  root.updatePropertyWithValue("version", "2.0");
  root.updatePropertyWithValue("prodid", "-//KoeVen//Familienplaner//DE");
  if (input.time) ensureZone(root);
  const v = new ICAL.Component("vevent");
  v.updatePropertyWithValue("uid", uid);
  apply(v, input);
  if (input.recurrence && input.recurrence !== "none") {
    v.updatePropertyWithValue("rrule", ICAL.Recur.fromString(`FREQ=${input.recurrence.toUpperCase()}`));
  }
  touch(v);
  root.addSubcomponent(v);
  return root.toString();
}

/** Looks at the events only: time zones carry repeat rules of their own. */
export const isSeries = (ics: string) =>
  parse(ics).all.some((v) => ["rrule", "rdate", "recurrence-id"].some((p) => v.hasProperty(p)));

export function update(ics: string, input: Partial<AppleEventInput>): string {
  const { root, all } = parse(ics);
  for (const v of all) {
    apply(v, input);
    touch(v);
  }
  if (input.time) ensureZone(root);
  return root.toString();
}

/** Takes one day out of a series. Returns null if there is no such day. */
export function dropOccurrence(ics: string, occurrence: string): string | null {
  const { root, master, exceptions } = parse(ics);
  if (!master) return null;
  const iterator = new ICAL.Event(master, { exceptions }).iterator();
  for (let i = 0; i < 20_000; i++) {
    const next = iterator.next();
    if (!next || next.toString().slice(0, 10) > occurrence.slice(0, 10)) return null;
    if (next.toString() !== occurrence) continue;
    const start = master.getFirstProperty("dtstart")!;
    const exdate = new ICAL.Property("exdate");
    if (next.isDate) exdate.resetType("date");
    exdate.setValue(next);
    const tzid = start.getParameter("tzid");
    if (tzid) exdate.setParameter("tzid", tzid);
    master.addProperty(exdate);
    for (const v of exceptions) {
      if (String(v.getFirstPropertyValue("recurrence-id")) === occurrence) root.removeSubcomponent(v);
    }
    touch(master);
    return root.toString();
  }
  return null;
}
