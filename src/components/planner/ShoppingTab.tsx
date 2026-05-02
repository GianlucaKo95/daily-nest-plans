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
            <div className="space-y-6">
              {/* Unchecked — tile grid */}
              {uncheckedItems.length > 0 && (
                <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-3">
                  {uncheckedItems.map((item, index) => (
                    <div
                      key={item.id}
                      className="relative group flex flex-col items-center gap-2 p-3 rounded-xl bg-muted hover:bg-primary/10 transition-colors cursor-pointer animate-slide-in"
                      style={{ animationDelay: `${index * 30}ms` }}
                      onClick={() => toggleItem(item.id)}
                    >
                      {/* Emoji */}
                      <span className="text-4xl select-none leading-none">
                        {getShoppingEmoji(item.name)}
                      </span>
                      {/* Name */}
                      <span className="text-xs font-medium text-center leading-tight line-clamp-2 w-full">
                        {item.name}
                        {item.quantity && (
                          <span className="block text-muted-foreground">
                            x{item.quantity}
                          </span>
                        )}
                      </span>
                      {/* Assignee dot */}
                      {getMemberById(item.assignedTo) && (
                        <div className="absolute top-1 left-1">
                          <MemberAvatar member={getMemberById(item.assignedTo)!} size="xs" />
                        </div>
                      )}
                      {/* Action buttons on hover */}
                      <div className="absolute top-1 right-1 hidden group-hover:flex gap-0.5" onClick={(e) => e.stopPropagation()}>
                        <button
                          className="w-5 h-5 rounded flex items-center justify-center bg-background/80 hover:bg-primary/20"
                          onClick={() => setEditingItem(item)}
                        >
                          <Pencil className="h-3 w-3" />
                        </button>
                        <button
                          className="w-5 h-5 rounded flex items-center justify-center bg-background/80 hover:bg-destructive/20 hover:text-destructive"
                          onClick={() => removeItem(item.id)}
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Checked — compact tile grid with opacity */}
              {checkedItems.length > 0 && (
                <div className="space-y-2">
                  <p className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                    <ShoppingCart className="h-4 w-4" />
                    Im Warenkorb
                  </p>
                  <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-3">
                    {checkedItems.map((item, index) => (
                      <div
                        key={item.id}
                        className="relative group flex flex-col items-center gap-2 p-3 rounded-xl bg-secondary/40 opacity-50 hover:opacity-80 transition-opacity cursor-pointer animate-slide-in"
                        style={{ animationDelay: `${index * 30}ms` }}
                        onClick={() => toggleItem(item.id)}
                      >
                        <span className="text-4xl select-none leading-none grayscale">
                          {getShoppingEmoji(item.name)}
                        </span>
                        <span className="text-xs font-medium text-center leading-tight line-clamp-2 w-full line-through text-muted-foreground">
                          {item.name}
                          {item.quantity && (
                            <span className="block">x{item.quantity}</span>
                          )}
                        </span>
                        <div className="absolute top-1 right-1 hidden group-hover:flex gap-0.5" onClick={(e) => e.stopPropagation()}>
                          <button
                            className="w-5 h-5 rounded flex items-center justify-center bg-background/80 hover:bg-destructive/20 hover:text-destructive"
                            onClick={() => removeItem(item.id)}
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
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
