import { useRef } from "react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Download, Upload, FileJson, CalendarDays } from "lucide-react";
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

export function CalendarExportImport({
  events,
  members,
  onImport,
}: CalendarExportImportProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const importFormatRef = useRef<"json" | "ical">("json");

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

      onImport(importedEvents);
      toast.success(`${importedEvents.length} Termin${importedEvents.length !== 1 ? "e" : ""} importiert`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Import fehlgeschlagen");
    }

    // Reset file input
    e.target.value = "";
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
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  );
}
