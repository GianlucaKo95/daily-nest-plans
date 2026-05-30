/**
 * useBringSync
 *
 * Handles bidirectional sync with the Bring! shopping app.
 * - pushItem: called when a new item is added to Daily Nest
 * - completeItem: called when an item is checked off
 *
 * Sync is enabled per-family via bring_sync_config table.
 */

import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { ShoppingItem } from "@/types/planner";

const BRING_SYNC_FN = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/bring-sync`;

async function callBringSync(body: object): Promise<boolean> {
  try {
    const { data: { session } } = await supabase!.auth.getSession();
    const token = session?.access_token;
    if (!token) return false;

    const res = await fetch(BRING_SYNC_FN, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${token}`,
      },
      body: JSON.stringify(body),
    });
    const data = await res.json();
    return data.ok === true;
  } catch (err) {
    console.error("[useBringSync]", err);
    return false;
  }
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

  // Push a new item to Bring!
  const pushItem = useCallback(async (item: ShoppingItem) => {
    if (!enabled || !familyId) return;
    await callBringSync({
      direction: "push",
      familyId,
      item: { name: item.name, quantity: item.quantity },
    });
  }, [enabled, familyId]);

  // Mark an item complete in Bring!
  const completeItem = useCallback(async (item: ShoppingItem) => {
    if (!enabled || !familyId) return;
    await callBringSync({
      complete:  true,
      familyId,
      itemName:  item.name,
    });
  }, [enabled, familyId]);

  // Enable/disable sync for this family
  const toggleSync = useCallback(async (newEnabled: boolean) => {
    if (!familyId || !supabase) return;
    await supabase.from("bring_sync_config").upsert({
      family_id: familyId,
      enabled:   newEnabled,
    }, { onConflict: "family_id" });
    setEnabled(newEnabled);
  }, [familyId]);

  return { enabled, pushItem, completeItem, toggleSync };
}
