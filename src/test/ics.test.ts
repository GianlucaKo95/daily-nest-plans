import { describe, expect, it } from "vitest";
import { create, dropOccurrence, expand, isSeries, update } from "../../server/ics";

const input = { title: "Zahnarzt", day: "2026-12-29", time: "09:30", endDay: "2026-12-29", endTime: "10:15", people: ["mia"] };
const read = (ics: string, from: string, to = from) => expand(ics, "ref", "cal", from, to);

/** As the iPhone writes it: own time zone, notes, a day moved and a day left out. */
const TRAINING = `BEGIN:VCALENDAR
VERSION:2.0
PRODID:-//Apple Inc.//iPhone OS 19.1//EN
BEGIN:VTIMEZONE
TZID:Europe/Berlin
BEGIN:DAYLIGHT
TZOFFSETFROM:+0100
RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU
DTSTART:19810329T020000
TZNAME:MESZ
TZOFFSETTO:+0200
END:DAYLIGHT
BEGIN:STANDARD
TZOFFSETFROM:+0200
RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU
DTSTART:19961027T030000
TZNAME:MEZ
TZOFFSETTO:+0100
END:STANDARD
END:VTIMEZONE
BEGIN:VEVENT
UID:training
DTSTART;TZID=Europe/Berlin:20261013T170000
DTEND;TZID=Europe/Berlin:20261013T183000
RRULE:FREQ=WEEKLY
EXDATE;TZID=Europe/Berlin:20261103T170000
SUMMARY:Training
DESCRIPTION:Schuhe mitnehmen
LOCATION:Sporthalle\\nSchulweg 3\\, Duisburg
X-APPLE-STRUCTURED-LOCATION;VALUE=URI;X-TITLE=Sporthalle:geo:51.4,6.7
END:VEVENT
BEGIN:VEVENT
UID:training
RECURRENCE-ID;TZID=Europe/Berlin:20261110T170000
DTSTART;TZID=Europe/Berlin:20261111T180000
DTEND;TZID=Europe/Berlin:20261111T193000
SUMMARY:Training (verlegt)
END:VEVENT
END:VCALENDAR`.replace(/\n/g, "\r\n");

describe("Apple calendar objects", () => {
  it("reads back what it writes", () => {
    const [e] = read(create("u1", { ...input, reminder: "1h", isPrivate: true, location: "Praxis, Hauptstr. 1", lat: 51.43, lng: 6.76 }), "2026-12-29");
    expect(e).toMatchObject({ ...input, reminder: "1h", isPrivate: true, location: "Praxis, Hauptstr. 1", lat: 51.43, lng: 6.76 });
    expect(e.series).toBeUndefined();
    expect(isSeries(create("u1", input))).toBe(false); // although its time zone has repeat rules
  });

  it("writes all-day events with the last day included", () => {
    const ics = create("u2", { title: "Oma", day: "2026-12-30", endDay: "2027-01-02", people: [] });
    expect(ics).toContain("DTEND;VALUE=DATE:20270103");
    expect(read(ics, "2027-01-02")).toMatchObject([{ day: "2026-12-30", endDay: "2027-01-02", people: [] }]);
    expect(read(ics, "2027-01-03")).toEqual([]);
  });

  it("keeps the hour of a series across the clock change", () => {
    const ics = create("u3", { ...input, day: "2026-10-20", endDay: "2026-10-20", recurrence: "weekly" });
    expect(read(ics, "2026-10-20", "2026-10-31").map((e) => [e.day, e.time])).toEqual([["2026-10-20", "09:30"], ["2026-10-27", "09:30"]]);
    expect(isSeries(ics)).toBe(true);
  });

  it("follows moved and left out days of an iPhone series", () => {
    const days = read(TRAINING, "2026-10-26", "2026-11-18").map((e) => `${e.day} ${e.time} ${e.title}`);
    expect(days).toEqual(["2026-10-27 17:00 Training", "2026-11-11 18:00 Training (verlegt)", "2026-11-17 17:00 Training"]);
    expect(read(TRAINING, "2026-10-27")[0]).toMatchObject({ location: "Sporthalle, Schulweg 3, Duisburg", lat: 51.4, people: undefined });
  });

  it("changes only the given fields", () => {
    const ics = update(TRAINING, { people: ["ben"], reminder: "30min" });
    expect(ics).toContain("DESCRIPTION:Schuhe mitnehmen");
    expect(ics).toContain("X-APPLE-STRUCTURED-LOCATION");
    expect(read(ics, "2026-11-11")).toMatchObject([{ title: "Training (verlegt)", people: ["ben"], reminder: "30min" }]);
  });

  it("moves an event and forgets the old place on the map", () => {
    const ics = update(create("u4", { ...input, location: "A", lat: 1, lng: 2 }), { day: "2026-12-30", time: "23:00", endDay: "2026-12-31", endTime: "00:30", location: "B" });
    expect(read(ics, "2026-12-29")).toEqual([]);
    expect(read(ics, "2026-12-31")).toMatchObject([{ day: "2026-12-30", time: "23:00", endDay: "2026-12-31", endTime: "00:30", location: "B", lat: undefined }]);
  });

  it("takes one day out of a series, moved days included", () => {
    const [plain] = read(TRAINING, "2026-10-27");
    const [moved] = read(TRAINING, "2026-11-11");
    const ics = dropOccurrence(dropOccurrence(TRAINING, plain.occurrence!)!, moved.occurrence!)!;
    expect(read(ics, "2026-10-26", "2026-11-18").map((e) => e.day)).toEqual(["2026-11-17"]);
    expect(ics).toMatch(/EXDATE;TZID=Europe\/Berlin:20261027T170000/);
    expect(dropOccurrence(TRAINING, "2026-10-28T17:00:00")).toBeNull();
    const allDay = create("u5", { title: "Müll", day: "2026-12-01", endDay: "2026-12-01", people: [], recurrence: "weekly" });
    expect(read(dropOccurrence(allDay, "2026-12-08")!, "2026-12-01", "2026-12-15").map((e) => e.day)).toEqual(["2026-12-01", "2026-12-15"]);
  });
  it("keeps several people, also after a server has escaped commas", () => {
    const ics = create("u9", { ...input, people: ["a-1", "b-2"] }).replace(/(X-FAMILIENPLANER-PEOPLE:.*)/g, (l) => l.replace(/,/g, "\\,"));
    expect(expand(ics, "r", "c", "2026-01-01", "2028-01-01")[0].people).toEqual(["a-1", "b-2"]);
  });
});
