/**
 * PushPermissionDialog
 *
 * Shows once on first PWA launch to request push notification permission.
 * Only shown when:
 * - User is authenticated and has a family
 * - Notification permission is not yet granted/denied
 * - App is running as PWA (standalone) or in browser
 * - Never shown before (tracked in localStorage)
 */

import { useState, useEffect } from "react";
import { Bell, BellOff, X } from "lucide-react";
import { Button } from "@/components/ui/button";

const STORAGE_KEY = "family-planner-push-asked";

interface PushPermissionDialogProps {
  onAccept: () => Promise<void>;
  onDecline: () => void;
}

export function PushPermissionDialog({ onAccept, onDecline }: PushPermissionDialogProps) {
  const [visible, setVisible] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    // Don't show if:
    // - Already asked
    // - Browser doesn't support notifications
    // - Permission already decided
    if (localStorage.getItem(STORAGE_KEY)) return;
    if (!("Notification" in window)) return;
    if (Notification.permission !== "default") return;

    // Small delay so app loads first
    const timer = setTimeout(() => setVisible(true), 1500);
    return () => clearTimeout(timer);
  }, []);

  const handleAccept = async () => {
    setLoading(true);
    localStorage.setItem(STORAGE_KEY, "accepted");
    await onAccept();
    setLoading(false);
    setVisible(false);
  };

  const handleDecline = () => {
    localStorage.setItem(STORAGE_KEY, "declined");
    setVisible(false);
    onDecline();
  };

  if (!visible) return null;

  return (
    <div className="fixed inset-0 z-[99998] flex items-end justify-center p-4 bg-black/40"
      style={{ backdropFilter: "blur(4px)" }}>
      <div
        className="w-full max-w-sm bg-card rounded-2xl shadow-2xl overflow-hidden animate-slide-in"
        style={{ animationDuration: "0.3s" }}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-5 pb-3">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center">
              <Bell className="h-5 w-5 text-primary" />
            </div>
            <div>
              <h2 className="font-bold text-foreground">Benachrichtigungen</h2>
              <p className="text-xs text-muted-foreground">Familienplaner</p>
            </div>
          </div>
          <button
            onClick={handleDecline}
            className="h-8 w-8 flex items-center justify-center rounded-lg text-muted-foreground hover:bg-muted transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="px-5 pb-2 space-y-3">
          <p className="text-sm text-foreground">
            Möchtest du benachrichtigt werden wenn Familienmitglieder Termine, Einkäufe
            oder andere Inhalte ändern?
          </p>
          <div className="space-y-1.5">
            {[
              "📅 Neue Kalender-Termine",
              "🛒 Einkaufsliste geändert",
              "⭐ Aufgaben & Routinen",
              "🍽️ Mahlzeiten aktualisiert",
            ].map((item) => (
              <div key={item} className="flex items-center gap-2 text-sm text-muted-foreground">
                <span>{item}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Actions */}
        <div className="p-5 pt-3 flex flex-col gap-2">
          <Button
            onClick={handleAccept}
            disabled={loading}
            className="w-full gap-2"
          >
            <Bell className="h-4 w-4" />
            {loading ? "Wird eingerichtet..." : "Benachrichtigungen erlauben"}
          </Button>
          <Button
            variant="ghost"
            onClick={handleDecline}
            className="w-full text-muted-foreground gap-2"
          >
            <BellOff className="h-4 w-4" />
            Nicht jetzt
          </Button>
        </div>
      </div>
    </div>
  );
}
