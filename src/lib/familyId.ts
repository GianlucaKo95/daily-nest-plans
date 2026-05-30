import { supabase } from "@/lib/supabase";

const LS_FAMILY_ID_KEY  = "family-planner-family-id";
const LS_FAMILY_USER_KEY = "family-planner-family-user";

export function getCachedFamilyId(userId?: string): string | null {
  const cached = localStorage.getItem(LS_FAMILY_ID_KEY);
  if (!cached) return null;
  if (userId) {
    const cachedUser = localStorage.getItem(LS_FAMILY_USER_KEY);
    if (cachedUser !== userId) {
      // Cache belongs to a different user — discard it
      localStorage.removeItem(LS_FAMILY_ID_KEY);
      localStorage.removeItem(LS_FAMILY_USER_KEY);
      return null;
    }
  }
  return cached;
}
export function setCachedFamilyId(id: string, userId?: string) {
  localStorage.setItem(LS_FAMILY_ID_KEY, id);
  if (userId) localStorage.setItem(LS_FAMILY_USER_KEY, userId);
}
export function clearCachedFamilyId() {
  localStorage.removeItem(LS_FAMILY_ID_KEY);
  localStorage.removeItem(LS_FAMILY_USER_KEY);
}

// ── UUID fallback (works in all browsers incl. older WebViews) ────────────
function generateUUID(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  // Fallback for older browsers
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

function generateInviteCode(): string {
  return Math.floor(10000000 + Math.random() * 90000000).toString();
}

// ── Create a new family ───────────────────────────────────────────────────
export async function createFamily(userId: string, name?: string): Promise<string | null> {
  if (!supabase) {
    console.error("[createFamily] Supabase not available");
    return null;
  }

  const familyId   = generateUUID();
  const inviteCode = generateInviteCode();

  // Step 1: Insert family — name is display-only, no unique constraint needed
  const { data: familyData, error: familyError } = await supabase
    .from("families")
    .insert({ id: familyId, owner_id: userId, invite_code: inviteCode, name: name ?? null })
    .select("id")
    .single();

  if (familyError || !familyData) {
    console.error("[createFamily] Insert family error:", JSON.stringify(familyError));
    // If it's a unique constraint on name, give a clearer error
    if (familyError?.code === "23505") {
      console.error("[createFamily] Unique constraint violation — run the SQL to drop the unique index on families.name");
    }
    return null;
  }

  // Step 2: Insert membership
  const { error: memberError } = await supabase
    .from("family_memberships")
    .insert({ user_id: userId, family_id: familyId });

  if (memberError) {
    console.error("[createFamily] Insert membership error:", JSON.stringify(memberError));
  }

  setCachedFamilyId(familyId, userId);
  return familyId;
}

// ── Join family directly by family_id (via invite link) ───────────────────
export async function joinFamilyById(
  userId: string,
  familyId: string
): Promise<{ success: boolean; error: string | null }> {
  if (!supabase) return { success: false, error: "Supabase nicht verfügbar" };

  // Check family exists
  const { data: family, error: familyError } = await supabase
    .from("families")
    .select("id")
    .eq("id", familyId)
    .maybeSingle();

  if (familyError || !family) {
    return { success: false, error: "Familie nicht gefunden." };
  }

  // Check already member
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
      console.error("[joinFamilyById] error:", memberError);
      return { success: false, error: "Fehler beim Beitreten." };
    }
  }

  setCachedFamilyId(familyId, userId);
  return { success: true, error: null };
}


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

  if (error) {
    console.error("[joinFamily] lookup error:", JSON.stringify(error));
    return { familyId: null, error: "Fehler bei der Suche." };
  }
  if (!data) {
    return { familyId: null, error: "Ungültiger Einladungscode." };
  }

  const familyId = data.id as string;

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
      console.error("[joinFamily] membership error:", JSON.stringify(memberError));
      return { familyId: null, error: "Fehler beim Beitreten." };
    }
  }

  setCachedFamilyId(familyId, userId);
  return { familyId, error: null };
}

// ── Load family_id for logged-in user ─────────────────────────────────────
export async function loadFamilyId(userId: string): Promise<string | null> {
  if (!supabase) return null;

  const cached = getCachedFamilyId(userId);
  if (cached) return cached;

  const { data, error } = await supabase
    .from("family_memberships")
    .select("family_id")
    .eq("user_id", userId)
    .order("joined_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (error) {
    console.error("[loadFamilyId] error:", JSON.stringify(error));
    return null;
  }
  if (!data) return null;

  const familyId = data.family_id as string;
  setCachedFamilyId(familyId, userId);
  return familyId;
}

// ── Get invite code ───────────────────────────────────────────────────────
export async function getFamilyInviteCode(familyId: string): Promise<string | null> {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from("families")
    .select("invite_code")
    .eq("id", familyId)
    .maybeSingle();
  if (error) console.error("[getFamilyInviteCode] error:", JSON.stringify(error));
  return data?.invite_code ?? null;
}

// ── Regenerate invite code ────────────────────────────────────────────────
export async function regenerateInviteCode(familyId: string): Promise<string | null> {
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
export async function leaveFamily(userId: string, familyId: string): Promise<boolean> {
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

// ── Load all claimed member_ids in a family ────────────────────────────────
export async function getClaimedMemberIds(
  familyId: string
): Promise<Record<string, string>> {
  // Returns { memberId → userId } for all memberships that have member_id set
  if (!supabase) return {};
  const { data, error } = await supabase
    .from("family_memberships")
    .select("user_id, member_id")
    .eq("family_id", familyId)
    .not("member_id", "is", null);

  if (error || !data) return {};
  const map: Record<string, string> = {};
  data.forEach((row) => {
    if (row.member_id) map[row.member_id] = row.user_id;
  });
  return map;
}

// ── Member identity: link auth user to a FamilyMember profile ─────────────

export async function setMyMemberId(
  userId: string,
  familyId: string,
  memberId: string
): Promise<boolean> {
  if (!supabase) return false;

  // Check if another user already claimed this member
  const { data: existing } = await supabase
    .from("family_memberships")
    .select("user_id")
    .eq("family_id", familyId)
    .eq("member_id", memberId)
    .neq("user_id", userId)
    .maybeSingle();

  if (existing) {
    console.warn("[setMyMemberId] member already claimed by another user");
    return false;
  }

  const { error } = await supabase
    .from("family_memberships")
    .update({ member_id: memberId })
    .eq("user_id", userId)
    .eq("family_id", familyId);

  if (error) { console.error("[setMyMemberId] error:", error); return false; }
  localStorage.setItem("family-planner-my-member-id", memberId);
  return true;
}

export async function getMyMemberId(userId: string): Promise<string | null> {
  if (!supabase) {
    // Offline fallback
    return localStorage.getItem("family-planner-my-member-id");
  }

  // Always fetch from Supabase — user identity is server-authoritative
  const { data, error } = await supabase
    .from("family_memberships")
    .select("member_id")
    .eq("user_id", userId)
    .maybeSingle();

  if (error || !data?.member_id) {
    localStorage.removeItem("family-planner-my-member-id");
    return null;
  }

  localStorage.setItem("family-planner-my-member-id", data.member_id);
  return data.member_id;
}

export function clearMyMemberId() {
  localStorage.removeItem("family-planner-my-member-id");
}