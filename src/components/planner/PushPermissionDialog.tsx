import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogBody, DialogContent, DialogFooter } from "@/components/ui/dialog";

const ASKED_KEY = "family-planner-push-asked";

/** Asks once per device, before the browser shows its own question. */
export function PushPermissionDialog({ onAccept }: { onAccept: () => Promise<void> }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (localStorage.getItem(ASKED_KEY) || !("Notification" in window) || Notification.permission !== "default") return;
    const timer = setTimeout(() => setOpen(true), 1500);
    return () => clearTimeout(timer);
  }, []);

  const answer = (accepted: boolean) => {
    localStorage.setItem(ASKED_KEY, accepted ? "accepted" : "declined");
    setOpen(false);
    if (accepted) onAccept();
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && answer(false)}>
      <DialogContent title="Mitteilungen einschalten?" className="sm:max-w-sm">
        <DialogBody>
          <p className="text-soft">Du erfährst dann, wenn jemand in der Familie Termine, den Einkauf oder das Essen ändert.</p>
        </DialogBody>
        <DialogFooter>
          <Button variant="outline" onClick={() => answer(false)}>Nicht jetzt</Button>
          <Button onClick={() => answer(true)}>Einschalten</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
