/**
 * googleCalendar.ts
 *
 * Google Calendar API integration via OAuth 2.0 (PKCE flow for SPAs).
 * Handles: auth, token management, reading and writing events.
 *
 * Scopes used:
 *   https://www.googleapis.com/auth/calendar.events
 */

const CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID ?? "";
const REDIRECT_URI = `${window.location.origin}/auth/google/callback`;
const SCOPES = [
  "https://www.googleapis.com/auth/calendar.events",
  "https://www.googleapis.com/auth/calendar.readonly",
].join(" ");

const LS_TOKEN_KEY    = "google-calendar-token";
const LS_EXPIRY_KEY   = "google-calendar-expiry";
const LS_VERIFIER_KEY = "google-pkce-verifier";

// ── PKCE helpers ──────────────────────────────────────────────────────────

function generateRandomString(length: number): string {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-._~";
  const arr = crypto.getRandomValues(new Uint8Array(length));
  return Array.from(arr).map((b) => chars[b % chars.length]).join("");
}

async function sha256(plain: string): Promise<ArrayBuffer> {
  return crypto.subtle.digest("SHA-256", new TextEncoder().encode(plain));
}

function base64urlEncode(buf: ArrayBuffer): string {
  return btoa(String.fromCharCode(...new Uint8Array(buf)))
    .replace(/\+/g, "-").replace(/\//g, "_").replace(/=/g, "");
}

// ── Token management ──────────────────────────────────────────────────────

export function getGoogleToken(): string | null {
  const token  = localStorage.getItem(LS_TOKEN_KEY);
  const expiry = localStorage.getItem(LS_EXPIRY_KEY);
  if (!token || !expiry) return null;
  if (Date.now() > parseInt(expiry)) {
    localStorage.removeItem(LS_TOKEN_KEY);
    localStorage.removeItem(LS_EXPIRY_KEY);
    return null;
  }
  return token;
}

export function isGoogleConnected(): boolean {
  return getGoogleToken() !== null;
}

export function disconnectGoogle(): void {
  localStorage.removeItem(LS_TOKEN_KEY);
  localStorage.removeItem(LS_EXPIRY_KEY);
  localStorage.removeItem(LS_VERIFIER_KEY);
}

// ── OAuth flow ────────────────────────────────────────────────────────────

export async function startGoogleAuth(): Promise<void> {
  const verifier  = generateRandomString(64);
  const challenge = base64urlEncode(await sha256(verifier));

  localStorage.setItem(LS_VERIFIER_KEY, verifier);

  const params = new URLSearchParams({
    client_id:             CLIENT_ID,
    redirect_uri:          REDIRECT_URI,
    response_type:         "code",
    scope:                 SCOPES,
    code_challenge:        challenge,
    code_challenge_method: "S256",
    access_type:           "offline",
    prompt:                "consent",
  });

  window.location.href = `https://accounts.google.com/o/oauth2/v2/auth?${params}`;
}

export async function handleGoogleCallback(code: string): Promise<boolean> {
  const verifier = localStorage.getItem(LS_VERIFIER_KEY);
  if (!verifier) return false;

  try {
    const res = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id:     CLIENT_ID,
        redirect_uri:  REDIRECT_URI,
        grant_type:    "authorization_code",
        code,
        code_verifier: verifier,
      }),
    });

    const data = await res.json();
    if (!data.access_token) return false;

    const expiry = Date.now() + (data.expires_in ?? 3600) * 1000;
    localStorage.setItem(LS_TOKEN_KEY,  data.access_token);
    localStorage.setItem(LS_EXPIRY_KEY, String(expiry));
    localStorage.removeItem(LS_VERIFIER_KEY);
    return true;
  } catch {
    return false;
  }
}

// ── Calendar API calls ────────────────────────────────────────────────────

interface GoogleEvent {
  id?: string;
  summary: string;
  description?: string;
  location?: string;
  start: { dateTime?: string; date?: string; timeZone?: string };
  end:   { dateTime?: string; date?: string; timeZone?: string };
}

async function apiFetch<T>(
  url: string,
  options: RequestInit = {}
): Promise<T | null> {
  const token = getGoogleToken();
  if (!token) return null;

  const res = await fetch(url, {
    ...options,
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      ...(options.headers ?? {}),
    },
  });

  if (!res.ok) {
    console.error("[googleCalendar] API error:", res.status, await res.text());
    return null;
  }
  return res.json() as Promise<T>;
}

/** List the user's calendars */
export async function listCalendars(): Promise<{ id: string; summary: string }[]> {
  const data = await apiFetch<{ items: { id: string; summary: string }[] }>(
    "https://www.googleapis.com/calendar/v3/users/me/calendarList"
  );
  return data?.items ?? [];
}

/** Fetch events from a calendar within a date range */
export async function fetchGoogleEvents(
  calendarId: string,
  timeMin: Date,
  timeMax: Date
): Promise<GoogleEvent[]> {
  const params = new URLSearchParams({
    timeMin:      timeMin.toISOString(),
    timeMax:      timeMax.toISOString(),
    singleEvents: "true",
    orderBy:      "startTime",
    maxResults:   "250",
  });
  const data = await apiFetch<{ items: GoogleEvent[] }>(
    `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(calendarId)}/events?${params}`
  );
  return data?.items ?? [];
}

/** Create an event in Google Calendar */
export async function createGoogleEvent(
  calendarId: string,
  event: GoogleEvent
): Promise<GoogleEvent | null> {
  return apiFetch(
    `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(calendarId)}/events`,
    { method: "POST", body: JSON.stringify(event) }
  );
}

/** Update an existing event in Google Calendar */
export async function updateGoogleEvent(
  calendarId: string,
  eventId: string,
  event: GoogleEvent
): Promise<GoogleEvent | null> {
  return apiFetch(
    `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(calendarId)}/events/${eventId}`,
    { method: "PUT", body: JSON.stringify(event) }
  );
}

/** Delete an event from Google Calendar */
export async function deleteGoogleEvent(
  calendarId: string,
  eventId: string
): Promise<boolean> {
  const token = getGoogleToken();
  if (!token) return false;
  const res = await fetch(
    `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(calendarId)}/events/${eventId}`,
    { method: "DELETE", headers: { Authorization: `Bearer ${token}` } }
  );
  return res.status === 204;
}

// ── Conversion helpers ────────────────────────────────────────────────────

import type { CalendarEvent } from "@/types/planner";
import { format } from "date-fns";
import { toLocalDate } from "@/lib/eventUtils";

/** Convert a Familienplaner event to Google Calendar format */
export function toGoogleEvent(event: CalendarEvent): GoogleEvent {
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const dateStr = (d: Date) => format(d, "yyyy-MM-dd");

  if (event.isAllDay) {
    const start = new Date(event.date);
    const end   = event.endDate ? new Date(event.endDate) : new Date(event.date);
    end.setDate(end.getDate() + 1); // Google uses exclusive end date
    return {
      summary:  event.title,
      location: event.location,
      start:    { date: dateStr(start) },
      end:      { date: dateStr(end) },
    };
  }

  const startDt = new Date(event.date);
  if (event.time) {
    const [h, m] = event.time.split(":").map(Number);
    startDt.setHours(h, m, 0, 0);
  }
  const endDt = new Date(startDt);
  if (event.endTime) {
    const [h, m] = event.endTime.split(":").map(Number);
    endDt.setHours(h, m, 0, 0);
  } else {
    endDt.setHours(endDt.getHours() + 1);
  }

  return {
    summary:  event.title,
    location: event.location,
    start:    { dateTime: startDt.toISOString(), timeZone: tz },
    end:      { dateTime: endDt.toISOString(),   timeZone: tz },
  };
}

/** Convert a Google Calendar event to Familienplaner format */
export function fromGoogleEvent(g: GoogleEvent): Partial<CalendarEvent> {
  const isAllDay = Boolean(g.start.date);
  const date     = toLocalDate(g.start.date ?? g.start.dateTime ?? "");
  const endDate  = g.end.date
    ? (() => { const d = toLocalDate(g.end.date!); d.setDate(d.getDate() - 1); return d; })()
    : g.end.dateTime ? new Date(g.end.dateTime) : undefined;

  const time    = g.start.dateTime
    ? new Date(g.start.dateTime).toTimeString().slice(0, 5)
    : undefined;
  const endTime = g.end.dateTime
    ? new Date(g.end.dateTime).toTimeString().slice(0, 5)
    : undefined;

  return {
    title:      g.summary ?? "(Kein Titel)",
    date,
    endDate,
    isAllDay,
    time,
    endTime,
    location:   g.location,
    assignedTo: [],
    recurrence: "none",
    eventType:  "default",
    source:     "google-calendar",
  };
}
