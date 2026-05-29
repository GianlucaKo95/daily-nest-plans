/**
 * useShoppingHistory
 *
 * Tracks completed shopping items in Supabase for AI pattern recognition.
 * Called whenever a shopping item is checked off.
 */

import { useCallback } from "react";
import { supabase } from "@/lib/supabase";

export function useShoppingHistory(familyId: string | null) {

  /** Record a completed item in history */
  const recordPurchase = useCallback(async (itemName: string) => {
    if (!familyId || !supabase) return;
    await supabase.from("shopping_history").insert({
      family_id:    familyId,
      name:         itemName.trim(),
      completed_at: new Date().toISOString(),
    });
  }, [familyId]);

  /** Load purchase history for the last N days */
  const loadHistory = useCallback(async (days = 90) => {
    if (!familyId || !supabase) return [];
    const since = new Date();
    since.setDate(since.getDate() - days);

    const { data, error } = await supabase
      .from("shopping_history")
      .select("name, completed_at, day_of_week")
      .eq("family_id", familyId)
      .gte("completed_at", since.toISOString())
      .order("completed_at", { ascending: false });

    if (error) return [];
    return data ?? [];
  }, [familyId]);

  return { recordPurchase, loadHistory };
}
