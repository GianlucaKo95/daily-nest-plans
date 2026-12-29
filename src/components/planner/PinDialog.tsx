import { useEffect, useState } from "react";
import { Delete } from "lucide-react";
import { cn } from "@/lib/utils";
import { Dialog, DialogBody, DialogContent } from "@/components/ui/dialog";

/** Asks for the PIN with keys of its own, a kiosk has no keyboard. */
export function PinDialog({ open, pin, onClose, onCorrect }: {
  open: boolean; pin: string; onClose: () => void; onCorrect: () => void;
}) {
  const [typed, setTyped] = useState("");
  const [wrong, setWrong] = useState(false);
  useEffect(() => { if (open) { setTyped(""); setWrong(false); } }, [open]);

  const press = (digit: string) => {
    const next = typed + digit;
    setWrong(false);
    if (next.length < pin.length) return setTyped(next);
    setTyped("");
    if (next === pin) onCorrect();
    else setWrong(true);
  };
  const key = "flex h-14 items-center justify-center rounded-lg border text-xl tabular-nums transition-colors active:bg-muted";

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent title="Einstellungen" className="sm:max-w-xs">
        <DialogBody>
          <p role="status" className={wrong ? "text-destructive" : "text-soft"}>{wrong ? "Die PIN stimmt nicht" : "PIN eingeben"}</p>
          <div className="flex justify-center gap-4" aria-label={`${typed.length} von ${pin.length} Ziffern`}>
            {[...pin].map((_, i) => <span key={i} className={cn("size-3.5 rounded-full border border-line/40", i < typed.length && "border-primary bg-primary")} />)}
          </div>
          <div className="grid grid-cols-3 gap-2">
            {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((d) => <button key={d} type="button" className={key} onClick={() => press(d)}>{d}</button>)}
            <span />
            <button type="button" className={key} onClick={() => press("0")}>0</button>
            <button type="button" aria-label="Letzte Ziffer löschen" className={cn(key, "border-0")} onClick={() => setTyped((t) => t.slice(0, -1))}><Delete /></button>
          </div>
        </DialogBody>
      </DialogContent>
    </Dialog>
  );
}
