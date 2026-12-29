import { format } from "date-fns";
import { useNow } from "@/hooks/useToday";

/** Dark screen with a faint clock. The first touch only wakes it up. */
export function NightScreen({ onWake }: { onWake: () => void }) {
  const now = useNow();
  // Moves a little every minute, so that nothing burns in
  const step = now.getMinutes();
  return (
    <button
      type="button" aria-label="Bildschirm einschalten" onClick={onWake}
      className="fixed inset-0 z-[70] flex cursor-none items-center justify-center bg-black"
    >
      <span
        className="text-[6rem] font-medium tabular-nums tracking-[-0.03em] text-[#3a3a3a]"
        style={{ transform: `translate(${((step * 7) % 11) - 5}vmin, ${((step * 13) % 31) - 15}vmin)` }}
      >
        {format(now, "HH:mm")}
      </span>
    </button>
  );
}
