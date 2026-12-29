import { useId } from "react";
import { cn } from "@/lib/utils";

const STAR = "M20 4.8c.9 0 1.7.5 2.1 1.3l3.6 7.3 8.1 1.2c1.9.3 2.7 2.6 1.3 4l-5.9 5.7 1.4 8c.3 1.9-1.7 3.3-3.4 2.5L20 31l-7.2 3.8c-1.7.8-3.7-.6-3.4-2.5l1.4-8-5.9-5.7c-1.4-1.4-.6-3.7 1.3-4l8.1-1.2 3.6-7.3c.4-.8 1.2-1.3 2.1-1.3Z";

/** A gold foil sticker with a die-cut edge, or the empty spot it goes on. */
export function StarSticker({ earned, className, tilt = 0 }: { earned: boolean; className?: string; tilt?: number }) {
  const id = useId();
  if (!earned) {
    return (
      <svg viewBox="0 0 40 40" aria-hidden className={cn("size-8 shrink-0", className)}>
        <path d={STAR} fill="none" stroke="rgb(var(--line) / 0.32)" strokeWidth="1.5" strokeDasharray="2.5 2.5" />
      </svg>
    );
  }
  return (
    <svg
      viewBox="0 0 40 40" aria-hidden
      className={cn("size-8 shrink-0 animate-in fade-in-0 zoom-in-75 duration-200", className)}
      style={{ rotate: `${tilt}deg`, filter: "drop-shadow(0 1px 1.5px rgb(30 20 0 / 0.28))" }}
    >
      <defs>
        <linearGradient id={id} x1="8" y1="5" x2="32" y2="36" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#FFE59A" /><stop offset=".38" stopColor="#F3BE3C" />
          <stop offset=".52" stopColor="#FAD873" /><stop offset="1" stopColor="#CF8A10" />
        </linearGradient>
      </defs>
      <path d={STAR} fill="#fff" stroke="#fff" strokeWidth="4.5" strokeLinejoin="round" />
      <path d={STAR} fill={`url(#${id})`} />
      {/* Foil facets catch the light from the top left */}
      <path d="M20 21 20 6 24.5 15.5Z M20 21 33 17 28 23.5Z M20 21 27.5 32.5 20 29Z M20 21 12 32.5 13 24Z M20 21 7 17 15.5 15.5Z" fill="#fff" opacity=".3" />
    </svg>
  );
}
