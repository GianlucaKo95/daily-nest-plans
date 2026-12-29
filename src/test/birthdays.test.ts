import { describe, expect, it } from "vitest";
import { applePatch, fromApple } from "@/lib/appleEvents";
import { parseBirthday, samePerson } from "@/lib/birthdays";
import { getEventDisplayTitle } from "@/lib/eventUtils";
import type { AppleCalendarInfo, AppleEvent } from "@/types/apple";

const calendars: AppleCalendarInfo[] = [
  { url: "g", name: "Geburtstage", hidden: false, people: [], birthdays: true },
  { url: "f", name: "Familie", hidden: false, people: [], birthdays: false },
];
const entry = (over: Partial<AppleEvent> = {}): AppleEvent =>
  ({ ref: "g/1.ics", calendar: "g", title: "Oma Inge", day: "2026-12-29", endDay: "2026-12-29", series: true, since: 2023, ...over });

describe("birthdays from a calendar", () => {
  it("finds the name in the usual ways to write a birthday", () => {
    for (const title of ["Oma Inge", "Geburtstag Oma Inge", "🎂 Geburtstag von Oma Inge", "Oma Inge hat Geburtstag", "Oma Inge's Geburtstag", "Oma Inge Geb.", "Geburtstag: Oma Inge", "70. Geburtstag Oma Inge"]) {
      expect(parseBirthday(title).name).toBe("Oma Inge");
    }
    expect(parseBirthday("Oma Inge (1954)")).toEqual({ name: "Oma Inge", year: 1954 });
    expect(parseBirthday("Oma Inge *1954")).toEqual({ name: "Oma Inge", year: 1954 });
    expect(parseBirthday("Geburtstag").name).toBe("Geburtstag");
  });
  it("shows them as birthdays, other calendars stay normal", () => {
    expect(getEventDisplayTitle(fromApple(entry(), calendars), 2026)).toBe("Geburtstag Oma Inge");
    expect(getEventDisplayTitle(fromApple(entry({ since: 1954 }), calendars), 2026)).toBe("Oma Inge wird 72");
    expect(getEventDisplayTitle(fromApple(entry({ since: 1954, birthYear: 1956 }), calendars), 2026)).toBe("Oma Inge wird 70");
    expect(fromApple(entry({ calendar: "f", title: "Sport" }), calendars)).toMatchObject({ eventType: "default", title: "Sport" });
  });
  it("leaves the title in iCloud alone unless the name was changed", () => {
    const before = fromApple(entry({ title: "🎂 Oma Inge (1954)" }), calendars);
    expect(applePatch(before, { ...before, assignedTo: ["a"] })).toEqual({ people: ["a"] });
    expect(applePatch(before, { ...before, birthYear: 1955 })).toEqual({ birthYear: 1955 });
    expect(applePatch(before, { ...before, title: "Inge" })).toEqual({ title: "Inge" });
  });
  it("compares people by name", () => {
    expect(samePerson("Inge", "Oma Inge")).toBe(true);
    expect(samePerson("Oma Rosa", "Oma Inge")).toBe(false);
  });
});
