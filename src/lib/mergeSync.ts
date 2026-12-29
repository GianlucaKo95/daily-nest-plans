/**
 * Three-way merge for the family blobs in Supabase.
 *
 * Every table holds one JSON value per family. Writing that value blindly
 * throws away whatever somebody else saved in the meantime, so each device
 * remembers the last server value it saw (`base`) and only applies what it
 * changed itself on top of the current server value (`remote`).
 */
type Obj = Record<string, unknown>;

const isObj = (v: unknown): v is Obj =>
  typeof v === "object" && v !== null && !Array.isArray(v) && !(v instanceof Date);

/** Compares the way the values look in the database, so Date === ISO string. */
export const same = (a: unknown, b: unknown) => stable(a) === stable(b);

function stable(v: unknown): string {
  if (v === undefined) return "undefined";
  if (v instanceof Date) return JSON.stringify(v);
  if (Array.isArray(v)) return `[${v.map(stable).join(",")}]`;
  if (isObj(v)) {
    return `{${Object.keys(v)
      .filter((k) => v[k] !== undefined)
      .sort()
      .map((k) => `${k}:${stable(v[k])}`)
      .join(",")}}`;
  }
  return JSON.stringify(v);
}

function keyOf(item: unknown): string | null {
  if (!isObj(item)) return null;
  if (typeof item.id === "string") return item.id;
  if (item.date !== undefined && typeof item.childId === "string") {
    return `${stable(item.date)}|${item.childId}`; // star history
  }
  return null;
}

const isKeyedList = (v: unknown): v is unknown[] =>
  Array.isArray(v) && v.every((i) => keyOf(i) !== null);

export function merge<T>(base: T, local: T, remote: T): T {
  if (same(local, base)) return remote;
  if (same(remote, base) || same(local, remote)) return local;

  if (isKeyedList(base) && isKeyedList(local) && isKeyedList(remote)) {
    return mergeLists(base, local, remote) as T;
  }
  if (isObj(local) && isObj(remote)) {
    return mergeObjects(isObj(base) ? base : {}, local, remote) as T;
  }
  return local; // both changed the same plain value: the latest writer wins
}

function mergeObjects(base: Obj, local: Obj, remote: Obj): Obj {
  const out: Obj = {};
  for (const k of new Set([...Object.keys(remote), ...Object.keys(local)])) {
    const v = merge(base[k], local[k], remote[k]);
    if (v !== undefined) out[k] = v;
  }
  return out;
}

function mergeLists(base: unknown[], local: unknown[], remote: unknown[]): unknown[] {
  const index = (list: unknown[]) => new Map(list.map((i) => [keyOf(i)!, i]));
  const b = index(base);
  const l = index(local);
  const r = index(remote);

  const out: unknown[] = [];
  for (const [k, rItem] of r) {
    const bItem = b.get(k);
    const lItem = l.get(k);
    if (lItem !== undefined) out.push(bItem === undefined ? lItem : merge(bItem, lItem, rItem));
    // Deleted here: only drop it if nobody edited it since
    else if (bItem === undefined || !same(bItem, rItem)) out.push(rItem);
  }

  const missing = [...l].filter(([k]) => !r.has(k));
  const added = missing.filter(([k, i]) => {
    const bItem = b.get(k);
    return bItem === undefined || !same(bItem, i); // new here, or edited here while deleted there
  });
  // Keep new entries at the end of the list they were added to
  const firstKept = [...l.keys()].findIndex((k) => r.has(k));
  const order = [...l.keys()];
  const front = added.filter(([k]) => firstKept >= 0 && order.indexOf(k) < firstKept);
  const back = added.filter((a) => !front.includes(a));
  return [...front.map(([, i]) => i), ...out, ...back.map(([, i]) => i)];
}
