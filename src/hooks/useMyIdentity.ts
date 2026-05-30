/**
 * useMyIdentity
 *
 * Manages the link between a Supabase auth user and a FamilyMember profile.
 * Persists in Supabase (family_memberships.member_id) and localStorage cache.
 */

import { useState, useEffect, useCallback } from "react";
import { getMyMemberId, setMyMemberId, clearMyMemberId, getClaimedMemberIds } from "@/lib/familyId";
import { supabase } from "@/lib/supabase";

interface UseMyIdentityReturn {
  myMemberId: string | null;
  claimedMemberIds: Record<string, string>; // memberId → userId
  setIdentity: (memberId: string) => Promise<boolean>;
  clearIdentity: () => void;
  loading: boolean;
}

export function useMyIdentity(
  userId: string | null,
  familyId: string | null
): UseMyIdentityReturn {
  const [myMemberId, setMyMemberIdState] = useState<string | null>(
    localStorage.getItem("family-planner-my-member-id")
  );
  const [claimedMemberIds, setClaimedMemberIds] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);

  // Load own member_id from Supabase
  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    (async () => {
      const id = await getMyMemberId(userId);
      if (!cancelled) setMyMemberIdState(id);
    })();
    return () => { cancelled = true; };
  }, [userId]);

  // Load all claimed member_ids for the family + subscribe to realtime changes
  useEffect(() => {
    if (!familyId) return;
    let cancelled = false;

    // Initial load
    (async () => {
      const claimed = await getClaimedMemberIds(familyId);
      if (!cancelled) setClaimedMemberIds(claimed);
    })();

    // Realtime: reload whenever any membership changes
    if (!supabase) return;
    const channel = supabase
      .channel(`memberships:${familyId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "family_memberships", filter: `family_id=eq.${familyId}` },
        async () => {
          const claimed = await getClaimedMemberIds(familyId);
          if (!cancelled) setClaimedMemberIds(claimed);
        }
      )
      .subscribe();

    return () => {
      cancelled = true;
      supabase.removeChannel(channel);
    };
  }, [familyId]);

  const setIdentity = useCallback(async (memberId: string): Promise<boolean> => {
    if (!userId || !familyId) return false;
    setLoading(true);
    const ok = await setMyMemberId(userId, familyId, memberId);
    if (ok) {
      setMyMemberIdState(memberId);
      // Update claimed map locally
      setClaimedMemberIds((prev) => ({ ...prev, [memberId]: userId }));
    }
    setLoading(false);
    return ok;
  }, [userId, familyId]);

  const clearIdentity = useCallback(() => {
    clearMyMemberId();
    setMyMemberIdState(null);
  }, []);

  return { myMemberId, claimedMemberIds, setIdentity, clearIdentity, loading };
}