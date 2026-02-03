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
    downloadFile(content, "family-calendar.json", "application/json");
    toast.success("Calendar exported as JSON");
  };

  const handleExportICal = () => {
    const content = exportToICal(events);
    downloadFile(content, "family-calendar.ics", "text/calendar");
    toast.success("Calendar exported as iCal");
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
        toast.error("No events found in the file");
        return;
      }

      onImport(importedEvents);
      toast.success(`Imported ${importedEvents.length} event${importedEvents.length !== 1 ? "s" : ""}`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to import file");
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
            Export as JSON
          </DropdownMenuItem>
          <DropdownMenuItem onClick={handleExportICal}>
            <CalendarDays className="h-4 w-4 mr-2" />
            Export as iCal
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={() => handleImportClick("json")}>
            <Upload className="h-4 w-4 mr-2" />
            Import JSON
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => handleImportClick("ical")}>
            <Upload className="h-4 w-4 mr-2" />
            Import iCal
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  );
}
