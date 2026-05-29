/**
 * InviteLinkCard
 *
 * Generates a direct invite link to the website.
 * After registration the new user automatically joins the family
 * without needing to enter an invite code.
 *
 * URL format: https://domain.com/?join_family=FAMILY_ID
 */

import { useState } from "react";
import { Link, Copy, Check, RefreshCw, LogOut } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";

interface InviteLinkCardProps {
  familyId: string | null;
  inviteCode: string | null;
  onRegenerate: () => Promise<void>;
  onLeave: () => Promise<boolean>;
}

export function InviteLinkCard({
  familyId,
  inviteCode,
  onRegenerate,
  onLeave,
}: InviteLinkCardProps) {
  const [copied, setCopied] = useState(false);
  const [codeCopied, setCodeCopied] = useState(false);
  const [regenerating, setRegenerating] = useState(false);
  const { toast } = useToast();

  const inviteLink = familyId
    ? `${window.location.origin}/?join_family=${familyId}`
    : null;

  const handleCopyLink = () => {
    if (!inviteLink) return;
    navigator.clipboard.writeText(inviteLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    toast({ title: "Link kopiert!" });
  };

  const handleCopyCode = () => {
    if (!inviteCode) return;
    navigator.clipboard.writeText(inviteCode);
    setCodeCopied(true);
    setTimeout(() => setCodeCopied(false), 2000);
    toast({ title: "Code kopiert!" });
  };

  const handleRegenerate = async () => {
    setRegenerating(true);
    await onRegenerate();
    setRegenerating(false);
    toast({ title: "Neuer Code generiert." });
  };

  const handleLeave = async () => {
    if (!confirm("Familie wirklich verlassen? Du verlierst den Zugriff auf alle gemeinsamen Daten.")) return;
    await onLeave();
  };

  return (
    <Card className="card-hover">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base font-semibold">
          <Link className="h-4 w-4 text-primary" />
          Familie einladen
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-sm text-muted-foreground">
          Teile diesen Link mit Familienmitgliedern. Nach der Registrierung treten
          sie automatisch deiner Familie bei — kein Code nötig.
        </p>

        {/* Invite link */}
        <div className="space-y-2">
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
            Einladungslink
          </p>
          <div className="flex items-center gap-2">
            <div className="flex-1 bg-muted rounded-lg px-3 py-2 text-xs text-muted-foreground truncate font-mono">
              {inviteLink ?? "Wird geladen..."}
            </div>
            <Button size="icon" variant="outline" onClick={handleCopyLink} disabled={!inviteLink}>
              {copied ? <Check className="h-4 w-4 text-green-500" /> : <Copy className="h-4 w-4" />}
            </Button>
          </div>
        </div>

        {/* Invite code (fallback) */}
        <div className="space-y-2">
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
            Oder manueller Code
          </p>
          <div className="flex items-center gap-2">
            <div className="flex-1 text-center font-mono text-2xl font-bold tracking-widest bg-muted rounded-xl py-2 text-foreground">
              {inviteCode ?? "------"}
            </div>
            <div className="flex flex-col gap-1">
              <Button size="icon" variant="outline" onClick={handleCopyCode} disabled={!inviteCode}>
                {codeCopied ? <Check className="h-4 w-4 text-green-500" /> : <Copy className="h-4 w-4" />}
              </Button>
              <Button size="icon" variant="outline" onClick={handleRegenerate} disabled={regenerating}>
                <RefreshCw className={`h-4 w-4 ${regenerating ? "animate-spin" : ""}`} />
              </Button>
            </div>
          </div>
          <p className="text-xs text-muted-foreground">
            Falls der Link nicht funktioniert, kann auch dieser Code bei "Familie beitreten" eingegeben werden.
          </p>
        </div>

        <button
          onClick={handleLeave}
          className="text-xs text-destructive hover:underline"
        >
          <LogOut className="h-3 w-3 inline mr-1" />
          Familie verlassen
        </button>
      </CardContent>
    </Card>
  );
}
