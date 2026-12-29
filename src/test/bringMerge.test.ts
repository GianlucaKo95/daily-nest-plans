import { describe, expect, it } from "vitest";
import { mergeBring } from "@/lib/bringMerge";
import type { ShoppingItem } from "@/types/planner";

const item = (name: string, extra: Partial<ShoppingItem> = {}): ShoppingItem => ({ id: name, name, checked: false, ...extra });
const names = (list: { name: string }[]) => list.map((i) => i.name);

describe("mergeBring", () => {
  it("removes what was ticked off or deleted in Bring!", () => {
    const r = mergeBring([item("Milch", { bring: "" }), item("Brot", { bring: "" })], [{ name: "Brot", spec: "" }]);
    expect(names(r.items)).toEqual(["Brot"]);
    expect(r.send).toEqual([]);
  });
  it("sends new entries instead of removing them", () => {
    const r = mergeBring([item("Eier", { quantity: 6 })], []);
    expect(names(r.items)).toEqual(["Eier"]);
    expect(r.send).toEqual([{ op: "add", name: "Eier", spec: "6" }]);
  });
  it("takes over entries from Bring! with a stable id", () => {
    const r = mergeBring([], [{ name: "Karotten", spec: "1 kg" }]);
    expect(r.items).toMatchObject([{ id: "bring-karotten", note: "1 kg", bring: "1 kg" }]);
    expect(mergeBring(r.items, [{ name: "Karotten", spec: "1 kg" }]).items).toBe(r.items);
  });
  it("marks an entry as seen, so that it can disappear later", () => {
    const seen = mergeBring([item("Milch")], [{ name: "milch", spec: "" }]).items;
    expect(seen).toMatchObject([{ id: "Milch", bring: "" }]);
    expect(mergeBring(seen, []).items).toEqual([]);
  });
  it("passes changed amounts on in both directions", () => {
    expect(mergeBring([item("Äpfel", { quantity: 4, bring: "2" })], [{ name: "Äpfel", spec: "2" }]).send).toEqual([{ op: "add", name: "Äpfel", spec: "4" }]);
    expect(mergeBring([item("Äpfel", { quantity: 2, bring: "2" })], [{ name: "Äpfel", spec: "1 kg" }]).items).toMatchObject([{ note: "1 kg", quantity: undefined, bring: "1 kg" }]);
  });
  it("reopens a finished entry that is back on the list in Bring!", () => {
    const r = mergeBring([item("Kaffee", { checked: true })], [{ name: "Kaffee", spec: "" }]);
    expect(r.items).toMatchObject([{ name: "Kaffee", checked: false }]);
  });
});
