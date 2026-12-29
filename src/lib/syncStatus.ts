import { useSyncExternalStore } from "react";

/** Tables with changes that have not reached the server yet. */
const pending = new Set<string>();
const listeners = new Set<() => void>();

export function setPending(table: string, isPending: boolean) {
  if (pending.has(table) === isPending) return;
  if (isPending) pending.add(table);
  else pending.delete(table);
  listeners.forEach((l) => l());
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => { listeners.delete(l); };
};

export const useHasPendingChanges = () =>
  useSyncExternalStore(subscribe, () => pending.size > 0);
