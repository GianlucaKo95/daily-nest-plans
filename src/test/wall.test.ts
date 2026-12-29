import { describe, expect, it } from "vitest";
import { planDay, upNext, whenText } from "@/lib/upNext";
import { isNight } from "@/lib/wall";
import type { CalendarEvent } from "@/types/planner";

const ev = (title: string, date: Date, time: string, endTime: string, more: Partial<CalendarEvent> = {}): CalendarEvent =>
  ({ id: title, title, date, time, endTime, assignedTo: [], recurrence: "none", isAllDay: false, ...more });
const day = new Date(2026, 11, 29), next = new Date(2026, 11, 30);
const at = (h: number, m = 0) => new Date(2026, 11, 29, h, m);

describe("wall display", () => {
  const list = [ev("Zahnarzt", day, "09:30", "10:15"), ev("Yoga", day, "18:30", "19:30"), ev("Lesen", day, "18:30", "19:00"), ev("Schule", next, "08:00", "12:00")];
  it("finds what comes next, also tomorrow", () => {
    expect(upNext(list, at(8)).map((n) => n.event.title)).toEqual(["Zahnarzt"]);
    expect(upNext(list, at(9, 30)).map((n) => n.event.title).sort()).toEqual(["Lesen", "Yoga"]);
    expect(upNext(list, at(20)).map((n) => n.event.title)).toEqual(["Schule"]);
    expect(upNext([], at(8))).toEqual([]);
  });
  it("says when", () => {
    expect(whenText(at(9, 30), at(9, 5))).toBe("09:30, in 25 Minuten");
    expect(whenText(at(15), at(9))).toBe("Um 15:00");
    expect(whenText(new Date(2026, 11, 30, 8), at(20))).toBe("Morgen um 08:00");
  });
  it("turns to tomorrow in the evening once today is over", () => {
    expect(planDay(list, at(17))).toBe("today");
    expect(planDay(list, at(19))).toBe("today");
    expect(planDay(list, at(19, 45))).toBe("tomorrow");
  });
  it("knows the night across midnight", () => {
    const wall = { pin: "1234", night: true, nightFrom: "22:00", nightTo: "06:00" };
    expect([21, 22, 2, 6].map((h) => isNight(wall, at(h)))).toEqual([false, true, true, false]);
    expect(isNight({ ...wall, nightFrom: "13:00", nightTo: "15:00" }, at(14))).toBe(true);
    expect(isNight({ ...wall, night: false }, at(23))).toBe(false);
  });
});
