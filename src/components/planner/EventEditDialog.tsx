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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { CalendarEvent, FamilyMember, RecurrenceType } from "@/types/planner";
import { MultiMemberSelect } from "./MultiMemberSelect";
import { Repeat } from "lucide-react";

interface EventEditDialogProps {
  event: CalendarEvent | null;
  members: FamilyMember[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (event: CalendarEvent) => void;
}

const recurrenceLabels: Record<RecurrenceType, string> = {
  none: "Does not repeat",
  daily: "Daily",
  weekly: "Weekly",
  monthly: "Monthly",
  yearly: "Yearly",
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

  useEffect(() => {
    if (event) {
      setTitle(event.title);
      setAssignees(event.assignedTo);
      setRecurrence(event.recurrence);
    }
  }, [event]);

  const handleSave = () => {
    if (event && title.trim()) {
      onSave({
        ...event,
        title: title.trim(),
        assignedTo: assignees,
        recurrence,
      });
      onOpenChange(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Edit Event</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="title">Event Title</Label>
            <Input
              id="title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Enter event title..."
            />
          </div>

          <div className="space-y-2">
            <Label>Assigned Members</Label>
            <MultiMemberSelect
              members={members}
              value={assignees}
              onValueChange={setAssignees}
              placeholder="Assign members..."
            />
          </div>

          <div className="space-y-2">
            <Label>Recurrence</Label>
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
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={!title.trim()}>
            Save Changes
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
