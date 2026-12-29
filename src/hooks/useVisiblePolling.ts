import { useEffect, useRef } from "react";

/** Runs `work` now, then regularly while the app is in front, and when it comes back. */
export function useVisiblePolling(work: () => void, every: number, active: boolean) {
  const latest = useRef(work);
  latest.current = work;
  useEffect(() => {
    if (!active) return;
    const run = () => { if (document.visibilityState === "visible") latest.current(); };
    run();
    const interval = setInterval(run, every);
    document.addEventListener("visibilitychange", run);
    window.addEventListener("online", run);
    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", run);
      window.removeEventListener("online", run);
    };
  }, [every, active]);
}
