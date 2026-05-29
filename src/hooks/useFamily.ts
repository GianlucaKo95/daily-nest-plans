/**
 * useFamily
 *
 * Manages the family lifecycle for the logged-in user:
 * - Loads the family_id from Supabase on login
 * - Exposes createFamily / joinFamily / leaveFamily actions
 * - familyId is what gets passed to useSupabaseSync
 */

import { useState, useEffect, useCallback } from "react";
import {
  loadFamilyId,
  createFamily,
  joinFamilyByCode,
  joinFamilyById,
  leaveFamily,
  getFamilyInviteCode,
  regenerateInviteCode,
  clearCachedFamilyId,
} from "@/lib/familyId";

export type FamilyState =
  | { status: "loading" }
  | { status: "no_family" }
  | { status: "ready"; familyId: string; inviteCode: string | null };

interface UseFamilyReturn {
  familyState: FamilyState;
  familyId: string | null;
  inviteCode: string | null;
  createNewFamily: (name?: string) => Promise<boolean>;
  joinFamily: (code: string) => Promise<string | null>;
  joinFamilyByLink: (fid: string) => Promise<string | null>;
  leaveCurrentFamily: () => Promise<boolean>;
  refreshInviteCode: () => Promise<void>;
}

export function useFamily(userId: string | null): UseFamilyReturn {
  const [familyState, setFamilyState] = useState<FamilyState>({
    status: "loading",
  });
  const [inviteCode, setInviteCode] = useState<string | null>(null);

  // ── Load family on user login ────────────────────────────────────────
  useEffect(() => {
    if (!userId) {
      setFamilyState({ status: "loading" });
      return;
    }

    let cancelled = false;

    (async () => {
      const fid = await loadFamilyId(userId);
      if (cancelled) return;

      if (!fid) {
        setFamilyState({ status: "no_family" });
        return;
      }

      const code = await getFamilyInviteCode(fid);
      if (cancelled) return;

      setInviteCode(code);
      setFamilyState({ status: "ready", familyId: fid, inviteCode: code });
    })();

    return () => {
      cancelled = true;
    };
  }, [userId]);

  // ── Create new family ────────────────────────────────────────────────
  const createNewFamily = useCallback(async (name?: string): Promise<boolean> => {
    if (!userId) return false;

    setFamilyState({ status: "loading" });
    const fid = await createFamily(userId, name);

    if (!fid) {
      setFamilyState({ status: "no_family" });
      return false;
    }

    const code = await getFamilyInviteCode(fid);
    setInviteCode(code);
    setFamilyState({ status: "ready", familyId: fid, inviteCode: code });
    return true;
  }, [userId]);

  // ── Join family by code ──────────────────────────────────────────────
  const joinFamily = useCallback(
    async (code: string): Promise<string | null> => {
      if (!userId) return "Nicht angemeldet.";

      setFamilyState({ status: "loading" });
      const { familyId: fid, error } = await joinFamilyByCode(userId, code);

      if (error || !fid) {
        setFamilyState({ status: "no_family" });
        return error ?? "Unbekannter Fehler.";
      }

      const invCode = await getFamilyInviteCode(fid);
      setInviteCode(invCode);
      setFamilyState({ status: "ready", familyId: fid, inviteCode: invCode });
      return null;
    },
    [userId]
  );

  // ── Leave family ─────────────────────────────────────────────────────
  const leaveCurrentFamily = useCallback(async (): Promise<boolean> => {
    if (!userId || familyState.status !== "ready") return false;

    const ok = await leaveFamily(userId, familyState.familyId);
    if (ok) {
      clearCachedFamilyId();
      setFamilyState({ status: "no_family" });
      setInviteCode(null);
    }
    return ok;
  }, [userId, familyState]);

  // ── Refresh invite code ───────────────────────────────────────────────
  const refreshInviteCode = useCallback(async () => {
    if (familyState.status !== "ready") return;

    const newCode = await regenerateInviteCode(familyState.familyId);
    if (newCode) {
      setInviteCode(newCode);
      setFamilyState((prev) =>
        prev.status === "ready"
          ? { ...prev, inviteCode: newCode }
          : prev
      );
    }
  }, [familyState]);

  const familyId =
    familyState.status === "ready" ? familyState.familyId : null;

  // ── Join by direct family_id (invite link) ──────────────────────────────
  const joinFamilyByLink = useCallback(
    async (fid: string): Promise<string | null> => {
      if (!userId) return "Nicht angemeldet.";
      setFamilyState({ status: "loading" });
      const { success, error } = await joinFamilyById(userId, fid);
      if (!success) {
        setFamilyState({ status: "no_family" });
        return error ?? "Unbekannter Fehler.";
      }
      const invCode = await getFamilyInviteCode(fid);
      setInviteCode(invCode);
      setFamilyState({ status: "ready", familyId: fid, inviteCode: invCode });
      return null;
    },
    [userId]
  );

  return {
    familyState,
    familyId,
    inviteCode,
    createNewFamily,
    joinFamily,
    joinFamilyByLink,
    leaveCurrentFamily,
    refreshInviteCode,
  };
}
