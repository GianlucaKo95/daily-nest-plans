import type { ShoppingItem } from "@/types/planner";

export interface BringItem { name: string; spec: string }
export interface BringChange { op: "add" | "remove"; name: string; spec?: string }

export const nameKey = (i: { name: string }) => i.name.trim().toLowerCase();

/** The amount as Bring! shows it below the name. */
export const specOf = (i: ShoppingItem) => i.note ?? (i.quantity && i.quantity > 1 ? String(i.quantity) : "");

/** "2" is a number of pieces, "500 g" stays a note. */
export const parseAmount = (spec: string): Pick<ShoppingItem, "quantity" | "note"> =>
  /^\d{1,3}$/.test(spec) ? { quantity: Number(spec), note: undefined } : { quantity: undefined, note: spec || undefined };

/** Same id on every device, so two phones importing at once do not create two entries. */
const importedId = (name: string) => `bring-${nameKey({ name })}`;

/**
 * Compares the family's list with the one in Bring!.
 *
 * `bring` on an entry says it was seen in Bring! before. If such an entry is
 * missing there now, somebody ticked it off or deleted it in Bring!, so it goes
 * here as well. An entry without the mark is new here and has to be sent.
 */
export function mergeBring(items: ShoppingItem[], remote: BringItem[]): { items: ShoppingItem[]; send: BringChange[] } {
  const there = new Map(remote.map((r) => [nameKey(r), r]));
  const send = new Map<string, BringChange>();
  const next: ShoppingItem[] = [];

  for (const item of items) {
    const key = nameKey(item);
    const r = there.get(key);
    if (item.checked) {
      if (r) continue; // put back on the list in Bring!, the open entry follows below
      next.push(item);
      continue;
    }
    if (!r) {
      if (item.bring !== undefined) continue;
      send.set(key, { op: "add", name: item.name, spec: specOf(item) });
      next.push(item);
      continue;
    }
    const mine = specOf(item);
    if (item.bring !== undefined && item.bring !== r.spec) {
      next.push({ ...item, ...parseAmount(r.spec), bring: r.spec }); // changed in Bring!
    } else if (mine !== r.spec && (item.bring !== undefined || mine)) {
      send.set(key, { op: "add", name: item.name, spec: mine });
      next.push(item.bring === undefined ? { ...item, bring: r.spec } : item);
    } else {
      next.push(item.bring === r.spec ? item : { ...item, ...parseAmount(r.spec), bring: r.spec });
    }
  }

  const here = new Set(next.filter((i) => !i.checked).map(nameKey));
  const added = remote
    .filter((r) => !here.has(nameKey(r)))
    .map((r): ShoppingItem => ({
      id: importedId(r.name), name: r.name, checked: false, source: "manual",
      addedAt: new Date().toISOString(), ...parseAmount(r.spec), bring: r.spec,
    }));

  const unchanged = added.length === 0 && next.length === items.length && next.every((n, i) => n === items[i]);
  return { items: unchanged ? items : [...added, ...next], send: [...send.values()] };
}
