import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Dialog, DialogBody, DialogContent, DialogFooter } from "@/components/ui/dialog";
import { Select } from "@/components/ui/select";
import { Download, MoreHorizontal, Upload } from "lucide-react";
import { Field } from "./parts";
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
        onImport(importedEvents.map((e) => ({ ...e, date: new Date(e.date) })));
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
      <input ref={fileInputRef} type="file" accept=".json,.ics,.ical" className="hidden" onChange={handleFileChange} />

      <Dialog open={showTypeDialog} onOpenChange={setShowTypeDialog}>
        <DialogContent title="Kalenderdatei importieren" className="sm:max-w-sm">
          <DialogBody>
            <Field
              label={`${pendingEventsRef.current.length} Einträge übernehmen als`}
              hint={importEventType === "birthday" ? "Die Einträge wiederholen sich dann jedes Jahr" : undefined}
            >
              {(id) => (
                <Select id={id} value={importEventType} onValueChange={setImportEventType} options={[
                  { value: "auto", label: "Wie in der Datei" }, { value: "default", label: "Termine" }, { value: "birthday", label: "Geburtstage" },
                ]} />
              )}
            </Field>
          </DialogBody>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowTypeDialog(false)}>Abbrechen</Button>
            <Button onClick={handleConfirmImport}>Importieren</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" aria-label="Importieren und exportieren"><MoreHorizontal /></Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuItem onSelect={() => handleImportClick("ical")}><Upload />Kalenderdatei importieren</DropdownMenuItem>
          <DropdownMenuItem onSelect={() => handleImportClick("json")}><Upload />JSON importieren</DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={handleExportICal}><Download />Als Kalenderdatei exportieren</DropdownMenuItem>
          <DropdownMenuItem onSelect={handleExportJSON}><Download />Als JSON exportieren</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  );
}
