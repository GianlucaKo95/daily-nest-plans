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
import { Routine, FamilyMember, RoutineTime } from "@/types/planner";
import { MemberSelect } from "./MemberSelect";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Sun, Moon } from "lucide-react";

interface RoutineEditDialogProps {
  routine: Routine | null;
  members: FamilyMember[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (routine: Routine) => void;
}

export function RoutineEditDialog({
  routine,
  members,
  open,
  onOpenChange,
  onSave,
}: RoutineEditDialogProps) {
  const [title, setTitle] = useState("");
  const [assignee, setAssignee] = useState<string | undefined>();
  const [routineTime, setRoutineTime] = useState<RoutineTime>("morning");

  useEffect(() => {
    if (routine) {
      setTitle(routine.title);
      setAssignee(routine.assignedTo);
      setRoutineTime(routine.routineTime);
    }
  }, [routine]);

  const handleSave = () => {
    if (routine && title.trim()) {
      onSave({
        ...routine,
        title: title.trim(),
        assignedTo: assignee,
        routineTime,
      });
      onOpenChange(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Routine bearbeiten</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="title">Routinen-Titel</Label>
            <Input
              id="title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Routinen-Titel eingeben..."
            />
          </div>

          <div className="space-y-2">
            <Label>Zugewiesen an (Kind)</Label>
            <MemberSelect
              members={members}
              value={assignee}
              onValueChange={setAssignee}
              placeholder="Kind zuweisen..."
            />
          </div>

          <div className="space-y-2">
            <Label>Tageszeit</Label>
            <Tabs value={routineTime} onValueChange={(v) => setRoutineTime(v as RoutineTime)} className="w-full">
              <TabsList className="w-full grid grid-cols-2">
                <TabsTrigger value="morning" className="gap-2">
                  <Sun className="h-4 w-4" />
                  Morgens
                </TabsTrigger>
                <TabsTrigger value="evening" className="gap-2">
                  <Moon className="h-4 w-4" />
                  Abends
                </TabsTrigger>
              </TabsList>
            </Tabs>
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