import { describe, expect, it } from "vitest";
import { kidsDay, pictureFor, spokenTime, story } from "@/lib/kidsDay";
import type { CalendarEvent, FamilyMember, MealPlan } from "@/types/planner";

const day = new Date(2026, 11, 29);
const mia: FamilyMember = { id: "m", name: "Mia", color: "#000", isChild: true };
const ben: FamilyMember = { id: "b", name: "Ben", color: "#000", isChild: true };
const ev = (title: string, more: Partial<CalendarEvent>): CalendarEvent =>
  ({ id: title, title, date: day, assignedTo: ["m"], recurrence: "none", isAllDay: false, ...more });
const events = [
  ev("Schlittschuh laufen", { time: "14:00", endTime: "16:00", assignedTo: ["m", "b"] }), ev("🦖 Museum", { time: "09:30", endTime: "11:00" }),
  ev("Yoga", { time: "18:00", endTime: "19:00", assignedTo: ["x"] }), ev("Opa Karl", { isAllDay: true, eventType: "birthday", birthYear: 1948, assignedTo: [] }),
];
const meals = [{ id: "e", title: "Pfannkuchen", date: day, mealType: "dinner" }] as MealPlan[];

describe("day of a child", () => {
  it("tells the time like one tells a child", () => {
    expect([9.5, 13, 15.25, 17.75, 12.5, 8 + 1 / 6].map(spokenTime)).toEqual([
      "um halb zehn am Morgen", "um ein Uhr am Mittag", "um Viertel nach drei am Nachmittag", "um Viertel vor sechs am Nachmittag",
      "um halb eins am Mittag", "um acht Uhr 10 am Morgen",
    ]);
  });
  it("finds pictures, the one chosen by the parents first", () => {
    expect(["🦖 Zahnarzt", "Zahnarzt", "Kinderarzt", "Bei Oma", "Thomas", "Schwimmkurs", "Zähne putzen"].map((t) => pictureFor(t))).toEqual(["🦖", "🦷", "🩺", "👵", "⭐", "🏊", "🪥"]);
    expect(pictureFor("Nudeln mit Reis", "meal")).toBe("🍝");
  });
  it("shows only what concerns the child, in order", () => {
    expect(kidsDay(mia, day, events, meals, [mia, ben]).map((i) => i.title)).toEqual(["Opa Karl wird 78", "Museum", "Schlittschuh laufen", "Pfannkuchen"]);
  });
  it("reads what is still ahead", () => {
    const items = kidsDay(mia, day, events, meals, [mia, ben]);
    expect(story(mia, day, items, new Date(2026, 11, 29, 12)).map((s) => s.text)).toEqual([
      "Hallo Mia! Heute ist Dienstag.", "Opa Karl wird 78.", "Um zwei Uhr am Nachmittag: Schlittschuh laufen, zusammen mit Ben.", "Zum Abendessen gibt es Pfannkuchen.",
    ]);
    expect(story(mia, day, items, new Date(2026, 11, 29, 15)).map((s) => s.text)).toContain("Jetzt gerade: Schlittschuh laufen.");
    expect(story(mia, day, [], new Date(2026, 11, 29, 15)).at(-1)?.text).toBe("Heute hast du keine Termine mehr.");
  });
});
