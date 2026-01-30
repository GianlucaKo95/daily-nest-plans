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
import { Task, FamilyMember } from "@/types/planner";
import { MemberSelect } from "./MemberSelect";

interface TaskEditDialogProps {
  task: Task | null;
  members: FamilyMember[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (task: Task) => void;
}

export function TaskEditDialog({
  task,
  members,
  open,
  onOpenChange,
  onSave,
}: TaskEditDialogProps) {
  const [title, setTitle] = useState("");
  const [assignee, setAssignee] = useState<string | undefined>();

  useEffect(() => {
    if (task) {
      setTitle(task.title);
      setAssignee(task.assignedTo);
    }
  }, [task]);

  const handleSave = () => {
    if (task && title.trim()) {
      onSave({
        ...task,
        title: title.trim(),
        assignedTo: assignee,
      });
      onOpenChange(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Edit Task</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="title">Task Title</Label>
            <Input
              id="title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Enter task title..."
            />
          </div>

          <div className="space-y-2">
            <Label>Assigned To</Label>
            <MemberSelect
              members={members}
              value={assignee}
              onValueChange={setAssignee}
              placeholder="Assign to member..."
            />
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
