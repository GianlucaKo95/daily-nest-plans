import { describe, expect, it } from "vitest";
import { merge } from "@/lib/mergeSync";
import { eventOccursOnDate, getEventDisplayTitle, hoursOnDay, placeBlocks } from "@/lib/eventUtils";
import { bankTaskStars, closeDay, starBalance } from "@/lib/stars";
import { getShoppingEmoji } from "@/lib/shoppingEmoji";
import { detectCategory } from "@/lib/shoppingCategory";
import type { CalendarEvent, ChildTask, Routine } from "@/types/planner";

const item = (id: string, extra = {}) => ({ id, name: id, ...extra });
const ids = (list: { id: string }[]) => list.map((i) => i.id);

describe("merge", () => {
  const base = [item("milch"), item("brot")];

  it("keeps additions from both sides", () => {
    expect(ids(merge(base, [item("eier"), ...base], [...base, item("tee")]))).toEqual(["eier", "milch", "brot", "tee"]);
  });
  it("applies a deletion on one side and an addition on the other", () => {
    expect(ids(merge(base, [item("brot")], [...base, item("tee")]))).toEqual(["brot", "tee"]);
    expect(ids(merge(base, [...base, item("tee")], [item("brot")]))).toEqual(["brot", "tee"]);
  });
  it("combines edits to different fields of one entry", () => {
    const [milk] = merge(base, [item("milch", { quantity: 2 }), item("brot")], [item("milch", { assignedTo: "a" }), item("brot")]);
    expect(milk).toEqual({ id: "milch", name: "milch", quantity: 2, assignedTo: "a" });
  });
  it("never drops an entry that somebody edited meanwhile", () => {
    expect(ids(merge(base, [item("brot")], [item("milch", { quantity: 3 }), item("brot")]))).toEqual(["milch", "brot"]);
  });
  it("treats dates and their ISO strings as equal", () => {
    const d = new Date("2026-12-29T00:00:00.000Z");
    const remote = [{ id: "a", date: d.toISOString() as unknown as Date }, { id: "b", date: d }];
    expect(ids(merge([{ id: "a", date: d }], [{ id: "a", date: d }], remote))).toEqual(["a", "b"]);
  });
  it("merges settings by field and star history by day and child", () => {
    expect(merge<object>({ n: 1, p: 1 }, { n: 2, p: 1 }, { n: 1, p: 5 })).toEqual({ n: 2, p: 5 });
    const h = (date: string, childId: string) => ({ date, childId, morningCompleted: 1 });
    expect(merge([h("1", "a")], [h("1", "a"), h("2", "a")], [h("1", "a"), h("2", "b")])).toHaveLength(3);
  });
});

const event = (e: Partial<CalendarEvent>): CalendarEvent => ({
  id: "e", title: "Turnen", date: new Date(2020, 0, 31), assignedTo: [], recurrence: "none", isAllDay: true, ...e,
});

describe("events", () => {
  it("shows recurring events longer than two years", () => {
    expect(eventOccursOnDate(event({ recurrence: "yearly" }), new Date(2031, 0, 31))).toBe(true);
    expect(eventOccursOnDate(event({ recurrence: "weekly" }), new Date(2026, 0, 30))).toBe(true);
    expect(eventOccursOnDate(event({ recurrence: "weekly" }), new Date(2026, 0, 31))).toBe(false);
  });
  it("moves the 31st to the last day of short months", () => {
    expect(eventOccursOnDate(event({ recurrence: "monthly" }), new Date(2026, 1, 28))).toBe(true);
    expect(eventOccursOnDate(event({ recurrence: "monthly" }), new Date(2026, 2, 28))).toBe(false);
  });
  it("reads date-only strings as local days", () => {
    const holiday = event({ date: "2026-12-25" as unknown as Date, endDate: "2026-12-26" as unknown as Date });
    expect([24, 25, 26, 27].map((d) => eventOccursOnDate(holiday, new Date(2026, 11, d)))).toEqual([false, true, true, false]);
  });
  it("splits an overnight event over both days", () => {
    const party = event({ isAllDay: false, time: "20:00", endTime: "01:30", date: new Date(2026, 11, 31) });
    expect(hoursOnDay(party, new Date(2026, 11, 31))).toEqual({ from: 20, to: 24 });
    expect(hoursOnDay(party, new Date(2027, 0, 1))).toEqual({ from: 0, to: 1.5 });
  });
  it("names birthdays with the age", () => {
    expect(getEventDisplayTitle(event({ title: "Oma Inge", eventType: "birthday", birthYear: 1954 }), 2026)).toBe("Oma Inge wird 72");
  });
  it("places overlapping blocks side by side", () => {
    const p = placeBlocks([{ item: "a", from: 9, to: 11 }, { item: "b", from: 10, to: 12 }, { item: "c", from: 12, to: 13 }]);
    expect(p.map((x) => [x.item, x.column, x.columns])).toEqual([["a", 0, 2], ["b", 1, 2], ["c", 0, 1]]);
  });
});

describe("stars", () => {
  const routine = (completed: boolean): Routine =>
    ({ id: "r", title: "Zähne putzen", completed, createdAt: new Date(), assignedTo: "mia", routineTime: "morning" });
  const task: ChildTask = { id: "t", title: "Tisch decken", completed: true, createdAt: new Date(), assignedTo: "mia", earnsStar: true };
  const none = { routines: [], tasks: [], redemptions: [] };

  it("keeps task stars after the task is cleared and the day is closed", () => {
    const before = starBalance("mia", "2026-12-29", { ...none, history: [], routines: [routine(true)], tasks: [task] });
    const banked = bankTaskStars([], "2026-12-29", [task]);
    const closed = closeDay(banked, "2026-12-29", [{ id: "mia", name: "Mia", color: "", isChild: true }], [routine(true)]);
    expect(before.available).toBe(2);
    expect(starBalance("mia", "2026-12-29", { ...none, history: banked, routines: [routine(true)] }).available).toBe(2);
    expect(starBalance("mia", "2026-12-30", { ...none, history: closed }).available).toBe(2);
  });
});

describe("shopping", () => {
  it.each([
    ["Tomaten", "🍅"], ["Äpfel", "🍎"], ["Apfelsaft", "🧃"], ["Tomatensaft", "🧃"], ["Reis", "🍚"], ["Milchreis", "🍮"],
    ["Eier", "🥚"], ["Kräutertee", "🍵"], ["Butter", "🧈"], ["Kartoffeln", "🥔"], ["Waschmittel", "🧴"], ["Brot", "🍞"], ["Joghurt", "🥛"], ["Eis", "🍦"], ["Bananen", "🍌"], ["Käse", "🧀"],
  ])("%s → %s", (name, emoji) => expect(getShoppingEmoji(name)).toBe(emoji));
  it.each([
    ["Tomaten", "Obst & Gemüse"], ["Äpfel", "Obst & Gemüse"], ["Apfelsaft", "Getränke"], ["Reis", "Pasta, Reis & Körner"],
    ["Käse", "Milch & Käse"], ["Butter", "Milch & Käse"], ["Brot", "Brot & Backwaren"], ["Hackfleisch", "Fleisch & Fisch"], ["Glühbirne", "Haushalt & Reinigung"], ["Xyz", "Sonstiges"],
  ])("%s → %s", (name, category) => expect(detectCategory(name)).toBe(category));
});
