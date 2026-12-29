import { useCallback } from "react";
import type { ShoppingItem, Updater } from "@/types/planner";
import { nameKey, specOf } from "@/lib/bringMerge";
import { generateUUID } from "@/lib/uuid";
import type { BringSync } from "./useBringSync";

export type NewItem = Omit<ShoppingItem, "id" | "checked">;

/** Every change to the list goes through here, so Bring! always gets the same change. */
export function useShoppingActions(items: ShoppingItem[], setItems: Updater<ShoppingItem[]>, bring: BringSync) {
  const add = useCallback((list: NewItem[]) => {
    const added: ShoppingItem[] = list.map((i) => ({
      addedAt: new Date().toISOString(), ...i, id: generateUUID(), checked: false,
    }));
    setItems((prev) => [...added, ...prev]);
    bring.push(added);
  }, [setItems, bring]);

  /** Takes entries off the list. In Bring! they move to the recently used items. */
  const remove = useCallback((ids: string[]) => {
    const gone = items.filter((i) => ids.includes(i.id));
    const left = new Set(items.filter((i) => !ids.includes(i.id) && !i.checked).map(nameKey));
    setItems((prev) => prev.filter((i) => !ids.includes(i.id)));
    // Bring! knows one entry per name, so keep it while another one here still needs it
    bring.remove(gone.filter((i) => !i.checked && !left.has(nameKey(i))));
  }, [items, setItems, bring]);

  const restore = useCallback((item: ShoppingItem) => {
    setItems((prev) => (prev.some((i) => i.id === item.id) ? prev : [{ ...item, checked: false, bring: undefined }, ...prev]));
    bring.push([item]);
  }, [setItems, bring]);

  const uncheck = useCallback((item: ShoppingItem) => {
    setItems((prev) => prev.map((i) => (i.id === item.id ? { ...i, checked: false, bring: undefined } : i)));
    bring.push([item]);
  }, [setItems, bring]);

  const update = useCallback((item: ShoppingItem) => {
    const before = items.find((i) => i.id === item.id);
    const renamed = !!before && nameKey(before) !== nameKey(item);
    const next = renamed ? { ...item, bring: undefined } : item;
    setItems((prev) => prev.map((i) => (i.id === item.id ? next : i)));
    if (!before || item.checked) return;
    if (renamed) bring.remove([before]);
    if (renamed || specOf(before) !== specOf(item)) bring.push([next]);
  }, [items, setItems, bring]);

  return { add, remove, restore, uncheck, update, setItems };
}

export type ShoppingActions = ReturnType<typeof useShoppingActions>;
