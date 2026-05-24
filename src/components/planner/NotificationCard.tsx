/**
 * NotificationCard
 * Shows push notification toggle in the Family tab settings.
 */

import { Bell, BellOff, Loader2, BellRing } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { usePushNotifications, PushStatus } from "@/hooks/usePushNotifications";

interface NotificationCardProps {
  familyId: string | null;
  userId: string | null;
}

function StatusInfo({ status }: { status: PushStatus }) {
  const config: Record<PushStatus, { text: string; color: string }> = {
    idle:        { text: "Benachrichtigungen deaktiviert", color: "text-muted-foreground" },
    loading:     { text: "Wird eingerichtet...",           color: "text-yellow-500" },
    granted:     { text: "Benachrichtigungen aktiv",       color: "text-green-500" },
    denied:      { text: "Zugriff verweigert – bitte in den Browser-Einstellungen erlauben", color: "text-destructive" },
    unsupported: { text: "Nicht unterstützt in diesem Browser", color: "text-muted-foreground" },
  };
  const { text, color } = config[status];
  return <p className={`text-xs ${color}`}>{text}</p>;
}

export function NotificationCard({ familyId, userId }: NotificationCardProps) {
  const { status, isSubscribed, subscribe, unsubscribe } = usePushNotifications(familyId, userId);

  const isUnsupported = status === "unsupported";
  const isLoading = status === "loading";

  return (
    <Card className="card-hover">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base font-semibold">
          <BellRing className="h-4 w-4 text-primary" />
          Push-Benachrichtigungen
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-sm text-muted-foreground">
          Erhalte sofortige Benachrichtigungen wenn Familienmitglieder Kalender, Einkaufsliste,
          Mahlzeiten, Aufgaben oder andere Inhalte ändern — auch wenn die App geschlossen ist.
        </p>

        <div className="flex items-center justify-between p-3 rounded-xl bg-muted">
          <div className="space-y-1">
            <Label className="text-sm font-medium">
              {isSubscribed ? "Benachrichtigungen an" : "Benachrichtigungen aus"}
            </Label>
            <StatusInfo status={status} />
          </div>
          <div className="flex items-center gap-2">
            {isLoading && <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />}
            <Switch
              checked={isSubscribed}
              disabled={isLoading || isUnsupported}
              onCheckedChange={(checked) => checked ? subscribe() : unsubscribe()}
            />
          </div>
        </div>

        {isSubscribed && (
          <div className="space-y-2">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
              Benachrichtigungen für
            </p>
            {[
              "📅 Kalender-Events",
              "🛒 Einkaufsliste",
              "🍽️ Mahlzeiten",
              "⭐ Routinen & Aufgaben",
              "🎁 Belohnungen",
              "📝 Notizen",
              "👨‍👩‍👧 Familienmitglieder",
            ].map((item) => (
              <div key={item} className="flex items-center gap-2 text-sm text-muted-foreground">
                <span>{item}</span>
              </div>
            ))}
          </div>
        )}

        <p className="text-xs text-muted-foreground border-t pt-3">
          🔒 Benachrichtigungen werden direkt zwischen deinem Gerät und Supabase übertragen.
          Du kannst sie jederzeit deaktivieren.
        </p>
      </CardContent>
    </Card>
  );
}