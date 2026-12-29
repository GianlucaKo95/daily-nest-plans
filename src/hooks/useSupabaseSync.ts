/**
 * useSupabaseSync
 *
 * State that lives in Supabase when the user has a family and in localStorage
 * otherwise. localStorage always holds a copy, so the app starts instantly and
 * keeps working offline.
 *
 *   const [events, setEvents, ready] = useSupabaseSync("events", "family-planner-events", familyId, []);
 *
 * Saving never overwrites the row blindly: it reads the current row, merges the
 * own changes into it (see lib/mergeSync) and writes only if the row is still
 * the one it read. `ready` is true once the server value has been loaded, or
 * right away without a family.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { supabase } from "@/lib/supabase";
import { merge, same } from "@/lib/mergeSync";
import { reviveDates } from "@/lib/reviveDates";
import { setPending } from "@/lib/syncStatus";
import type { Updater } from "@/types/planner";

const SAVE_DELAY = 300;
const RETRY_DELAY = 15_000;
const CHECK_EVERY = 5 * 60_000; // a screen that is always on may miss a change while realtime reconnects
const MAX_ATTEMPTS = 6;

interface Meta<T> {
  familyId: string;
  version: string; // updated_at of `base`
  base: T; // last value seen on the server
}

function read<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    return raw === null ? null : reviveDates(JSON.parse(raw) as T);
  } catch {
    return null;
  }
}

function write(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage full or blocked: the value still lives in memory and on the server
  }
}

const time = (iso: string) => (iso ? new Date(iso).getTime() : 0);

export function useSupabaseSync<T>(
  table: string,
  lsKey: string,
  familyId: string | null,
  initialValue: T
): [T, Updater<T>, boolean] {
  const metaKey = `${lsKey}:server`;
  const initial = useRef(initialValue).current;

  const [value, setState] = useState<T>(() => read<T>(lsKey) ?? initial);
  const [readyFor, setReadyFor] = useState<string | null>(null);

  const local = useRef(value);
  const meta = useRef<Meta<T> | null>(null);
  const atStart = useRef(value); // stands in for `base` until the server answers
  const timer = useRef<ReturnType<typeof setTimeout>>();
  const saving = useRef(false);
  const flushRef = useRef<() => void>(() => {});

  const show = useCallback((next: T) => {
    local.current = next;
    setState(next);
    write(lsKey, next);
  }, [lsKey]);

  /** Takes over a server value and keeps changes that are not saved yet. */
  const accept = useCallback((fid: string, remote: T, version: string) => {
    const next = merge(meta.current?.base ?? atStart.current, local.current, remote);
    meta.current = { familyId: fid, version, base: remote };
    write(metaKey, meta.current);
    if (!same(next, local.current)) show(next);
    setPending(table, !same(next, remote));
  }, [metaKey, show, table]);

  useEffect(() => {
    if (!supabase || !familyId) return;
    const db = supabase;
    let stopped = false;

    // Changes made for another family must never end up in this one
    const stored = read<Meta<T>>(metaKey);
    meta.current = stored?.familyId === familyId ? stored : null;
    atStart.current = local.current;
    const changed = () => !same(local.current, meta.current?.base ?? atStart.current);

    const load = async () => {
      const { data, error } = await db
        .from(table)
        .select("data, updated_at")
        .eq("family_id", familyId)
        .eq("id", "singleton")
        .maybeSingle();
      if (stopped) return null;
      if (error) throw error;
      return data ? { value: reviveDates(data.data as T | null), version: String(data.updated_at) } : null;
    };

    const later = (ms: number) => {
      clearTimeout(timer.current);
      timer.current = setTimeout(() => flushRef.current(), ms);
    };

    const save = async () => {
      if (saving.current || stopped) return;
      saving.current = true;
      try {
        for (let attempt = 0; attempt < MAX_ATTEMPTS && !stopped; attempt++) {
          const row = await load();
          if (stopped) return;

          if (row && row.value !== null) accept(familyId, row.value, row.version);
          setReadyFor(familyId);
          const next = local.current;
          if (row ? same(next, row.value) : !changed()) break;

          // The version must grow even if this device's clock is behind
          const version = new Date(Math.max(Date.now(), row ? time(row.version) + 1 : 0)).toISOString();
          const write$ = row
            ? db.from(table)
                .update({ data: next, updated_at: version })
                .eq("family_id", familyId).eq("id", "singleton").eq("updated_at", row.version)
                .select("updated_at")
            : db.from(table)
                .insert({ id: "singleton", family_id: familyId, data: next, updated_at: version })
                .select("updated_at");
          const { data, error } = await write$;
          if (stopped) return;
          if (error && error.code !== "23505") throw error;
          // 23505 or no row: somebody else was faster, so merge again
          if (!error && data?.length) {
            meta.current = { familyId, version, base: next };
            write(metaKey, meta.current);
            if (same(local.current, next)) {
              setPending(table, false);
              return;
            }
          }
        }
        if (changed()) later(SAVE_DELAY);
      } catch (error) {
        console.warn(`[sync] ${table}:`, error);
        later(RETRY_DELAY);
      } finally {
        saving.current = false;
      }
    };
    flushRef.current = save;

    const pull = async () => {
      try {
        const row = await load();
        if (stopped) return;
        if (row && row.value !== null) accept(familyId, row.value, row.version);
        setReadyFor(familyId);
        if (changed()) save();
      } catch (error) {
        console.warn(`[sync] ${table}:`, error);
        later(RETRY_DELAY);
      }
    };
    pull();

    const channel = db
      .channel(`sync:${table}:${familyId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table, filter: `family_id=eq.${familyId}` },
        (payload) => {
          const row = payload.new as { data?: T; updated_at?: string } | undefined;
          if (row?.data == null || !row.updated_at) return void pull(); // too large for realtime
          // Late echo of an older save. An equal time may still carry changes from an
          // Edge Function that does not touch updated_at, and merging those is safe
          if (meta.current && time(row.updated_at) < time(meta.current.version)) return;
          accept(familyId, reviveDates(row.data), row.updated_at);
        }
      )
      .subscribe();

    // Realtime pauses while a phone sleeps, so catch up when the app is back
    const wake = () => { if (document.visibilityState === "visible") pull(); };
    window.addEventListener("online", wake);
    document.addEventListener("visibilitychange", wake);
    const check = setInterval(wake, CHECK_EVERY);

    return () => {
      stopped = true;
      saving.current = false;
      flushRef.current = () => {};
      clearTimeout(timer.current);
      clearInterval(check);
      window.removeEventListener("online", wake);
      document.removeEventListener("visibilitychange", wake);
      db.removeChannel(channel);
      setPending(table, false);
    };
  }, [table, familyId, metaKey, accept]);

  const setValue = useCallback<Updater<T>>((updater) => {
    const next = typeof updater === "function" ? (updater as (p: T) => T)(local.current) : updater;
    if (next === local.current) return;
    show(next);
    if (supabase && familyId) {
      setPending(table, true);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => flushRef.current(), SAVE_DELAY);
    }
  }, [familyId, show, table]);

  return [value, setValue, !supabase || !familyId || readyFor === familyId];
}
