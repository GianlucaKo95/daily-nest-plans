/**
 * PrivacyScreen
 *
 * DSGVO-konformer Screen mit:
 * - Datenexport (JSON-Download aller Familiendaten)
 * - Account-Löschung (löscht User + alle Familiendaten via Cascade)
 */

import { useState } from "react";
import { Download, Trash2, Shield, AlertTriangle, Loader2, ChevronRight, CalendarDays } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/lib/supabase";

interface PrivacyScreenProps {
  userEmail: string | null;
  familyId: string | null;
  onAccountDeleted: () => void;
  onClearCalendar?: () => void;
  // All data for export
  exportData: {
    familyMembers: unknown;
    events: unknown;
    routines: unknown;
    shoppingItems: unknown;
    meals: unknown;
    childTasks: unknown;
    rewards: unknown;
    redemptions: unknown;
    starHistory: unknown;
    stickyNotes: unknown;
    familySettings: unknown;
  };
}

export function PrivacyScreen({
  userEmail,
  familyId,
  onAccountDeleted,
  onClearCalendar,
  exportData,
}: PrivacyScreenProps) {
  const [deleteConfirmEmail, setDeleteConfirmEmail] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [showClearCalendarConfirm, setShowClearCalendarConfirm] = useState(false);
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
    a.download = `familienplaner-export-${new Date().toISOString().split("T")[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    toast({
      title: "Export erfolgreich",
      description: "Alle deine Daten wurden als JSON-Datei heruntergeladen.",
    });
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
          title: "Abgemeldet",
          description: "Bitte kontaktiere den Support zur vollständigen Löschung.",
        });
      } else {
        toast({
          title: "Account gelöscht",
          description: "Alle deine Daten wurden unwiderruflich gelöscht.",
        });
      }

      onAccountDeleted();
    } catch (err) {
      console.error("Delete account error:", err);
      toast({
        title: "Fehler bei der Löschung",
        description: "Bitte versuche es erneut oder kontaktiere den Support.",
        variant: "destructive",
      });
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">

      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center">
          <Shield className="h-5 w-5 text-primary" />
        </div>
        <div>
          <h2 className="text-lg font-bold text-foreground">Konto & Datenschutz</h2>
          <p className="text-sm text-muted-foreground">DSGVO-Rechte verwalten</p>
        </div>
      </div>

      {/* Info */}
      <Card>
        <CardContent className="pt-5 space-y-2">
          <p className="text-sm text-muted-foreground">
            Angemeldet als <span className="font-medium text-foreground">{userEmail}</span>
          </p>
          <p className="text-sm text-muted-foreground">
            Gemäß DSGVO hast du das Recht auf Auskunft, Datenübertragbarkeit und Löschung deiner Daten.
          </p>
        </CardContent>
      </Card>

      {/* Datenexport */}
      <Card className="card-hover">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base font-semibold">
            <Download className="h-4 w-4 text-primary" />
            Daten exportieren
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-sm text-muted-foreground">
            Lade alle deine Familiendaten als JSON-Datei herunter. Enthält: Familienmitglieder,
            Kalender-Events, Routinen, Einkaufsliste, Mahlzeiten, Aufgaben, Belohnungen und Notizen.
          </p>
          <Button onClick={handleExport} variant="outline" className="gap-2">
            <Download className="h-4 w-4" />
            Daten herunterladen
          </Button>
        </CardContent>
      </Card>

      {/* Kalender leeren */}
      {onClearCalendar && (
        <Card className="border-destructive/30">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base font-semibold text-destructive">
              <CalendarDays className="h-4 w-4" />
              Kalender leeren
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex gap-3 p-3 rounded-lg bg-destructive/5 border border-destructive/20">
              <AlertTriangle className="h-4 w-4 text-destructive shrink-0 mt-0.5" />
              <p className="text-sm text-destructive">
                Alle Termine werden unwiderruflich gelöscht. Feiertage und Geburtstage bleiben erhalten.
              </p>
            </div>
            {!showClearCalendarConfirm ? (
              <Button
                variant="outline"
                className="gap-2 border-destructive/30 text-destructive hover:bg-destructive hover:text-destructive-foreground"
                onClick={() => setShowClearCalendarConfirm(true)}
              >
                <Trash2 className="h-4 w-4" />
                Kalender leeren
                <ChevronRight className="h-4 w-4 ml-auto" />
              </Button>
            ) : (
              <div className="space-y-3">
                <p className="text-sm font-medium">Bist du sicher? Alle Termine werden gelöscht.</p>
                <div className="flex gap-2">
                  <Button
                    variant="destructive"
                    className="gap-2"
                    onClick={() => {
                      onClearCalendar();
                      setShowClearCalendarConfirm(false);
                    }}
                  >
                    <Trash2 className="h-4 w-4" />
                    Jetzt leeren
                  </Button>
                  <Button variant="outline" onClick={() => setShowClearCalendarConfirm(false)}>
                    Abbrechen
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Account löschen */}
      <Card className="border-destructive/30">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base font-semibold text-destructive">
            <Trash2 className="h-4 w-4" />
            Account löschen
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-3 p-3 rounded-lg bg-destructive/5 border border-destructive/20">
            <AlertTriangle className="h-4 w-4 text-destructive shrink-0 mt-0.5" />
            <p className="text-sm text-destructive">
              Diese Aktion ist unwiderruflich. Dein Account und alle zugehörigen Daten werden
              permanent gelöscht. Falls du das letzte Familienmitglied bist, werden alle
              Familiendaten ebenfalls gelöscht.
            </p>
          </div>

          {!showDeleteConfirm ? (
            <Button
              variant="outline"
              className="gap-2 border-destructive/30 text-destructive hover:bg-destructive hover:text-destructive-foreground"
              onClick={() => setShowDeleteConfirm(true)}
            >
              <Trash2 className="h-4 w-4" />
              Account löschen
              <ChevronRight className="h-4 w-4 ml-auto" />
            </Button>
          ) : (
            <div className="space-y-3">
              <p className="text-sm font-medium text-foreground">
                Gib zur Bestätigung deine E-Mail-Adresse ein:
              </p>
              <Input
                placeholder={userEmail ?? "deine@email.de"}
                value={deleteConfirmEmail}
                onChange={(e) => setDeleteConfirmEmail(e.target.value)}
                className="border-destructive/30 focus:border-destructive"
              />
              <div className="flex gap-2">
                <Button
                  variant="destructive"
                  onClick={handleDeleteAccount}
                  disabled={deleting || deleteConfirmEmail.trim().toLowerCase() !== userEmail?.toLowerCase()}
                  className="gap-2"
                >
                  {deleting && <Loader2 className="h-4 w-4 animate-spin" />}
                  Endgültig löschen
                </Button>
                <Button
                  variant="outline"
                  onClick={() => {
                    setShowDeleteConfirm(false);
                    setDeleteConfirmEmail("");
                  }}
                >
                  Abbrechen
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
