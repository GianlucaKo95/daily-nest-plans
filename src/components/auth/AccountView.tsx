import { useState } from "react";
import { Link } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useToast } from "@/hooks/use-toast";
import { useTheme, type Theme } from "@/hooks/useTheme";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/alert-dialog";
import { Dialog, DialogBody, DialogContent, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Field, Section, Segmented } from "@/components/planner/parts";

export interface AccountViewProps {
  userEmail: string | null;
  familyId: string | null;
  onSignOut: () => void;
  onSignIn: () => void;
  onAccountDeleted: () => void;
  onClearCalendar: () => void;
  exportData: Record<string, unknown>;
}

export function AccountView({ userEmail, familyId, onSignOut, onSignIn, onAccountDeleted, onClearCalendar, exportData }: AccountViewProps) {
  const [theme, setTheme] = useTheme();
  const [deleteConfirmEmail, setDeleteConfirmEmail] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [clearOpen, setClearOpen] = useState(false);
  const { toast } = useToast();

  // ── Datenexport ────────────────────────────────────────────────────────
  const handleExport = () => {
    const exportPayload = {
      exportedAt: new Date().toISOString(),
      exportedBy: userEmail,
      familyId,
      data: exportData,
    };

    const blob = new Blob([JSON.stringify(exportPayload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `familienplaner-${new Date().toISOString().split("T")[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

  };

  // ── Account-Löschung ───────────────────────────────────────────────────
  const handleDeleteAccount = async () => {
    if (deleteConfirmEmail.trim().toLowerCase() !== userEmail?.toLowerCase()) {
      toast({
        title: "E-Mail stimmt nicht überein",
        description: "Bitte gib deine E-Mail-Adresse zur Bestätigung ein.",
        variant: "destructive",
      });
      return;
    }

    if (!supabase) return;

    setDeleting(true);
    try {
      // 1. Familiendaten löschen (falls letztes Mitglied)
      if (familyId) {
        // Check if user is last member
        const { data: members } = await supabase
          .from("family_memberships")
          .select("user_id")
          .eq("family_id", familyId);

        if (members && members.length === 1) {
          // Last member → delete the whole family (cascades all data)
          await supabase.from("families").delete().eq("id", familyId);
        } else {
          // Just leave the family
          const { data: { user } } = await supabase.auth.getUser();
          if (user) {
            await supabase
              .from("family_memberships")
              .delete()
              .eq("user_id", user.id)
              .eq("family_id", familyId);
          }
        }
      }

      // 2. Auth user löschen
      const { error } = await supabase.rpc("delete_own_account");
      if (error) {
        // Fallback: sign out if RPC not available
        console.warn("delete_own_account RPC not found, signing out:", error);
        await supabase.auth.signOut();
        toast({
          title: "Du bist abgemeldet",
          description: "Das Konto selbst ließ sich nicht löschen, melde dich dafür bei info@koeven.de.",
        });
      } else {
        toast({
          title: "Dein Konto ist gelöscht",
          description: "Deine Daten wurden entfernt.",
        });
      }

      onAccountDeleted();
    } catch (err) {
      console.error("Delete account error:", err);
      toast({
        title: "Das Löschen hat nicht geklappt",
        description: "Versuch es später noch einmal.",
        variant: "destructive",
      });
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <div className="space-y-4">
        <Section title="Konto">
          {userEmail ? (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="min-w-0 truncate text-soft">{userEmail}</p>
              <Button variant="outline" size="sm" onClick={onSignOut}>Abmelden</Button>
            </div>
          ) : (
            <div className="space-y-3">
              <p className="text-soft">Eure Daten liegen nur auf diesem Gerät. Mit einem Konto seht ihr sie auf allen Geräten.</p>
              {supabase && <Button onClick={onSignIn}>Anmelden</Button>}
            </div>
          )}
        </Section>
        <Section title="Darstellung">
          <Segmented<Theme>
            label="Darstellung" value={theme} onChange={setTheme}
            options={[{ value: "auto", label: "Automatisch" }, { value: "light", label: "Hell" }, { value: "dark", label: "Dunkel" }]}
          />
        </Section>
      </div>

      <Section title="Deine Daten">
        <div className="divide-y">
          <div className="space-y-3 pb-4">
            <p className="text-soft">Termine, Listen, Essen, Aufgaben, Sterne und Notizen in einer JSON-Datei.</p>
            <Button variant="outline" onClick={handleExport}>Herunterladen</Button>
          </div>
          <div className="flex flex-col items-start pt-2">
            <Button variant="danger" className="-ml-4" onClick={() => setClearOpen(true)}>Kalender leeren</Button>
            {userEmail && <Button variant="danger" className="-ml-4" onClick={() => setDeleteOpen(true)}>Konto löschen</Button>}
            <Link to="/datenschutz" className="py-2 text-sm text-muted-foreground hover:text-foreground">Datenschutzerklärung</Link>
          </div>
        </div>
      </Section>

      <ConfirmDialog
        open={clearOpen} onOpenChange={setClearOpen} title="Kalender leeren?" action="Alle Termine löschen"
        description="Alle Termine der Familie werden endgültig gelöscht. Feiertage, Ferien, Geburtstage und Termine im Apple-Kalender bleiben."
        onConfirm={onClearCalendar}
      />
      <Dialog open={deleteOpen} onOpenChange={(o) => { setDeleteOpen(o); setDeleteConfirmEmail(""); }}>
        <DialogContent title="Konto löschen" className="sm:max-w-md">
          <DialogBody>
            <p className="text-soft">
              Das lässt sich nicht rückgängig machen. Bist du das letzte Mitglied mit Konto, werden auch alle Daten der Familie gelöscht.
            </p>
            <Field label="Gib zur Bestätigung deine E-Mail-Adresse ein">
              {(id) => <Input id={id} type="email" autoComplete="off" placeholder={userEmail ?? ""} value={deleteConfirmEmail} onChange={(e) => setDeleteConfirmEmail(e.target.value)} />}
            </Field>
          </DialogBody>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteOpen(false)}>Abbrechen</Button>
            <Button
              variant="destructive" onClick={handleDeleteAccount}
              disabled={deleting || deleteConfirmEmail.trim().toLowerCase() !== userEmail?.toLowerCase()}
            >
              {deleting && <Loader2 className="animate-spin" />}Endgültig löschen
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
