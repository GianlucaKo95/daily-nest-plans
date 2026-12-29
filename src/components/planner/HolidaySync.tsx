import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { Loader2, LocateFixed } from "lucide-react";
import {
  getPublicHolidays,
  fetchSchoolHolidays,
  getStateCode,
  GERMAN_STATES,
  type Holiday,
} from "@/lib/holidays";
import { CalendarEvent, FamilySettings, Updater } from "@/types/planner";
import { toLocalDate } from "@/lib/eventUtils";
import { Field, Section, SwitchRow } from "./parts";
import { generateUUID } from "@/lib/uuid";

interface HolidaySyncProps {
  events: CalendarEvent[];
  setEvents: Updater<CalendarEvent[]>;
  settings: FamilySettings;
  setSettings: Updater<FamilySettings>;
  hasSchoolChildren: boolean;
}

export function HolidaySync({ events, setEvents, settings, setSettings, hasSchoolChildren }: HolidaySyncProps) {
  const [loading,   setLoading]   = useState(false);
  const [locating,  setLocating]  = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const state         = settings.holidayState ?? "";
  const includeSchool = settings.holidayIncludeSchool ?? true;
  const includePublic = settings.holidayIncludePublic ?? true;
  const set = (patch: Partial<FamilySettings>) => setSettings((s) => ({ ...s, ...patch }));

  // ── Auto-detect state via Nominatim reverse geocoding ────────────────────
  const detectState = async () => {
    setLocating(true);
    setStatusMsg(null);
    try {
      const pos = await new Promise<GeolocationPosition>((res, rej) =>
        navigator.geolocation.getCurrentPosition(res, rej, { timeout: 8000 })
      );
      const { latitude, longitude } = pos.coords;
      const res = await fetch(
        `https://nominatim.openstreetmap.org/reverse?lat=${latitude}&lon=${longitude}&format=json`,
        { headers: { "User-Agent": "DailyNestFamilyPlanner/1.0" } }
      );
      const data = await res.json();
      const detectedState = data?.address?.state as string | undefined;
      if (detectedState && GERMAN_STATES.includes(detectedState)) {
        set({ holidayState: detectedState });
        setStatusMsg(`${detectedState} erkannt`);
      } else {
        setStatusMsg("Das Bundesland wurde nicht erkannt");
      }
    } catch {
      setStatusMsg("Der Standort ließ sich nicht bestimmen");
    } finally {
      setLocating(false);
    }
  };

  // ── Sync holidays into calendar ───────────────────────────────────────────
  const syncHolidays = async () => {
    if (!state) { setStatusMsg("Bitte zuerst Bundesland wählen"); return; }
    setLoading(true);
    setStatusMsg(null);

    const stateCode = getStateCode(state);
    const years     = [new Date().getFullYear(), new Date().getFullYear() + 1];

    try {
      const allHolidays: Holiday[] = [];

      for (const year of years) {
        if (includePublic) {
          allHolidays.push(...getPublicHolidays(year, stateCode));
        }
        if (includeSchool && hasSchoolChildren) {
          const school = await fetchSchoolHolidays(stateCode, year);
          allHolidays.push(...school);
        }
      }

      // Build new holiday events
      const newEvents: CalendarEvent[] = allHolidays.map((h) => ({
        id:          generateUUID(),
        title:       h.name,
        date:        toLocalDate(h.date),
        endDate:     h.endDate ? toLocalDate(h.endDate) : undefined,
        isAllDay:    true,
        recurrence:  "none" as const,
        assignedTo:  [],
        eventType:   "holiday" as const,
        source:      "holiday-sync" as const,
        category:    h.isSchoolHoliday ? "Schulferien" : "Feiertage",
      }));

      setEvents((prev) => [...prev.filter((e) => e.source !== "holiday-sync"), ...newEvents]);

      set({ holidayLastSync: new Date().toLocaleDateString("de-DE") });
      setStatusMsg(`${newEvents.length} Einträge übernommen`);
    } catch {
      setStatusMsg("Die Ferien ließen sich nicht laden, versuch es später noch einmal");
    } finally {
      setLoading(false);
    }
  };

  const removeHolidays = () => {
    setEvents((prev) => prev.filter((e) => e.source !== "holiday-sync"));
    set({ holidayLastSync: undefined });
    setStatusMsg("Aus dem Kalender entfernt");
  };

  const active = events.some((e) => e.source === "holiday-sync");

  return (
    <Section title="Feiertage und Ferien">
      <div className="space-y-4">
        <Field label="Bundesland">
          {(id) => (
            <div className="flex gap-2">
              <Select id={id} value={state} onValueChange={(holidayState) => set({ holidayState })} placeholder="Auswählen"
                options={GERMAN_STATES.map((s) => ({ value: s, label: s }))} />
              <Button variant="outline" size="icon" aria-label="Über den Standort erkennen" onClick={detectState} disabled={locating}>
                {locating ? <Loader2 className="animate-spin" /> : <LocateFixed />}
              </Button>
            </div>
          )}
        </Field>
        <SwitchRow label="Gesetzliche Feiertage" checked={includePublic} onChange={(v) => set({ holidayIncludePublic: v })} />
        {hasSchoolChildren && <SwitchRow label="Schulferien" checked={includeSchool} onChange={(v) => set({ holidayIncludeSchool: v })} />}
        <div className="flex flex-wrap items-center gap-2">
          <Button variant={active ? "outline" : "default"} onClick={syncHolidays} disabled={loading || !state}>
            {loading ? <><Loader2 className="animate-spin" />Wird geladen</> : active ? "Aktualisieren" : "In den Kalender"}
          </Button>
          {active && <Button variant="ghost" onClick={removeHolidays}>Entfernen</Button>}
          <span role="status" className="text-sm text-muted-foreground">
            {statusMsg ?? (active && settings.holidayLastSync ? `Stand ${settings.holidayLastSync.split(",")[0]}` : null)}
          </span>
        </div>
      </div>
    </Section>
  );
}
