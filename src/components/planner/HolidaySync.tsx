import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { CalendarDays, RefreshCw, MapPin, Loader2 } from "lucide-react";
import {
  getPublicHolidays,
  fetchSchoolHolidays,
  getStateCode,
  GERMAN_STATES,
  type Holiday,
} from "@/lib/holidays";
import { CalendarEvent, FamilySettings } from "@/types/planner";
import { generateUUID } from "@/lib/uuid";

interface HolidaySyncProps {
  events: CalendarEvent[];
  onEventsChange: (events: CalendarEvent[]) => void;
  familySettings: FamilySettings;
  onFamilySettingsChange: (s: FamilySettings) => void;
  hasSchoolChildren: boolean;
}

export function HolidaySync({
  events,
  onEventsChange,
  familySettings,
  onFamilySettingsChange,
  hasSchoolChildren,
}: HolidaySyncProps) {
  const [loading,       setLoading]       = useState(false);
  const [locating,      setLocating]      = useState(false);
  const [lastSync,      setLastSync]      = useState<string | null>(
    familySettings.holidayLastSync ?? null
  );
  const [statusMsg,     setStatusMsg]     = useState<string | null>(null);

  const state          = familySettings.holidayState ?? "";
  const includeSchool  = familySettings.holidayIncludeSchool ?? true;
  const includePublic  = familySettings.holidayIncludePublic ?? true;

  const setState = (s: string) =>
    onFamilySettingsChange({ ...familySettings, holidayState: s });
  const setIncludeSchool = (v: boolean) =>
    onFamilySettingsChange({ ...familySettings, holidayIncludeSchool: v });
  const setIncludePublic = (v: boolean) =>
    onFamilySettingsChange({ ...familySettings, holidayIncludePublic: v });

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
        setState(detectedState);
        setStatusMsg(`📍 ${detectedState} erkannt`);
      } else {
        setStatusMsg("Bundesland konnte nicht erkannt werden");
      }
    } catch {
      setStatusMsg("Standortbestimmung fehlgeschlagen");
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

      // Remove old auto-generated holiday events
      const withoutHolidays = events.filter(
        (e) => e.source !== "holiday-sync"
      );

      // Build new holiday events
      const newEvents: CalendarEvent[] = allHolidays.map((h) => ({
        id:          generateUUID(),
        title:       h.name,
        date:        h.date,
        endDate:     h.endDate,
        isAllDay:    true,
        recurrence:  "none" as const,
        assignedTo:  [],
        eventType:   "holiday" as const,
        source:      "holiday-sync" as const,
        category:    h.isSchoolHoliday ? "Schulferien" : "Feiertage",
      }));

      onEventsChange([...withoutHolidays, ...newEvents]);

      const now = new Date().toLocaleString("de-DE");
      setLastSync(now);
      onFamilySettingsChange({
        ...familySettings,
        holidayState:          state,
        holidayLastSync:       now,
        holidayIncludeSchool:  includeSchool,
        holidayIncludePublic:  includePublic,
      });

      setStatusMsg(`✓ ${newEvents.length} Feiertage/Ferien importiert`);
    } catch (err) {
      setStatusMsg("Fehler beim Laden der Ferien");
    } finally {
      setLoading(false);
    }
  };

  const removeHolidays = () => {
    onEventsChange(events.filter((e) => e.source !== "holiday-sync"));
    setLastSync(null);
    onFamilySettingsChange({ ...familySettings, holidayLastSync: undefined });
    setStatusMsg("Feiertage entfernt");
  };

  return (
    <Card className="card-hover">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-lg">
          <CalendarDays className="h-5 w-5 text-primary" />
          Feiertage & Ferien
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">

        {/* State selector + auto-detect */}
        <div className="space-y-1.5">
          <Label>Bundesland</Label>
          <div className="flex gap-2">
            <Select value={state} onValueChange={setState}>
              <SelectTrigger className="flex-1">
                <SelectValue placeholder="Bundesland wählen…" />
              </SelectTrigger>
              <SelectContent>
                {GERMAN_STATES.map((s) => (
                  <SelectItem key={s} value={s}>{s}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button
              variant="outline"
              size="icon"
              title="Standort automatisch erkennen"
              onClick={detectState}
              disabled={locating}
            >
              {locating ? <Loader2 className="h-4 w-4 animate-spin" /> : <MapPin className="h-4 w-4" />}
            </Button>
          </div>
        </div>

        {/* Options */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <Label className="cursor-pointer">Gesetzliche Feiertage</Label>
            <Switch checked={includePublic} onCheckedChange={setIncludePublic} />
          </div>
          {hasSchoolChildren && (
            <div className="flex items-center justify-between">
              <Label className="cursor-pointer">Schulferien</Label>
              <Switch checked={includeSchool} onCheckedChange={setIncludeSchool} />
            </div>
          )}
        </div>

        {/* Status */}
        {statusMsg && (
          <p className="text-sm text-muted-foreground">{statusMsg}</p>
        )}
        {lastSync && !statusMsg && (
          <p className="text-xs text-muted-foreground">
            Zuletzt synchronisiert: {lastSync}
          </p>
        )}

        {/* Actions */}
        <div className="flex gap-2">
          <Button
            className="flex-1 gap-2"
            onClick={syncHolidays}
            disabled={loading || !state}
          >
            {loading
              ? <><Loader2 className="h-4 w-4 animate-spin" /> Lädt…</>
              : <><RefreshCw className="h-4 w-4" /> Jetzt synchronisieren</>
            }
          </Button>
          {events.some((e) => e.source === "holiday-sync") && (
            <Button variant="outline" onClick={removeHolidays}>
              Entfernen
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
