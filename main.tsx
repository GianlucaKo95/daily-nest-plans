import { generateUUID } from "@/lib/uuid";
import { deflate, inflate } from "pako";
// Family sharing via invite links
// Data is gzip-compressed with pako and base64url-encoded for shorter URLs

const DEVICE_ID_KEY = "family-planner-device-id";
const INVITE_CODE_KEY = "family-planner-invite-code";

// ─── base64url helpers (URL-safe, no padding) ──────────────────────────────
function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

function fromBase64Url(str: string): Uint8Array {
  const base64 = str.replace(/-/g, "+").replace(/_/g, "/");
  const padded = base64 + "=".repeat((4 - (base64.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

// ─── compress / decompress ─────────────────────────────────────────────────
function compress(data: unknown): string {
  const json = JSON.stringify(data);
  const encoded = new TextEncoder().encode(json);
  const compressed = deflate(encoded, { level: 9 });
  return toBase64Url(compressed);
}

function decompress(str: string): unknown {
  const compressed = fromBase64Url(str);
  const decompressed = inflate(compressed);
  const json = new TextDecoder().decode(decompressed);
  return JSON.parse(json);
}

// ─── Public API ────────────────────────────────────────────────────────────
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
  const encoded = compress(familyData);
  const code = generateUUID().slice(0, 8);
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
  const encoded = compress(familyData);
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
    // Support both new (pako) and legacy (btoa) format
    let data: unknown;
    try {
      data = decompress(joinParam);
    } catch {
      // Fallback: legacy btoa format
      const decoded = decodeURIComponent(escape(atob(joinParam)));
      data = JSON.parse(decoded);
    }
    return data as ReturnType<typeof parseInviteLink>;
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
