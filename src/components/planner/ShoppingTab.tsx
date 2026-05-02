import { generateUUID } from "@/lib/uuid";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Plus, Trash2, ShoppingCart, Package, Pencil } from "lucide-react";
import { ShoppingItem, FamilyMember } from "@/types/planner";
import { cn } from "@/lib/utils";
import { getShoppingEmoji } from "@/lib/shoppingEmoji";
import { MemberSelect, MemberAvatar } from "./MemberSelect";
import { ShoppingItemEditDialog } from "./ShoppingItemEditDialog";

interface ShoppingTabProps {
  members: FamilyMember[];
  items: ShoppingItem[];
  onItemsChange: (items: ShoppingItem[]) => void;
}

export function ShoppingTab({ members, items, onItemsChange }: ShoppingTabProps) {
  const [newItemName, setNewItemName] = useState("");
  const [newItemAssignee, setNewItemAssignee] = useState<string | undefined>();
  const [editingItem, setEditingItem] = useState<ShoppingItem | null>(null);

  const addItem = () => {
    if (newItemName.trim()) {
      const newItem: ShoppingItem = {
        id: generateUUID(),
        name: newItemName.trim(),
        checked: false,
        assignedTo: newItemAssignee,
        source: "manual",
      };
      onItemsChange([newItem, ...items]);
      setNewItemName("");
      setNewItemAssignee(undefined);
    }
  };

  const toggleItem = (id: string) => {
    onItemsChange(
      items.map((item) =>
        item.id === id ? { ...item, checked: !item.checked } : item
      )
    );
  };

  const removeItem = (id: string) => {
    onItemsChange(items.filter((item) => item.id !== id));
  };

  const updateItem = (updatedItem: ShoppingItem) => {
    onItemsChange(
      items.map((item) => (item.id === updatedItem.id ? updatedItem : item))
    );
  };

  const clearChecked = () => {
    onItemsChange(items.filter((item) => !item.checked));
  };

  const clearAll = () => {
    onItemsChange([]);
  };

  const getMemberById = (id: string | undefined) => {
    return members.find((m) => m.id === id);
  };

  const checkedCount = items.filter((item) => item.checked).length;
  const uncheckedItems = items.filter((item) => !item.checked);
  const checkedItems = items.filter((item) => item.checked);

  return (
    <div className="space-y-6 animate-fade-in">
      <Card className="card-hover">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-lg font-semibold">
            <ShoppingCart className="h-5 w-5 text-primary" />
            Einkaufsliste
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap gap-2">
            <Input
              placeholder="Artikel hinzufügen..."
              value={newItemName}
              onChange={(e) => setNewItemName(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && addItem()}
              className="flex-1 min-w-[200px]"
            />
            <MemberSelect
              members={members}
              value={newItemAssignee}
              onValueChange={setNewItemAssignee}
            />
            <Button onClick={addItem} className="gap-1">
              <Plus className="h-4 w-4" />
              Hinzufügen
            </Button>
          </div>

          {items.length > 0 && (
            <div className="flex items-center justify-between text-sm text-muted-foreground border-b pb-3">
              <span>
                {items.length - checkedCount} zu kaufen, {checkedCount} im Warenkorb
              </span>
              <div className="flex gap-2">
                {checkedCount > 0 && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={clearChecked}
                    className="text-muted-foreground"
                  >
                    Erledigte löschen
                  </Button>
                )}
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={clearAll}
                  className="text-muted-foreground hover:text-destructive"
                >
                  Alles löschen
                </Button>
              </div>
            </div>
          )}

          {items.length === 0 ? (
            <div className="text-center py-12">
              <Package className="h-12 w-12 text-muted-foreground/40 mx-auto mb-3" />
              <p className="text-muted-foreground">
                Deine Einkaufsliste ist leer
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {uncheckedItems.length > 0 && (
                <ul className="space-y-2">
                  {uncheckedItems.map((item, index) => {
                    const assignee = getMemberById(item.assignedTo);
                    return (
                      <li
                        key={item.id}
                        className="flex items-center gap-3 p-3 bg-muted rounded-lg animate-slide-in"
                        style={{ animationDelay: `${index * 30}ms` }}
                      >
                        <Checkbox
                          checked={item.checked}
                          onCheckedChange={() => toggleItem(item.id)}
                          className="h-5 w-5"
                        />
                        {assignee && <MemberAvatar member={assignee} size="sm" />}
                        <span className="text-xl w-7 text-center shrink-0 select-none">
                          {getShoppingEmoji(item.name)}
                        </span>
                        <span className="flex-1 font-medium">
                          {item.name}
                          {item.quantity && (
                            <span className="ml-2 text-sm text-muted-foreground">
                              x{item.quantity}
                            </span>
                          )}
                        </span>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-muted-foreground hover:text-primary"
                          onClick={() => setEditingItem(item)}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-muted-foreground hover:text-destructive"
                          onClick={() => removeItem(item.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </li>
                    );
                  })}
                </ul>
              )}

              {checkedItems.length > 0 && (
                <div className="space-y-2">
                  <p className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                    <ShoppingCart className="h-4 w-4" />
                    Im Warenkorb
                  </p>
                  <ul className="space-y-2">
                    {checkedItems.map((item, index) => {
                      const assignee = getMemberById(item.assignedTo);
                      return (
                        <li
                          key={item.id}
                          className={cn(
                            "flex items-center gap-3 p-3 rounded-lg bg-secondary/50 animate-slide-in"
                          )}
                          style={{ animationDelay: `${index * 30}ms` }}
                        >
                          <Checkbox
                            checked={item.checked}
                            onCheckedChange={() => toggleItem(item.id)}
                            className="h-5 w-5"
                          />
                          {assignee && <MemberAvatar member={assignee} size="sm" />}
                          <span className="text-xl w-7 text-center shrink-0 select-none opacity-50">
                            {getShoppingEmoji(item.name)}
                          </span>
                          <span className="flex-1 font-medium list-item-done">
                            {item.name}
                            {item.quantity && (
                              <span className="ml-2 text-sm text-muted-foreground">
                                x{item.quantity}
                              </span>
                            )}
                          </span>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-muted-foreground hover:text-primary"
                            onClick={() => setEditingItem(item)}
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-muted-foreground hover:text-destructive"
                            onClick={() => removeItem(item.id)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      <ShoppingItemEditDialog
        item={editingItem}
        members={members}
        open={!!editingItem}
        onOpenChange={(open) => !open && setEditingItem(null)}
        onSave={updateItem}
      />
    </div>
  );
}
