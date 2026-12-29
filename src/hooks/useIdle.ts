import { useEffect, useRef, useState } from "react";

const SIGNS_OF_LIFE = ["pointerdown", "keydown", "input", "wheel", "touchmove"] as const;

/** True once nobody has touched the screen for a while. */
export function useIdle(after: number, active: boolean, onIdle: () => void) {
  const [idle, setIdle] = useState(false);
  const latest = useRef(onIdle);
  latest.current = onIdle;
  useEffect(() => {
    if (!active) return setIdle(false);
    let timer: ReturnType<typeof setTimeout>;
    const alive = () => {
      setIdle(false);
      clearTimeout(timer);
      timer = setTimeout(() => { setIdle(true); latest.current(); }, after);
    };
    alive();
    SIGNS_OF_LIFE.forEach((s) => window.addEventListener(s, alive, { capture: true, passive: true }));
    return () => {
      clearTimeout(timer);
      SIGNS_OF_LIFE.forEach((s) => window.removeEventListener(s, alive, { capture: true }));
    };
  }, [after, active]);
  return idle;
}
