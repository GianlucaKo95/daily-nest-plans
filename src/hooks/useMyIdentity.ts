/**
 * useMyIdentity
 *
 * Manages the link between a Supabase auth user and a FamilyMember profile.
 * Persists in Supabase (family_memberships.member_id) and localStorage cache.
 */

import { useState, useEffect, useCallback } from "react";
import { getMyMemberId, setMyMemberId, clearMyMemberId } from "@/lib/familyId";

interface UseMyIdentityReturn {
  myMemberId: string | null;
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
  const [loading, setLoading] = useState(false);

  // Load from Supabase on mount
  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    (async () => {
      const id = await getMyMemberId(userId);
      if (!cancelled) setMyMemberIdState(id);
    })();
    return () => { cancelled = true; };
  }, [userId]);

  const setIdentity = useCallback(async (memberId: string): Promise<boolean> => {
    if (!userId || !familyId) return false;
    setLoading(true);
    const ok = await setMyMemberId(userId, familyId, memberId);
    if (ok) setMyMemberIdState(memberId);
    setLoading(false);
    return ok;
  }, [userId, familyId]);

  const clearIdentity = useCallback(() => {
    clearMyMemberId();
    setMyMemberIdState(null);
  }, []);

  return { myMemberId, setIdentity, clearIdentity, loading };
}