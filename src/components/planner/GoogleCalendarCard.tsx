/**
 * GoogleCalendarCard
 *
 * UI for connecting, configuring and syncing Google Calendar.
 * Lives in the Familie-Tab → Teilen.
 */

import { Calendar, RefreshCw, Unlink, ChevronDown, Check, Loader2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { useState } from "react";
import { CalendarEvent } from "@/types/planner";
import { useGoogleCalendar } from "@/hooks/useGoogleCalendar";
import { formatDistanceToNow } from "date-fns";
import { de } from "date-fns/locale";

interface GoogleCalendarCardProps {
  events: CalendarEvent[];
  onEventsChange: (events: CalendarEvent[]) => void;
}

export function GoogleCalendarCard({ events, onEventsChange }: GoogleCalendarCardProps) {
  const {
    state,
    connect,
    disconnect,
    selectCalendar,
    syncFromGoogle,
    pushEventToGoogle,
  } = useGoogleCalendar();

  const [showCalendars, setShowCalendars] = useState(false);
  const [autoSync, setAutoSync] = useState(
    localStorage.getItem("google-auto-sync") === "true"
  );

  const handleAutoSync = (val: boolean) => {
    setAutoSync(val);
    localStorage.setItem("google-auto-sync", String(val));
  };

  const handleSync = () => syncFromGoogle(events, onEventsChange);

  return (
    <Card className="card-hover">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base font-semibold">
          <Calendar className="h-4 w-4 text-[#4285F4]" />
          Google Kalender
        </CardTitle>
      </CardHeader>

      <CardContent className="space-y-4">
        {!state.connected ? (
          <>
            <p className="text-sm text-muted-foreground">
              Verbinde deinen Google Kalender um Events bidirektional zu synchronisieren —
              Änderungen im Familienplaner erscheinen direkt in Google Kalender und umgekehrt.
            </p>
            <Button onClick={connect} className="w-full gap-2" variant="outline">
              <svg viewBox="0 0 24 24" className="h-4 w-4">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
              </svg>
              Mit Google verbinden
            </Button>
          </>
        ) : (
          <>
            {/* Status */}
            <div className="flex items-center justify-between p-3 rounded-xl bg-green-50 dark:bg-green-950/30 border border-green-200 dark:border-green-800">
              <div className="flex items-center gap-2">
                <div className="h-2 w-2 rounded-full bg-green-500 animate-pulse" />
                <span className="text-sm font-medium text-green-700 dark:text-green-400">
                  Verbunden
                </span>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={disconnect}
                className="text-muted-foreground hover:text-destructive gap-1 h-7"
              >
                <Unlink className="h-3 w-3" />
                Trennen
              </Button>
            </div>

            {/* Calendar selector */}
            {state.calendars.length > 0 && (
              <div className="space-y-2">
                <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                  Kalender
                </Label>
                <button
                  onClick={() => setShowCalendars(!showCalendars)}
                  className="w-full flex items-center justify-between p-3 rounded-xl border bg-muted/50 text-sm"
                >
                  <span className="truncate">
                    {state.calendars.find((c) => c.id === state.selectedCalendarId)?.summary
                      ?? "Kalender wählen"}
                  </span>
                  <ChevronDown className={cn("h-4 w-4 shrink-0 transition-transform", showCalendars && "rotate-180")} />
                </button>
                {showCalendars && (
                  <div className="border rounded-xl overflow-hidden">
                    {state.calendars.map((cal) => (
                      <button
                        key={cal.id}
                        onClick={() => { selectCalendar(cal.id); setShowCalendars(false); }}
                        className="w-full flex items-center justify-between px-3 py-2.5 text-sm hover:bg-muted transition-colors"
                      >
                        <span className="truncate">{cal.summary}</span>
                        {cal.id === state.selectedCalendarId && (
                          <Check className="h-4 w-4 text-primary shrink-0" />
                        )}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Auto sync toggle */}
            <div className="flex items-center justify-between p-3 rounded-xl bg-muted">
              <div>
                <Label className="text-sm font-medium">Automatisch synchronisieren</Label>
                <p className="text-xs text-muted-foreground">Beim Öffnen der App</p>
              </div>
              <Switch checked={autoSync} onCheckedChange={handleAutoSync} />
            </div>

            {/* Manual sync */}
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium">Manuell synchronisieren</p>
                {state.lastSync && (
                  <p className="text-xs text-muted-foreground">
                    Zuletzt vor {formatDistanceToNow(state.lastSync, { locale: de })}
                  </p>
                )}
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={handleSync}
                disabled={state.syncing || !state.selectedCalendarId}
                className="gap-2"
              >
                {state.syncing
                  ? <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  : <RefreshCw className="h-3.5 w-3.5" />
                }
                Sync
              </Button>
            </div>

            {state.error && (
              <p className="text-xs text-destructive">{state.error}</p>
            )}

            <p className="text-xs text-muted-foreground border-t pt-3">
              🔒 Deine Google-Daten verlassen nie deinen Browser direkt.
              Die App kommuniziert nur mit der offiziellen Google Calendar API.
            </p>
          </>
        )}
      </CardContent>
    </Card>
  );
}
