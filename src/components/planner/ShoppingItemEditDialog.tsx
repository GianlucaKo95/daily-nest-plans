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
import { ShoppingItem, FamilyMember } from "@/types/planner";
import { MemberSelect } from "./MemberSelect";

interface ShoppingItemEditDialogProps {
  item: ShoppingItem | null;
  members: FamilyMember[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (item: ShoppingItem) => void;
}

export function ShoppingItemEditDialog({
  item,
  members,
  open,
  onOpenChange,
  onSave,
}: ShoppingItemEditDialogProps) {
  const [name, setName] = useState("");
  const [quantity, setQuantity] = useState<number | undefined>();
  const [assignee, setAssignee] = useState<string | undefined>();

  useEffect(() => {
    if (item) {
      setName(item.name);
      setQuantity(item.quantity);
      setAssignee(item.assignedTo);
    }
  }, [item]);

  const handleSave = () => {
    if (item && name.trim()) {
      onSave({
        ...item,
        name: name.trim(),
        quantity,
        assignedTo: assignee,
      });
      onOpenChange(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Edit Shopping Item</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="name">Item Name</Label>
            <Input
              id="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Enter item name..."
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="quantity">Quantity (optional)</Label>
            <Input
              id="quantity"
              type="number"
              min="1"
              value={quantity ?? ""}
              onChange={(e) => setQuantity(e.target.value ? parseInt(e.target.value) : undefined)}
              placeholder="Enter quantity..."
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
          <Button onClick={handleSave} disabled={!name.trim()}>
            Save Changes
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
