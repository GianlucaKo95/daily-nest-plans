import { useEffect, useState } from "react";
import { startOfDay } from "date-fns";

/** Current time, refreshed every minute and when the app wakes up. */
export function useNow() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const tick = () => setNow(new Date());
    const interval = setInterval(tick, 60_000);
    document.addEventListener("visibilitychange", tick);
    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", tick);
    };
  }, []);
  return now;
}

/** Start of today. Keeps its identity until the day changes. */
export function useToday() {
  const day = startOfDay(useNow()).getTime();
  const [today, setToday] = useState(() => new Date(day));
  if (today.getTime() !== day) {
    const next = new Date(day);
    setToday(next);
    return next;
  }
  return today;
}
