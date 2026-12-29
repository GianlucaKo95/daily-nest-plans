/**
 * useBringSync
 *
 * Mirrors the shopping list to Bring! through the bring-sync Edge Function.
 * The function knows two operations: `push` puts an entry on the list and
 * `complete` takes it off again. Deleting here uses `complete` as well,
 * otherwise deleted entries would stay on the list in Bring!.
 */

import { useCallback, useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabase";
import { ShoppingItem } from "@/types/planner";

const BRING_SYNC_FN = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/bring-sync`;

async function callBringSync(body: object): Promise<{ ok?: boolean; error?: string } | null> {
  try {
    const token = (await supabase!.auth.getSession()).data.session?.access_token;
    if (!token) return null;
    const res = await fetch(BRING_SYNC_FN, {
      method: "POST",
      headers: { "Content-Type": "application/json", "Authorization": `Bearer ${token}` },
      body: JSON.stringify(body),
    });
    return await res.json();
  } catch (err) {
    console.error("[useBringSync]", err);
    return null;
  }
}

/** Checks the login and returns what is wrong with it, or null. */
export async function testBringLogin(email: string, password: string): Promise<string | null> {
  const result = await callBringSync({ test: true, email, password });
  if (!result) return "Bring! ist gerade nicht erreichbar";
  return result.ok ? null : result.error ?? "E-Mail oder Passwort stimmt nicht";
}

export function useBringSync(familyId: string | null) {
  const [enabled, setEnabled] = useState(false);

  // Load sync config
  useEffect(() => {
    if (!familyId || !supabase) return;
    supabase
      .from("bring_sync_config")
      .select("enabled")
      .eq("family_id", familyId)
      .maybeSingle()
      .then(({ data }) => setEnabled(data?.enabled ?? false));
  }, [familyId]);

  // One request after the other: Bring! drops parallel changes to the same list
  const send = useCallback(async (bodies: object[]) => {
    if (!enabled || !familyId) return;
    for (const body of bodies) await callBringSync({ familyId, ...body });
  }, [enabled, familyId]);

  const push = useCallback((items: ShoppingItem[]) =>
    send(items.map((i) => ({ direction: "push", item: { name: i.name, quantity: i.quantity } }))), [send]);

  const remove = useCallback((items: ShoppingItem[]) =>
    send(items.map((i) => ({ complete: true, itemName: i.name }))), [send]);

  // Enable/disable sync for this family
  const toggleSync = useCallback(async (newEnabled: boolean) => {
    if (!familyId || !supabase) return;
    await supabase.from("bring_sync_config").upsert({
      family_id: familyId,
      enabled:   newEnabled,
    }, { onConflict: "family_id" });
    setEnabled(newEnabled);
  }, [familyId]);

  return useMemo(
    () => ({ enabled, push, remove, toggleSync, markConnected: () => setEnabled(true) }),
    [enabled, push, remove, toggleSync]
  );
}

export type BringSync = ReturnType<typeof useBringSync>;
