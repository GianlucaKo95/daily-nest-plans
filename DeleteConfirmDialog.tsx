import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Download, Upload, FileJson, CalendarDays, Cake } from "lucide-react";
import { CalendarEvent, FamilyMember } from "@/types/planner";
import {
  exportToJSON,
  exportToICal,
  importFromJSON,
  importFromICal,
  downloadFile,
} from "@/lib/calendarExport";
import { toast } from "sonner";

interface CalendarExportImportProps {
  events: CalendarEvent[];
  members: FamilyMember[];
  onImport: (events: CalendarEvent[]) => void;
}

type ImportEventType = "auto" | "default" | "birthday";

export function CalendarExportImport({
  events,
  members,
  onImport,
}: CalendarExportImportProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const importFormatRef = useRef<"json" | "ical">("json");
  const pendingEventsRef = useRef<CalendarEvent[]>([]);

  const [showTypeDialog, setShowTypeDialog] = useState(false);
  const [importEventType, setImportEventType] = useState<ImportEventType>("auto");

  const handleExportJSON = () => {
    const content = exportToJSON(events, members);
    downloadFile(content, "familienkalender.json", "application/json");
    toast.success("Kalender als JSON exportiert");
  };

  const handleExportICal = () => {
    const content = exportToICal(events);
    downloadFile(content, "familienkalender.ics", "text/calendar");
    toast.success("Kalender als iCal exportiert");
  };

  const handleImportClick = (format: "json" | "ical") => {
    importFormatRef.current = format;
    fileInputRef.current?.click();
  };

  const applyTypeOverride = (
    importedEvents: CalendarEvent[],
    type: ImportEventType
  ): CalendarEvent[] => {
    if (type === "auto") return importedEvents;

    return importedEvents.map((event) => {
      if (type === "birthday") {
        return {
          ...event,
          eventType: "birthday",
          recurrence: "yearly",
          isAllDay: true,
          time: undefined,
          endTime: undefined,
          assignedTo: [],
          birthYear: undefined,
        };
      }
      return { ...event, eventType: "default" };
    });
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const content = await file.text();
      let importedEvents: CalendarEvent[];

      if (importFormatRef.current === "json") {
        const result = importFromJSON(content);
        importedEvents = result.events;
      } else {
        importedEvents = importFromICal(content);
      }

      if (importedEvents.length === 0) {
        toast.error("Keine Termine in der Datei gefunden");
        return;
      }

      // For iCal imports: ask user for event type override
      if (importFormatRef.current === "ical") {
        pendingEventsRef.current = importedEvents;
        setImportEventType("auto");
        setShowTypeDialog(true);
      } else {
        onImport(importedEvents);
        toast.success(`${importedEvents.length} Termin${importedEvents.length !== 1 ? "e" : ""} importiert`);
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Import fehlgeschlagen");
    }

    e.target.value = "";
  };

  const handleConfirmImport = () => {
    const events = applyTypeOverride(pendingEventsRef.current, importEventType);
    onImport(events);
    setShowTypeDialog(false);
    toast.success(
      `${events.length} ${importEventType === "birthday" ? "Geburtstag" : "Termin"}${events.length !== 1 ? "e" : ""} importiert`
    );
  };

  return (
    <>
      <input
        ref={fileInputRef}
        type="file"
        accept=".json,.ics,.ical"
        className="hidden"
        onChange={handleFileChange}
      />

      {/* Import type dialog for iCal */}
      <Dialog open={showTypeDialog} onOpenChange={setShowTypeDialog}>
        <DialogContent className="sm:max-w-[400px]">
          <DialogHeader>
            <DialogTitle>iCal importieren</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <p className="text-sm text-muted-foreground">
              {pendingEventsRef.current.length} Einträge gefunden. Als welche Kategorie sollen diese importiert werden?
            </p>
            <div className="space-y-2">
              <Label>Ereignistyp</Label>
              <Select
                value={importEventType}
                onValueChange={(v) => setImportEventType(v as ImportEventType)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="auto">
                    <div className="flex items-center gap-2">
                      <CalendarDays className="h-4 w-4" />
                      Automatisch (aus Datei übernehmen)
                    </div>
                  </SelectItem>
                  <SelectItem value="default">
                    <div className="flex items-center gap-2">
                      <CalendarDays className="h-4 w-4" />
                      Alle als Termin importieren
                    </div>
                  </SelectItem>
                  <SelectItem value="birthday">
                    <div className="flex items-center gap-2">
                      <Cake className="h-4 w-4" />
                      Alle als Geburtstag importieren
                    </div>
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
            {importEventType === "birthday" && (
              <p className="text-xs text-muted-foreground bg-muted rounded-lg p-3">
                🎂 Alle Einträge werden als jährlich wiederkehrende Geburtstage importiert. Das Geburtsjahr wird automatisch aus dem Datum ermittelt, sofern möglich.
              </p>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowTypeDialog(false)}>
              Abbrechen
            </Button>
            <Button onClick={handleConfirmImport}>
              Importieren
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" size="sm" className="gap-2">
            <Download className="h-4 w-4" />
            Export / Import
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-48">
          <DropdownMenuItem onClick={handleExportJSON}>
            <FileJson className="h-4 w-4 mr-2" />
            Als JSON exportieren
          </DropdownMenuItem>
          <DropdownMenuItem onClick={handleExportICal}>
            <CalendarDays className="h-4 w-4 mr-2" />
            Als iCal exportieren
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={() => handleImportClick("json")}>
            <Upload className="h-4 w-4 mr-2" />
            JSON importieren
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => handleImportClick("ical")}>
            <Upload className="h-4 w-4 mr-2" />
            iCal importieren
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => handleImportClick("ical")}>
            <Cake className="h-4 w-4 mr-2" />
            Geburtstags-iCal importieren
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  );
}
