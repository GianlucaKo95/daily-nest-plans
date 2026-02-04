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
import { Textarea } from "@/components/ui/textarea";
import { MealPlan, MealType, FamilyMember } from "@/types/planner";
import { MemberSelect } from "./MemberSelect";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { format } from "date-fns";

interface MealEditDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  meal: MealPlan | null;
  members: FamilyMember[];
  onSave: (meal: MealPlan) => void;
  onDelete?: (id: string) => void;
  defaultDate?: Date;
  defaultMealType?: MealType;
}

const mealTypes: { value: MealType; label: string; emoji: string }[] = [
  { value: "breakfast", label: "Breakfast", emoji: "🍳" },
  { value: "lunch", label: "Lunch", emoji: "🥗" },
  { value: "dinner", label: "Dinner", emoji: "🍽️" },
  { value: "snack", label: "Snack", emoji: "🍎" },
];

export function MealEditDialog({
  open,
  onOpenChange,
  meal,
  members,
  onSave,
  onDelete,
  defaultDate,
  defaultMealType,
}: MealEditDialogProps) {
  const [title, setTitle] = useState("");
  const [notes, setNotes] = useState("");
  const [mealType, setMealType] = useState<MealType>("dinner");
  const [date, setDate] = useState<Date>(new Date());
  const [assignedTo, setAssignedTo] = useState<string>("");

  useEffect(() => {
    if (meal) {
      setTitle(meal.title);
      setNotes(meal.notes || "");
      setMealType(meal.mealType);
      setDate(new Date(meal.date));
      setAssignedTo(meal.assignedTo || "");
    } else {
      setTitle("");
      setNotes("");
      setMealType(defaultMealType || "dinner");
      setDate(defaultDate || new Date());
      setAssignedTo("");
    }
  }, [meal, defaultDate, defaultMealType, open]);

  const handleSave = () => {
    if (!title.trim()) return;

    const updatedMeal: MealPlan = {
      id: meal?.id || crypto.randomUUID(),
      title: title.trim(),
      notes: notes.trim() || undefined,
      mealType,
      date,
      assignedTo: assignedTo || undefined,
    };

    onSave(updatedMeal);
    onOpenChange(false);
  };

  const handleDelete = () => {
    if (meal && onDelete) {
      onDelete(meal.id);
      onOpenChange(false);
    }
  };

  const isEditing = !!meal;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>{isEditing ? "Edit Meal" : "Add Meal"}</DialogTitle>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          <div className="grid gap-2">
            <Label htmlFor="title">Meal Name</Label>
            <Input
              id="title"
              placeholder="What's cooking?"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSave()}
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="grid gap-2">
              <Label>Meal Type</Label>
              <Select value={mealType} onValueChange={(v) => setMealType(v as MealType)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {mealTypes.map((type) => (
                    <SelectItem key={type.value} value={type.value}>
                      {type.emoji} {type.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label>Date</Label>
              <Input
                type="date"
                value={format(date, "yyyy-MM-dd")}
                onChange={(e) => setDate(new Date(e.target.value))}
              />
            </div>
          </div>
          <div className="grid gap-2">
            <Label>Chef</Label>
            <MemberSelect
              members={members}
              value={assignedTo}
              onValueChange={(v) => setAssignedTo(v || "")}
              placeholder="Who's cooking?"
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="notes">Notes</Label>
            <Textarea
              id="notes"
              placeholder="Recipe notes, ingredients, etc."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
            />
          </div>
        </div>
        <DialogFooter className="flex justify-between">
          {isEditing && onDelete && (
            <Button variant="destructive" onClick={handleDelete}>
              Delete
            </Button>
          )}
          <div className="flex gap-2 ml-auto">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button onClick={handleSave} disabled={!title.trim()}>
              {isEditing ? "Save" : "Add"}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
