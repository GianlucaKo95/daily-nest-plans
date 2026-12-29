import { useSyncExternalStore } from "react";

/** Settings of a display on the wall. They belong to the device, not to the family. */
export interface WallSettings {
  pin: string; // keeps children out of the settings, it is no protection against experts
  night: boolean;
  nightFrom: string;
  nightTo: string;
  place?: { name: string; lat: number; lng: number }; // for the weather, a mini PC has no GPS
}

const KEY = "family-planner-wall";
const listeners = new Set<() => void>();

function read(): WallSettings | null {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "null");
  } catch {
    return null;
  }
}

let current = read();

/** Everything is measured in rem, so the size of the text scales the whole app with the screen. */
const apply = () => document.documentElement.classList.toggle("wall", !!current);

export function setWall(next: WallSettings | null) {
  current = next;
  if (next) localStorage.setItem(KEY, JSON.stringify(next));
  else localStorage.removeItem(KEY);
  apply();
  listeners.forEach((l) => l());
}

export function startWall() {
  // The way out for whoever forgot the PIN
  if (new URLSearchParams(location.search).get("wand") === "aus") setWall(null);
  apply();
}

export const useWall = () => useSyncExternalStore(
  (l) => { listeners.add(l); return () => listeners.delete(l); },
  () => current
);

/** How much larger than on a phone everything is drawn, for the few sizes set in pixels. */
export const scale = () => parseFloat(getComputedStyle(document.documentElement).fontSize) / 16 || 1;

export function isNight(wall: WallSettings, now: Date): boolean {
  if (!wall.night || wall.nightFrom === wall.nightTo) return false;
  const t = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
  return wall.nightFrom < wall.nightTo ? t >= wall.nightFrom && t < wall.nightTo : t >= wall.nightFrom || t < wall.nightTo;
}
