/**
 * CalDAVSettingsCard
 *
 * UI for configuring CalDAV sync (Nextcloud / Synology / Generic).
 * Located in FamilyTab → Dienste view.
 */

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { useCalDAVSync, type CalDAVCalendar } from "@/hooks/useCalDAVSync";
import { useToast } from "@/hooks/use-toast";
import { Field, Section, SwitchRow } from "./parts";

interface CalDAVSettingsCardProps {
  familyId: string | null;
}

const SERVER_PRESETS: Record<string, { label: string; placeholder: string }> = {
  nextcloud: {
    label:       "Nextcloud",
    placeholder: "https://deine-nextcloud.de/remote.php/dav/calendars/username/",
  },
  synology: {
    label:       "Synology Calendar",
    placeholder: "https://deine-synology.de:5006/caldav/username/",
  },
  generic: {
    label:       "Anderer CalDAV Server",
    placeholder: "https://caldav.example.com/",
  },
};

export function CalDAVSettingsCard({ familyId }: CalDAVSettingsCardProps) {
  const { config, listCalendars, saveConfig, toggleEnabled } = useCalDAVSync(familyId);
  const { toast } = useToast();

  const [serverType,   setServerType]   = useState<string>("nextcloud");
  const [serverUrl,    setServerUrl]    = useState("");
  const [username,     setUsername]     = useState("");
  const [password,     setPassword]     = useState("");
  const [calendars,    setCalendars]    = useState<CalDAVCalendar[]>([]);
  const [selected,     setSelected]     = useState<CalDAVCalendar[]>([]);
  const [step,         setStep]         = useState<"credentials" | "calendars" | "done">("credentials");
  const [loading,      setLoading]      = useState(false);
  const [error,        setError]        = useState<string | null>(null);

  // Pre-fill from existing config
  useEffect(() => {
    if (!config) return;
    setServerType(config.serverType);
    setServerUrl(config.serverUrl);
    setUsername(config.username);
    setSelected(config.selectedCalendars);
    if (config.selectedCalendars.length > 0) setStep("done");
  }, [config]);

  const handleLoadCalendars = async () => {
    setLoading(true);
    setError(null);
    try {
      const found = await listCalendars(serverUrl.trim(), username.trim(), password.trim());
      if (found.length === 0) {
        setError("Dort gibt es keine Kalender, prüfe Adresse und Zugangsdaten");
      } else {
        setCalendars(found);
        setSelected(found); // select all by default
        setStep("calendars");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Verbindung fehlgeschlagen");
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (selected.length === 0) {
      setError("Bitte mindestens einen Kalender auswählen.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      await saveConfig(serverUrl.trim(), username.trim(), password.trim(), serverType, selected);
      setStep("done");
      setPassword(""); // clear password from state
      toast({ title: selected.length === 1 ? "1 Kalender ist verbunden" : `${selected.length} Kalender sind verbunden` });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Fehler beim Speichern");
    } finally {
      setLoading(false);
    }
  };

  const toggleCalendar = (cal: CalDAVCalendar) => {
    setSelected((prev) =>
      prev.some((c) => c.url === cal.url)
        ? prev.filter((c) => c.url !== cal.url)
        : [...prev, cal]
    );
  };

  return (
    <Section title="CalDAV-Kalender">
      <div className="space-y-4">
        {step === "done" && config ? (
          <>
            <SwitchRow
              label={`Mit ${SERVER_PRESETS[config.serverType]?.label ?? config.serverType} abgleichen`} hint="Alle 5 Minuten"
              checked={config.enabled} onChange={toggleEnabled}
            />
            <ul className="space-y-1.5">
              {config.selectedCalendars.map((cal) => (
                <li key={cal.url} className="flex items-center gap-2.5 text-soft">
                  <span className="size-2.5 rounded-full" style={{ backgroundColor: cal.color }} />{cal.displayName}
                </li>
              ))}
            </ul>
            <Button variant="outline" onClick={() => { setStep("credentials"); setCalendars([]); }}>Neu einrichten</Button>
          </>
        ) : (
          <>
            <form onSubmit={(e) => { e.preventDefault(); handleLoadCalendars(); }} className="space-y-4">
              <Field label="Server">
                {(id) => (
                  <Select id={id} value={serverType} onValueChange={setServerType}
                    options={Object.entries(SERVER_PRESETS).map(([value, preset]) => ({ value, label: preset.label }))} />
                )}
              </Field>
              <Field label="Adresse">{(id) => <Input id={id} type="url" placeholder={SERVER_PRESETS[serverType]?.placeholder} value={serverUrl} onChange={(e) => setServerUrl(e.target.value)} />}</Field>
              <Field label="Benutzername">{(id) => <Input id={id} autoComplete="username" value={username} onChange={(e) => setUsername(e.target.value)} />}</Field>
              <Field label="Passwort" hint="Wird in eurer Supabase-Datenbank gespeichert, damit der Abgleich läuft">
                {(id) => <Input id={id} type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />}
              </Field>
              {error && <p className="text-destructive">{error}</p>}
              <Button type="submit" variant={step === "calendars" ? "outline" : "default"} disabled={loading || !serverUrl || !username || !password}>
                {loading ? "Wird verbunden" : "Kalender laden"}
              </Button>
            </form>
            {step === "calendars" && calendars.length > 0 && (
              <div className="space-y-3 border-t pt-4">
                <h3 className="text-base">Welche Kalender?</h3>
                <div>
                  {calendars.map((cal) => (
                    <label key={cal.url} className="flex min-h-11 cursor-pointer items-center gap-3">
                      <Checkbox checked={selected.some((c) => c.url === cal.url)} onCheckedChange={() => toggleCalendar(cal)} />
                      <span className="size-2.5 rounded-full" style={{ backgroundColor: cal.color }} />
                      <span className="truncate">{cal.displayName}</span>
                    </label>
                  ))}
                </div>
                <Button onClick={handleSave} disabled={loading || selected.length === 0}>{loading ? "Wird gespeichert" : "Verbinden"}</Button>
              </div>
            )}
          </>
        )}
      </div>
    </Section>
  );
}
