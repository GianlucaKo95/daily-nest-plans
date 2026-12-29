/**
 * useBringSync
 *
 * Keeps the shopping list and a list in Bring! the same, in both directions.
 * Changes made here go out right away. Every few seconds the list in Bring! is
 * read and merged (lib/bringMerge), so whatever is added, ticked off or deleted
 * there shows up here. All steps run one after the other.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { api, messageOf } from "@/lib/api";
import { mergeBring, specOf, type BringChange, type BringItem } from "@/lib/bringMerge";
import type { ShoppingItem, Updater } from "@/types/planner";
import { useVisiblePolling } from "./useVisiblePolling";

const EVERY = 10_000;
const UNSENT = "family-planner-bring-unsent";

/** Removals that did not reach Bring! yet. Forgetting them would bring the entries back. */
function readUnsent(familyId: string): BringChange[] {
  try {
    const stored = JSON.parse(localStorage.getItem(UNSENT) ?? "null");
    return stored?.familyId === familyId ? stored.changes : [];
  } catch {
    return [];
  }
}

export function useBringSync({ familyId, connected, ready, items, setItems, onBought }: {
  familyId: string | null; connected: boolean; ready: boolean; items: ShoppingItem[]; setItems: Updater<ShoppingItem[]>;
  onBought: (name: string) => void;
}) {
  const enabled = connected && !!familyId;
  const [error, setError] = useState<string | null>(null);
  const [paused, setPaused] = useState(false); // while the person decides what to do with entries only found here

  const current = useRef(items);
  current.current = items;
  const queue = useRef<BringChange[]>([]);
  const edits = useRef(0); // counts own changes, to notice one made while Bring! was being read
  const running = useRef<Promise<boolean> | null>(null);

  useEffect(() => { queue.current = familyId ? readUnsent(familyId) : []; }, [familyId]);
  const remember = useCallback(() => {
    if (queue.current.length) localStorage.setItem(UNSENT, JSON.stringify({ familyId, changes: queue.current }));
    else localStorage.removeItem(UNSENT);
  }, [familyId]);

  const syncRef = useRef<() => Promise<void>>(async () => {});
  const sync = useCallback(async () => {
    if (!enabled || !ready || paused || running.current) return;
    const flush = async () => {
      while (queue.current.length) {
        const batch = queue.current;
        await api(familyId, "POST", "/bring/items", { changes: batch });
        queue.current = queue.current.slice(batch.length);
        remember();
      }
    };
    const run = async () => {
      try {
        await flush();
        const before = edits.current;
        const { items: remote } = await api<{ items: BringItem[] }>(familyId, "GET", "/bring/items");
        // Changed here meanwhile: the answer is out of date, the next round will do
        if (edits.current === before) {
          const { items: merged, send } = mergeBring(current.current, remote);
          // Ticked off in Bring! means bought, the suggestions learn from it
          const left = new Set(merged.map((i) => i.id));
          current.current.filter((i) => !i.checked && !left.has(i.id)).forEach((i) => onBought(i.name));
          setItems((prev) => mergeBring(prev, remote).items);
          if (send.length) await api(familyId, "POST", "/bring/items", { changes: send });
        }
        setError(null);
        return true;
      } catch (e) {
        setError(messageOf(e));
        return false; // the next round tries again
      }
    };
    running.current = run().finally(() => { running.current = null; });
    // Something changed while Bring! was being read
    if (await running.current && queue.current.length) await syncRef.current();
  }, [enabled, ready, paused, familyId, setItems, remember, onBought]);
  syncRef.current = sync;

  useVisiblePolling(sync, EVERY, enabled && ready && !paused);

  const enqueue = useCallback((changes: BringChange[]) => {
    if (!enabled || changes.length === 0) return;
    edits.current++;
    queue.current = [...queue.current, ...changes];
    remember();
    sync();
  }, [enabled, remember, sync]);

  const push = useCallback((list: ShoppingItem[]) =>
    enqueue(list.map((i) => ({ op: "add", name: i.name, spec: specOf(i) }))), [enqueue]);
  const remove = useCallback((list: { name: string }[]) =>
    enqueue(list.map((i) => ({ op: "remove", name: i.name }))), [enqueue]);

  return useMemo(() => ({ enabled, error, push, remove, sync, setPaused }), [enabled, error, push, remove, sync]);
}

export type BringSync = ReturnType<typeof useBringSync>;
