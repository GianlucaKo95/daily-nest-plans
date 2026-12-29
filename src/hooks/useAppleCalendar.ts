import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { addMonths, endOfMonth, format, startOfMonth } from "date-fns";
import { toast } from "sonner";
import type { AppleEvent, AppleStatus } from "@/types/apple";
import type { CalendarEvent } from "@/types/planner";
import { api, messageOf } from "@/lib/api";
import { applePatch, fromApple, toApple } from "@/lib/appleEvents";
import { useVisiblePolling } from "./useVisiblePolling";

const EVERY = 60_000;
const CACHE = "family-planner-apple";

interface Snapshot { familyId: string; status: AppleStatus; events: AppleEvent[] }

/** Last known state, so the calendar is there at once and without a connection. */
function readCache(familyId: string | null): Snapshot | null {
  try {
    const stored = JSON.parse(localStorage.getItem(CACHE) ?? "null") as Snapshot | null;
    return stored && stored.familyId === familyId ? stored : null;
  } catch {
    return null;
  }
}

const day = (d: Date) => format(d, "yyyy-MM-dd");

/**
 * Events from iCloud. They stay in iCloud and are not copied into the family's
 * own data, so there is only one version of each of them.
 */
export function useAppleCalendar(familyId: string | null, connected: boolean, onStale: () => void) {
  const enabled = connected && !!familyId;
  const [snapshot, setSnapshot] = useState(() => readCache(familyId));
  const [override, setOverride] = useState<((list: CalendarEvent[]) => CalendarEvent[]) | null>(null); // change on its way to iCloud
  const [range, setRange] = useState(() => ({ from: day(startOfMonth(addMonths(new Date(), -1))), to: day(endOfMonth(addMonths(new Date(), 3))) }));
  const [error, setError] = useState<string | null>(null);
  const round = useRef(0);

  useEffect(() => { setSnapshot(readCache(familyId)); }, [familyId]);

  const load = useCallback(async () => {
    if (!enabled) return;
    const mine = ++round.current;
    try {
      const status = await api<AppleStatus>(familyId, "GET", "/apple");
      const { events } = await api<{ events: AppleEvent[] }>(familyId, "GET", `/apple/events?from=${range.from}&to=${range.to}`);
      if (mine !== round.current) return; // a newer request is on its way
      const next = { familyId, status, events };
      setSnapshot(next);
      setError(null);
      try { localStorage.setItem(CACHE, JSON.stringify(next)); } catch { /* storage full, works without */ }
    } catch (e) {
      if (mine !== round.current) return;
      setError(messageOf(e));
      if (e instanceof Error && "status" in e && e.status === 409) onStale(); // disconnected on another device
    }
  }, [enabled, familyId, range, onStale]);

  useVisiblePolling(load, EVERY, enabled);
  useEffect(() => { load(); }, [load]);

  /** Loads more months once somebody looks at them. */
  const show = useCallback((date: Date) => {
    const from = day(startOfMonth(addMonths(date, -1)));
    const to = day(endOfMonth(addMonths(date, 1)));
    setRange((r) => (from >= r.from && to <= r.to ? r : { from: from < r.from ? from : r.from, to: to > r.to ? to : r.to }));
  }, []);

  const status = enabled ? snapshot?.status ?? null : null;
  const events = useMemo(() => {
    if (!enabled || !snapshot) return [];
    const list = snapshot.events.map((e) => fromApple(e, snapshot.status.calendars));
    return override ? override(list) : list;
  }, [enabled, snapshot, override]);

  /** Shows the change at once, sends it and then takes over what iCloud made of it. */
  const send = useCallback(async (
    preview: (list: CalendarEvent[]) => CalendarEvent[], method: string, body: unknown
  ): Promise<boolean> => {
    if (!familyId) return false;
    round.current++; // answers from before the change no longer count
    setOverride(() => preview);
    let ok = true;
    try {
      await api(familyId, method, "/apple/events", body);
    } catch (e) {
      ok = false;
      toast.error("Der Apple-Kalender wurde nicht geändert", { description: messageOf(e) });
    }
    await load();
    setOverride(null);
    return ok;
  }, [familyId, load]);

  const create = useCallback((event: CalendarEvent) =>
    send((list) => [...list, event], "POST", { ...toApple(event), calendar: event.apple?.calendar }), [send]);

  const update = useCallback((before: CalendarEvent, after: CalendarEvent) => {
    const patch = applePatch(before, after);
    if (Object.keys(patch).length === 0) return Promise.resolve(true);
    if (before.apple?.series && patch.day) {
      toast("Tag und Uhrzeit einer Serie änderst du in der Kalender-App");
      return Promise.resolve(false);
    }
    return send((list) => list.map((e) => (e.id === after.id ? after : e)), "PATCH", { ref: before.apple!.ref, ...patch });
  }, [send]);

  const remove = useCallback((event: CalendarEvent, onlyThisDay = false) => {
    const { ref, occurrence } = event.apple!;
    return send(
      (list) => list.filter((e) => (onlyThisDay ? e.id !== event.id : e.apple?.ref !== ref)),
      "DELETE", { ref, ...(onlyThisDay && { occurrence }) }
    );
  }, [send]);

  return useMemo(
    () => ({ enabled, status, events, error, load, show, create, update, remove }),
    [enabled, status, events, error, load, show, create, update, remove]
  );
}

export type AppleCalendar = ReturnType<typeof useAppleCalendar>;
