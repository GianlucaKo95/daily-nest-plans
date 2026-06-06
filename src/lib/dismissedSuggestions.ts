// ── Dismissed AI shopping suggestions ────────────────────────────────────────
// Stores rejected suggestions for 7 days so they don't reappear

const DISMISSED_KEY = "shopping-dismissed-suggestions";
const DISMISSED_TTL = 7 * 24 * 60 * 60 * 1000; // 7 days

interface DismissedEntry {
  name: string;
  until: number;
}

export function getDismissedSuggestions(): Set<string> {
  try {
    const raw = localStorage.getItem(DISMISSED_KEY);
    if (!raw) return new Set();
    const entries: DismissedEntry[] = JSON.parse(raw);
    const now = Date.now();
    const valid = entries.filter((e) => e.until > now);
    if (valid.length !== entries.length) {
      localStorage.setItem(DISMISSED_KEY, JSON.stringify(valid));
    }
    return new Set(valid.map((e) => e.name.toLowerCase()));
  } catch {
    return new Set();
  }
}

export function dismissSuggestion(name: string): void {
  try {
    const raw = localStorage.getItem(DISMISSED_KEY);
    const entries: DismissedEntry[] = raw ? JSON.parse(raw) : [];
    const until = Date.now() + DISMISSED_TTL;
    const idx = entries.findIndex((e) => e.name.toLowerCase() === name.toLowerCase());
    if (idx >= 0) {
      entries[idx].until = until;
    } else {
      entries.push({ name, until });
    }
    localStorage.setItem(DISMISSED_KEY, JSON.stringify(entries));
  } catch { /* ignore */ }
}

export function clearDismissedSuggestions(): void {
  localStorage.removeItem(DISMISSED_KEY);
}
