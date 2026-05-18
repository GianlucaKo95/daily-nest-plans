/**
 * useSupabaseSync
 *
 * Hybrid data hook — Supabase is the source of truth when authenticated;
 * localStorage is used as an offline fallback and always kept in sync.
 *
 * Usage (drop-in replacement for useLocalStorage):
 *   const [events, setEvents] = useSupabaseSync<CalendarEvent[]>(
 *     "events",            // Supabase table name
 *     "family-planner-events", // localStorage key
 *     familyId,           // user.id (null → localStorage only)
 *     []                  // initial value
 *   );
 */

import { useState, useEffect, useCallback, useRef } from "react";
import { supabase } from "@/lib/supabase";

// Row shape stored in every Supabase table
interface SyncRow {
  id: string; // always "singleton" – one row per family per table
  family_id: string;
  data: unknown;
  updated_at: string;
}

// Helper: revive Date objects from JSON (mirrors the existing localStorage hook)
function reviveDates<T>(obj: T): T {
  if (obj === null || obj === undefined) return obj;
  if (typeof obj === "string") {
    if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/.test(obj))
      return new Date(obj) as unknown as T;
    return obj;
  }
  if (Array.isArray(obj)) return obj.map(reviveDates) as unknown as T;
  if (typeof obj === "object") {
    const result: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(obj as Record<string, unknown>))
      result[k] = reviveDates(v);
    return result as T;
  }
  return obj;
}

function readLocalStorage<T>(lsKey: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(lsKey);
    if (raw) return reviveDates(JSON.parse(raw) as T);
  } catch {
    // ignore
  }
  return fallback;
}

function writeLocalStorage<T>(lsKey: string, value: T) {
  try {
    window.localStorage.setItem(lsKey, JSON.stringify(value));
  } catch {
    // ignore quota errors
  }
}

export function useSupabaseSync<T>(
  table: string,
  lsKey: string,
  familyId: string | null,
  initialValue: T
): [T, (updater: T | ((prev: T) => T)) => void, boolean] {
  const [value, setValueState] = useState<T>(() =>
    readLocalStorage(lsKey, initialValue)
  );
  const [syncing, setSyncing] = useState(false);

  // Keep a ref so the Realtime subscription can access latest value
  const valueRef = useRef(value);
  valueRef.current = value;

  // ── Pull from Supabase on mount / familyId change ──────────────────────
  useEffect(() => {
    if (!supabase || !familyId) return;

    let cancelled = false;
    setSyncing(true);

    (async () => {
      const { data, error } = await supabase
        .from(table)
        .select("data")
        .eq("family_id", familyId)
        .eq("id", "singleton")
        .maybeSingle();

      if (cancelled) return;
      setSyncing(false);

      if (error) {
        console.warn(`[useSupabaseSync] fetch error for ${table}:`, error);
        return;
      }

      if (data?.data !== undefined && data.data !== null) {
        const remote = reviveDates(data.data as T);
        setValueState(remote);
        writeLocalStorage(lsKey, remote);
      }
      // else: no remote row yet → keep localStorage value
    })();

    return () => {
      cancelled = true;
    };
  }, [table, familyId, lsKey]);

  // ── Realtime subscription ──────────────────────────────────────────────
  useEffect(() => {
    if (!supabase || !familyId) return;

    const channel = supabase
      .channel(`sync:${table}:${familyId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table,
          filter: `family_id=eq.${familyId}`,
        },
        (payload) => {
          const row = (payload.new ?? payload.old) as SyncRow | undefined;
          if (!row?.data) return;
          const remote = reviveDates(row.data as T);
          setValueState(remote);
          writeLocalStorage(lsKey, remote);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [table, familyId, lsKey]);

  // ── Setter: update local state + localStorage + Supabase ──────────────
  const setValue = useCallback(
    (updater: T | ((prev: T) => T)) => {
      setValueState((prev) => {
        const next =
          typeof updater === "function"
            ? (updater as (p: T) => T)(prev)
            : updater;

        writeLocalStorage(lsKey, next);

        if (supabase && familyId) {
          supabase
            .from(table)
            .upsert(
              {
                id: "singleton",
                family_id: familyId,
                data: next,
                updated_at: new Date().toISOString(),
              },
              { onConflict: "id,family_id" }
            )
            .then(({ error }) => {
              if (error)
                console.warn(`[useSupabaseSync] upsert error for ${table}:`, error);
            });
        }

        return next;
      });
    },
    [table, lsKey, familyId]
  );

  return [value, setValue, syncing];
}
