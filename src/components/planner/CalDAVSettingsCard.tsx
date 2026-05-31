/**
 * CalDAVSettingsCard
 *
 * UI for configuring CalDAV sync (Nextcloud / Synology / Generic).
 * Located in FamilyTab → Dienste view.
 */

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { useCalDAVSync, CalDAVCalendar } from "@/hooks/useCalDAVSync";
import { useToast } from "@/hooks/use-toast";
import { CalendarDays, RefreshCw, ChevronDown, ChevronUp } from "lucide-react";
import { cn } from "@/lib/utils";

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
  const [collapsed,    setCollapsed]    = useState(false);

  // Pre-fill from existing config
  useState(() => {
    if (config) {
      setServerType(config.serverType);
      setServerUrl(config.serverUrl);
      setUsername(config.username);
      setSelected(config.selectedCalendars);
      if (config.selectedCalendars.length > 0) setStep("done");
    }
  });

  const handleLoadCalendars = async () => {
    setLoading(true);
    setError(null);
    try {
      const found = await listCalendars(serverUrl.trim(), username.trim(), password.trim());
      if (found.length === 0) {
        setError("Keine Kalender gefunden. Bitte URL und Zugangsdaten prüfen.");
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
      toast({ title: "Kalender verbunden!", description: `${selected.length} Kalender werden synchronisiert.` });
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
    <Card className="card-hover">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-base font-semibold">
            <CalendarDays className="h-4 w-4" />
            CalDAV Kalender
          </div>
          <div className="flex items-center gap-2">
            {config?.enabled && (
              <Switch
                checked={config.enabled}
                onCheckedChange={toggleEnabled}
                className="scale-90"
              />
            )}
            <button onClick={() => setCollapsed(!collapsed)}>
              {collapsed
                ? <ChevronDown className="h-4 w-4 text-muted-foreground" />
                : <ChevronUp   className="h-4 w-4 text-muted-foreground" />
              }
            </button>
          </div>
        </CardTitle>
      </CardHeader>

      {!collapsed && (
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Synchronisiere mit Nextcloud, Synology Calendar oder einem anderen CalDAV-Server.
          </p>

          {/* Step 1: Credentials */}
          {(step === "credentials" || step === "calendars") && (
            <div className="space-y-3">
              <div className="space-y-1.5">
                <Label className="text-xs">Server-Typ</Label>
                <Select value={serverType} onValueChange={setServerType}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(SERVER_PRESETS).map(([key, preset]) => (
                      <SelectItem key={key} value={key}>{preset.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <form onSubmit={(e) => { e.preventDefault(); handleLoadCalendars(); }} className="space-y-3">
                <div className="space-y-1.5">
                  <Label className="text-xs">Server-URL</Label>
                  <Input
                    type="url"
                    placeholder={SERVER_PRESETS[serverType]?.placeholder}
                    value={serverUrl}
                    onChange={(e) => setServerUrl(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Benutzername</Label>
                  <Input
                    type="text"
                    placeholder="username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    autoComplete="username"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Passwort</Label>
                  <Input
                    type="password"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete="current-password"
                  />
                </div>

                {error && <p className="text-xs text-destructive">{error}</p>}

                <Button type="submit" disabled={loading || !serverUrl || !username || !password} className="w-full gap-2">
                  {loading ? <><RefreshCw className="h-4 w-4 animate-spin" />Verbinde...</> : "Kalender laden"}
                </Button>
              </form>
            </div>
          )}

          {/* Step 2: Calendar selection */}
          {step === "calendars" && calendars.length > 0 && (
            <div className="space-y-3 border-t pt-3">
              <p className="text-sm font-medium">Welche Kalender synchronisieren?</p>
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {calendars.map((cal) => (
                  <label
                    key={cal.url}
                    className="flex items-center gap-3 p-2 rounded-lg hover:bg-muted cursor-pointer"
                  >
                    <Checkbox
                      checked={selected.some((c) => c.url === cal.url)}
                      onCheckedChange={() => toggleCalendar(cal)}
                    />
                    <div
                      className="w-3 h-3 rounded-full shrink-0"
                      style={{ backgroundColor: cal.color }}
                    />
                    <span className="text-sm truncate">{cal.displayName}</span>
                  </label>
                ))}
              </div>
              <Button
                onClick={handleSave}
                disabled={loading || selected.length === 0}
                className="w-full gap-2"
              >
                {loading ? <><RefreshCw className="h-4 w-4 animate-spin" />Speichere...</> : `${selected.length} Kalender verbinden`}
              </Button>
            </div>
          )}

          {/* Done state */}
          {step === "done" && config && (
            <div className="space-y-3">
              <div className="p-3 rounded-lg bg-green-50 dark:bg-green-950/30 border border-green-200 dark:border-green-800">
                <p className="text-sm font-medium text-green-700 dark:text-green-400">
                  ✓ Verbunden mit {SERVER_PRESETS[config.serverType]?.label ?? config.serverType}
                </p>
                <p className="text-xs text-green-600 dark:text-green-500 mt-0.5">
                  {config.selectedCalendars.length} Kalender synchronisiert
                </p>
              </div>
              <div className="space-y-1">
                {config.selectedCalendars.map((cal) => (
                  <div key={cal.url} className="flex items-center gap-2 text-xs text-muted-foreground">
                    <div className="w-2 h-2 rounded-full" style={{ backgroundColor: cal.color }} />
                    {cal.displayName}
                  </div>
                ))}
              </div>
              <Button
                variant="outline"
                className="w-full text-sm"
                onClick={() => { setStep("credentials"); setCalendars([]); }}
              >
                Neu konfigurieren
              </Button>
            </div>
          )}

          <p className="text-[0.65rem] text-muted-foreground">
            Zugangsdaten werden verschlüsselt gespeichert. Sync alle 5 Minuten.
          </p>
        </CardContent>
      )}
    </Card>
  );
}
