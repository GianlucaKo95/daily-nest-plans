/**
 * familyId.ts
 *
 * Manages the shared family_id that links multiple user accounts together.
 * Stored in localStorage so it survives page reloads.
 *
 * Flow:
 *  1. User registers/logs in → no family yet
 *  2. User creates a family → generates a UUID as family_id, stores it in Supabase
 *  3. User invites others via a 6-digit code
 *  4. Invited user enters the code → fetches the family_id → joins the family
 *  5. All members share the same family_id → same data via useSupabaseSync
 */

import { supabase } from "@/lib/supabase";

const LS_FAMILY_ID_KEY = "family-planner-family-id";

export function getCachedFamilyId(): string | null {
  return localStorage.getItem(LS_FAMILY_ID_KEY);
}

export function setCachedFamilyId(id: string) {
  localStorage.setItem(LS_FAMILY_ID_KEY, id);
}

export function clearCachedFamilyId() {
  localStorage.removeItem(LS_FAMILY_ID_KEY);
}

// ── Generate a random 6-digit invite code ─────────────────────────────────
function generateInviteCode(): string {
  return Math.floor(10000000 + Math.random() * 90000000).toString();
}

// ── Create a new family and store mapping in Supabase ─────────────────────
export async function createFamily(userId: string): Promise<string | null> {
  if (!supabase) return null;

  const familyId = crypto.randomUUID();
  const inviteCode = generateInviteCode();

  const { error } = await supabase.from("families").insert({
    id: familyId,
    owner_id: userId,
    invite_code: inviteCode,
  });

  if (error) {
    console.error("[familyId] createFamily error:", error);
    return null;
  }

  // Link user → family
  const { error: memberError } = await supabase
    .from("family_memberships")
    .insert({ user_id: userId, family_id: familyId });

  if (memberError) {
    console.error("[familyId] createFamily membership error:", memberError);
    return null;
  }

  setCachedFamilyId(familyId);
  return familyId;
}

// ── Join an existing family via invite code ───────────────────────────────
export async function joinFamilyByCode(
  userId: string,
  code: string
): Promise<{ familyId: string | null; error: string | null }> {
  if (!supabase) return { familyId: null, error: "Supabase nicht verfügbar" };

  const { data, error } = await supabase
    .from("families")
    .select("id")
    .eq("invite_code", code.trim())
    .maybeSingle();

  if (error || !data) {
    return { familyId: null, error: "Ungültiger Einladungscode." };
  }

  const familyId = data.id as string;

  // Check if already a member
  const { data: existing } = await supabase
    .from("family_memberships")
    .select("id")
    .eq("user_id", userId)
    .eq("family_id", familyId)
    .maybeSingle();

  if (!existing) {
    const { error: memberError } = await supabase
      .from("family_memberships")
      .insert({ user_id: userId, family_id: familyId });

    if (memberError) {
      return { familyId: null, error: "Fehler beim Beitreten der Familie." };
    }
  }

  setCachedFamilyId(familyId);
  return { familyId, error: null };
}

// ── Load family_id for a logged-in user ──────────────────────────────────
export async function loadFamilyId(userId: string): Promise<string | null> {
  if (!supabase) return null;

  // Check cache first
  const cached = getCachedFamilyId();
  if (cached) return cached;

  // Fetch from Supabase
  const { data, error } = await supabase
    .from("family_memberships")
    .select("family_id")
    .eq("user_id", userId)
    .order("joined_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (error || !data) return null;

  const familyId = data.family_id as string;
  setCachedFamilyId(familyId);
  return familyId;
}

// ── Get invite code for the current family ────────────────────────────────
export async function getFamilyInviteCode(
  familyId: string
): Promise<string | null> {
  if (!supabase) return null;

  const { data, error } = await supabase
    .from("families")
    .select("invite_code")
    .eq("id", familyId)
    .maybeSingle();

  if (error || !data) return null;
  return data.invite_code as string;
}

// ── Regenerate invite code ────────────────────────────────────────────────
export async function regenerateInviteCode(
  familyId: string
): Promise<string | null> {
  if (!supabase) return null;

  const newCode = generateInviteCode();
  const { error } = await supabase
    .from("families")
    .update({ invite_code: newCode })
    .eq("id", familyId);

  if (error) return null;
  return newCode;
}

// ── Leave family ──────────────────────────────────────────────────────────
export async function leaveFamily(
  userId: string,
  familyId: string
): Promise<boolean> {
  if (!supabase) return false;

  const { error } = await supabase
    .from("family_memberships")
    .delete()
    .eq("user_id", userId)
    .eq("family_id", familyId);

  if (error) return false;
  clearCachedFamilyId();
  return true;
}
