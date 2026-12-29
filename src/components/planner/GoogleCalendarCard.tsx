import { useState } from "react";
import { formatDistanceToNow } from "date-fns";
import { de } from "date-fns/locale";
import type { CalendarEvent, Updater } from "@/types/planner";
import type { EventActions } from "@/hooks/useEventActions";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { Field, Section, SwitchRow } from "./parts";

export function GoogleCalendarCard({ google, setEvents }: { google: EventActions["google"]; setEvents: Updater<CalendarEvent[]> }) {
  const { state, connect, disconnect, selectCalendar, syncFromGoogle } = google;
  const [autoSync, setAutoSync] = useState(localStorage.getItem("google-auto-sync") === "true");

  if (!state.connected) {
    return (
      <Section title="Google Kalender">
        <p className="mb-4 text-soft">Neue Termine erscheinen dann auch bei Google, und Termine von dort lassen sich übernehmen.</p>
        <Button variant="outline" onClick={connect}>
          <svg viewBox="0 0 24 24" aria-hidden>
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
              </svg>
          Mit Google verbinden
        </Button>
      </Section>
    );
  }

  return (
    <Section title="Google Kalender" action={<Button variant="ghost" size="sm" onClick={disconnect}>Trennen</Button>}>
      <div className="space-y-4">
        {state.calendars.length > 0 && (
          <Field label="Kalender">
            {(id) => (
              <Select id={id} value={state.selectedCalendarId ?? undefined} onValueChange={selectCalendar} placeholder="Auswählen"
                options={state.calendars.map((c) => ({ value: c.id, label: c.summary }))} />
            )}
          </Field>
        )}
        <SwitchRow
          label="Beim Öffnen abgleichen" checked={autoSync}
          onChange={(v) => { setAutoSync(v); localStorage.setItem("google-auto-sync", String(v)); }}
        />
        <div className="flex items-center gap-3">
          <Button variant="outline" onClick={() => syncFromGoogle(setEvents)} disabled={state.syncing || !state.selectedCalendarId}>
            {state.syncing ? "Wird abgeglichen" : "Jetzt abgleichen"}
          </Button>
          {state.lastSync && <span className="text-sm text-muted-foreground">Zuletzt vor {formatDistanceToNow(state.lastSync, { locale: de })}</span>}
        </div>
        {state.error && <p className="text-destructive">Der Abgleich hat nicht geklappt</p>}
      </div>
    </Section>
  );
}
