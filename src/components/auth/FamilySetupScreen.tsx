import { useState } from "react";
import { Users, Plus, LogIn, Copy, Check, RefreshCw, LogOut, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";

interface FamilySetupScreenProps {
  onCreateFamily: (name?: string) => Promise<boolean>;
  onJoinFamily: (code: string) => Promise<string | null>;
  onSignOut: () => void;
  loading?: boolean;
}

export function FamilySetupScreen({
  onCreateFamily,
  onJoinFamily,
  onSignOut,
  loading = false,
}: FamilySetupScreenProps) {
  const [view, setView] = useState<"choice" | "create" | "join">("choice");
  const [familyName, setFamilyName] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const { toast } = useToast();

  const handleCreate = async () => {
    if (!familyName.trim()) {
      toast({ title: "Bitte einen Familiennamen eingeben.", variant: "destructive" });
      return;
    }
    setBusy(true);
    const ok = await onCreateFamily(familyName.trim());
    setBusy(false);
    if (!ok) {
      toast({ title: "Fehler beim Erstellen der Familie.", variant: "destructive" });
    }
  };

  const handleJoin = async () => {
    if (code.trim().length !== 8) {
      toast({ title: "Bitte einen 8-stelligen Code eingeben.", variant: "destructive" });
      return;
    }
    setBusy(true);
    const error = await onJoinFamily(code);
    setBusy(false);
    if (error) {
      toast({ title: "Fehler", description: error, variant: "destructive" });
    }
  };

  if (loading) {
    return (
      <div className="min-h-[100dvh] flex items-center justify-center bg-background">
        <div className="h-8 w-8 rounded-full border-4 border-primary border-t-transparent animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-[100dvh] flex flex-col items-center justify-center bg-background px-4">
      <div className="mb-8 flex flex-col items-center gap-3">
        <div className="h-16 w-16 rounded-2xl bg-primary flex items-center justify-center shadow-lg">
          <Users className="h-8 w-8 text-primary-foreground" />
        </div>
        <h1 className="text-2xl font-bold text-foreground">Familie einrichten</h1>
        <p className="text-sm text-muted-foreground text-center max-w-xs">
          Erstelle eine neue Familie oder tritt einer bestehenden bei, um Daten zu teilen.
        </p>
      </div>

      <div className="w-full max-w-sm space-y-4">
        {view === "choice" && (
          <>
            <button
              onClick={() => setView("create")}
              disabled={busy}
              className="w-full p-5 rounded-2xl border-2 border-primary bg-primary/5 hover:bg-primary/10 transition-colors text-left group"
            >
              <div className="flex items-center gap-4">
                <div className="h-10 w-10 rounded-xl bg-primary flex items-center justify-center shrink-0">
                  {busy ? (
                    <Loader2 className="h-5 w-5 text-primary-foreground animate-spin" />
                  ) : (
                    <Plus className="h-5 w-5 text-primary-foreground" />
                  )}
                </div>
                <div>
                  <p className="font-semibold text-foreground">Neue Familie erstellen</p>
                  <p className="text-sm text-muted-foreground">Du erhältst einen Einladungscode für andere Mitglieder</p>
                </div>
              </div>
            </button>

            <button
              onClick={() => setView("join")}
              className="w-full p-5 rounded-2xl border-2 border-border hover:border-primary/50 hover:bg-muted/50 transition-colors text-left"
            >
              <div className="flex items-center gap-4">
                <div className="h-10 w-10 rounded-xl bg-muted flex items-center justify-center shrink-0">
                  <LogIn className="h-5 w-5 text-foreground" />
                </div>
                <div>
                  <p className="font-semibold text-foreground">Familie beitreten</p>
                  <p className="text-sm text-muted-foreground">Mit einem 8-stelligen Einladungscode</p>
                </div>
              </div>
            </button>
          </>
        )}

        {view === "create" && (
          <div className="bg-card border rounded-2xl p-6 space-y-4">
            <h2 className="font-semibold text-foreground">Wie heißt eure Familie?</h2>
            <div className="space-y-2">
              <Label htmlFor="familyName">Familienname</Label>
              <Input
                id="familyName"
                placeholder='z.B. "Familie Köhni" oder "Köhnis"'
                value={familyName}
                onChange={(e) => setFamilyName(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleCreate()}
                autoFocus
                maxLength={40}
              />
              <p className="text-xs text-muted-foreground">
                Der Name wird oben in der App angezeigt und kann später geändert werden.
              </p>
            </div>
            <div className="flex gap-2">
              <Button
                variant="outline"
                onClick={() => setView("choice")}
                className="flex-1"
              >
                Zurück
              </Button>
              <Button
                onClick={handleCreate}
                disabled={busy || !familyName.trim()}
                className="flex-1"
              >
                {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Familie erstellen
              </Button>
            </div>
          </div>
        )}

        {view === "join" && (
          <div className="bg-card border rounded-2xl p-6 space-y-4">
            <h2 className="font-semibold text-foreground">Einladungscode eingeben</h2>
            <Input
              placeholder="12345678"
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 8))}
              className="text-center text-2xl tracking-widest font-mono"
              maxLength={8}
              onKeyDown={(e) => e.key === "Enter" && handleJoin()}
              autoFocus
            />
            <Button onClick={handleJoin} disabled={busy} className="w-full">
              {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Beitreten
            </Button>
            <button
              onClick={() => setView("choice")}
              className="w-full text-center text-sm text-muted-foreground hover:text-foreground transition-colors"
            >
              ← Zurück
            </button>
          </div>
        )}

        <button
          onClick={onSignOut}
          className="w-full text-center text-sm text-muted-foreground hover:text-foreground transition-colors flex items-center justify-center gap-2 mt-4"
        >
          <LogOut className="h-3.5 w-3.5" />
          Abmelden
        </button>
      </div>
    </div>
  );
}

// ── Invite Code Display (used inside the app) ─────────────────────────────
interface InviteCodeCardProps {
  inviteCode: string | null;
  onRegenerate: () => Promise<void>;
  onLeave: () => Promise<boolean>;
}

export function InviteCodeCard({ inviteCode, onRegenerate, onLeave }: InviteCodeCardProps) {
  const [copied, setCopied] = useState(false);
  const [regenerating, setRegenerating] = useState(false);
  const { toast } = useToast();

  const handleCopy = () => {
    if (!inviteCode) return;
    navigator.clipboard.writeText(inviteCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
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
    <div className="rounded-2xl border bg-card p-5 space-y-4">
      <div className="flex items-center gap-2">
        <Users className="h-4 w-4 text-primary" />
        <h3 className="font-semibold text-foreground">Familie teilen</h3>
      </div>

      <p className="text-sm text-muted-foreground">
        Teile diesen Code mit Familienmitgliedern. Sie können damit der Familie beitreten und alle Daten in Echtzeit sehen.
      </p>

      <div className="flex items-center gap-2">
        <div className="flex-1 text-center font-mono text-3xl font-bold tracking-widest bg-muted rounded-xl py-3 text-foreground">
          {inviteCode ?? "------"}
        </div>
        <div className="flex flex-col gap-2">
          <Button size="icon" variant="outline" onClick={handleCopy}>
            {copied ? <Check className="h-4 w-4 text-green-500" /> : <Copy className="h-4 w-4" />}
          </Button>
          <Button size="icon" variant="outline" onClick={handleRegenerate} disabled={regenerating}>
            <RefreshCw className={`h-4 w-4 ${regenerating ? "animate-spin" : ""}`} />
          </Button>
        </div>
      </div>

      <button
        onClick={handleLeave}
        className="text-xs text-destructive hover:underline"
      >
        Familie verlassen
      </button>
    </div>
  );
}
