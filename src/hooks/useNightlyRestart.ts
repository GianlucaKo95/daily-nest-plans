import { useEffect, useRef } from "react";
import { useNow } from "./useToday";

/** A display that never closes the app would never get a new version. So it starts afresh every night. */
export function useNightlyRestart(active: boolean) {
  const now = useNow();
  const started = useRef(new Date().toDateString());
  const due = active && now.getHours() === 3 && now.toDateString() !== started.current;
  useEffect(() => {
    if (!due || !navigator.onLine) return;
    started.current = new Date().toDateString();
    navigator.serviceWorker?.getRegistration().then((r) => r?.update()).catch(() => {});
    setTimeout(() => location.reload(), 60_000); // by then the new version is in place
  }, [due]);
}
