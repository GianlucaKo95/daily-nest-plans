import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { CalendarEvent, FamilyMember, RecurrenceType } from "@/types/planner";
import { MultiMemberSelect } from "./MultiMemberSelect";
import { Repeat, Clock } from "lucide-react";

interface EventEditDialogProps {
  event: CalendarEvent | null;
  members: FamilyMember[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (event: CalendarEvent) => void;
}

const recurrenceLabels: Record<RecurrenceType, string> = {
  none: "Keine Wiederholung",
  daily: "Täglich",
  weekly: "Wöchentlich",
  monthly: "Monatlich",
  yearly: "Jährlich",
};

export function EventEditDialog({
  event,
  members,
  open,
  onOpenChange,
  onSave,
}: EventEditDialogProps) {
  const [title, setTitle] = useState("");
  const [assignees, setAssignees] = useState<string[]>([]);
  const [recurrence, setRecurrence] = useState<RecurrenceType>("none");
  const [isAllDay, setIsAllDay] = useState(true);
  const [time, setTime] = useState("");
  const [endTime, setEndTime] = useState("");

  useEffect(() => {
    if (event) {
      setTitle(event.title);
      setAssignees(event.assignedTo);
      setRecurrence(event.recurrence);
      setIsAllDay(event.isAllDay);
      setTime(event.time || "");
      setEndTime(event.endTime || "");
    }
  }, [event]);

  const handleSave = () => {
    if (event && title.trim()) {
      onSave({
        ...event,
        title: title.trim(),
        assignedTo: assignees,
        recurrence,
        isAllDay,
        time: isAllDay ? undefined : time || undefined,
        endTime: isAllDay ? undefined : endTime || undefined,
      });
      onOpenChange(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Termin bearbeiten</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="title">Termin-Titel</Label>
            <Input
              id="title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Termin-Titel eingeben..."
            />
          </div>

          <div className="space-y-2">
            <Label>Zugewiesene Mitglieder</Label>
            <MultiMemberSelect
              members={members}
              value={assignees}
              onValueChange={setAssignees}
              placeholder="Mitglieder zuweisen..."
            />
          </div>

          <div className="space-y-2">
            <Label>Wiederholung</Label>
            <Select
              value={recurrence}
              onValueChange={(v) => setRecurrence(v as RecurrenceType)}
            >
              <SelectTrigger>
                <Repeat className="h-4 w-4 mr-2 text-muted-foreground" />
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {(Object.keys(recurrenceLabels) as RecurrenceType[]).map((key) => (
                  <SelectItem key={key} value={key}>
                    {recurrenceLabels[key]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-3">
            <div className="flex items-center space-x-2">
              <Switch
                id="all-day-edit"
                checked={isAllDay}
                onCheckedChange={setIsAllDay}
              />
              <Label htmlFor="all-day-edit">Ganztägig</Label>
            </div>
            {!isAllDay && (
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-muted-foreground" />
                <Input
                  type="time"
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                  className="w-[120px]"
                  placeholder="Start"
                />
                <span className="text-muted-foreground">–</span>
                <Input
                  type="time"
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  className="w-[120px]"
                  placeholder="Ende"
                />
              </div>
            )}
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Abbrechen
          </Button>
          <Button onClick={handleSave} disabled={!title.trim()}>
            Speichern
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
