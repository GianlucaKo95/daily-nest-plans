import { useSyncExternalStore } from "react";

export type Theme = "auto" | "light" | "dark";

const KEY = "family-planner-dark-mode"; // "true" and "false" from earlier versions, missing means automatic
const system = window.matchMedia("(prefers-color-scheme: dark)");
const listeners = new Set<() => void>();

const current = (): Theme => {
  const stored = localStorage.getItem(KEY);
  return stored === "true" ? "dark" : stored === "false" ? "light" : "auto";
};

export function applyTheme() {
  const theme = current();
  const dark = theme === "dark" || (theme === "auto" && system.matches);
  document.documentElement.classList.toggle("dark", dark);
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", dark ? "#161719" : "#F6F6F3");
}

system.addEventListener?.("change", applyTheme);

function setTheme(theme: Theme) {
  if (theme === "auto") localStorage.removeItem(KEY);
  else localStorage.setItem(KEY, String(theme === "dark"));
  applyTheme();
  listeners.forEach((l) => l());
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => { listeners.delete(l); };
};

export const useTheme = () => [useSyncExternalStore(subscribe, current), setTheme] as const;
