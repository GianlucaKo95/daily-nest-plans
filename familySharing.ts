import { generateUUID } from "@/lib/uuid";
// Family sharing via invite links
// Data is encoded in the URL so no backend is needed

const DEVICE_ID_KEY = "family-planner-device-id";
const INVITE_CODE_KEY = "family-planner-invite-code";

export function getOrCreateDeviceId(): string {
  let deviceId = localStorage.getItem(DEVICE_ID_KEY);
  if (!deviceId) {
    deviceId = generateUUID();
    localStorage.setItem(DEVICE_ID_KEY, deviceId);
  }
  return deviceId;
}

export function generateInviteCode(familyData: {
  members: unknown[];
  events: unknown[];
  routines: unknown[];
  shoppingItems: unknown[];
  meals: unknown[];
  rewards: unknown[];
}): string {
  const compressed = JSON.stringify(familyData);
  const encoded = btoa(unescape(encodeURIComponent(compressed)));
  // Create a short code that maps to the data
  const code = generateUUID().slice(0, 8);
  // Store in localStorage so the same device can look it up
  const invites = getStoredInvites();
  invites[code] = encoded;
  localStorage.setItem(INVITE_CODE_KEY, JSON.stringify(invites));
  return code;
}

export function generateInviteLink(baseUrl: string, familyData: {
  members: unknown[];
  events?: unknown[];
  routines?: unknown[];
  shoppingItems?: unknown[];
  meals?: unknown[];
  rewards?: unknown[];
  redemptions?: unknown[];
}): string {
  const payload = JSON.stringify(familyData);
  const encoded = btoa(unescape(encodeURIComponent(payload)));
  return `${baseUrl}?join=${encoded}`;
}

export function parseInviteLink(joinParam: string): {
  members: unknown[];
  events?: unknown[];
  routines?: unknown[];
  shoppingItems?: unknown[];
  meals?: unknown[];
  rewards?: unknown[];
  redemptions?: unknown[];
} | null {
  try {
    const decoded = decodeURIComponent(escape(atob(joinParam)));
    return JSON.parse(decoded);
  } catch {
    console.warn("Invalid invite link");
    return null;
  }
}

function getStoredInvites(): Record<string, string> {
  try {
    const raw = localStorage.getItem(INVITE_CODE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}
