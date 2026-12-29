import { useState } from "react";
import { Copy, Share } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/alert-dialog";
import { Section } from "@/components/planner/parts";

const copy = async (text: string, done: string) => {
  try {
    await navigator.clipboard.writeText(text);
    toast({ title: done });
  } catch {
    toast({ title: "Kopieren ging nicht", description: text, variant: "destructive" });
  }
};

/** Invites by link (joins right after signing up) or by code. */
export function InviteCard({ familyId, inviteCode, onRegenerate, onLeave }: {
  familyId: string; inviteCode: string | null; onRegenerate: () => Promise<void>; onLeave: () => Promise<boolean>;
}) {
  const [busy, setBusy] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const link = `${window.location.origin}/?join_family=${familyId}`;

  const share = () => {
    if (!navigator.share) return copy(link, "Link kopiert");
    navigator.share({ title: "Familienplaner", url: link }).catch(() => {}); // closed without sharing
  };

  return (
    <Section title="Einladen">
      <div className="space-y-5">
        <div className="space-y-3">
          <p className="text-soft">Wer den Link öffnet und ein Konto anlegt, ist direkt dabei.</p>
          <div className="flex gap-2">
            <Button onClick={share}><Share />Link teilen</Button>
            <Button variant="outline" size="icon" aria-label="Link kopieren" onClick={() => copy(link, "Link kopiert")}><Copy /></Button>
          </div>
        </div>
        <div className="space-y-2 border-t pt-4">
          <p className="text-soft">Oder mit diesem Code</p>
          <div className="flex items-center gap-2">
            <span className="text-2xl font-medium tabular-nums tracking-wide">{inviteCode ? `${inviteCode.slice(0, 4)} ${inviteCode.slice(4)}` : "Wird geladen"}</span>
            {inviteCode && <Button variant="ghost" size="icon" aria-label="Code kopieren" onClick={() => copy(inviteCode, "Code kopiert")}><Copy /></Button>}
          </div>
          <Button variant="ghost" size="sm" className="-ml-3" disabled={busy} onClick={async () => { setBusy(true); await onRegenerate(); setBusy(false); }}>Neuen Code erzeugen</Button>
        </div>
        <div className="border-t pt-2">
          <Button variant="danger" className="-ml-4" onClick={() => setLeaving(true)}>Familie verlassen</Button>
        </div>
      </div>
      <ConfirmDialog
        open={leaving} onOpenChange={setLeaving} title="Familie verlassen?" action="Verlassen"
        description="Du siehst die gemeinsamen Daten dann nicht mehr. Für die anderen ändert sich nichts."
        onConfirm={() => { onLeave(); }}
      />
    </Section>
  );
}
