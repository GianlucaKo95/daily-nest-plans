import { generateUUID } from "@/lib/uuid";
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
import { MealPlan, MealType, FamilyMember, MealIngredient, ShoppingItem } from "@/types/planner";
import { MemberSelect } from "./MemberSelect";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { format } from "date-fns";
import { Plus, Trash2, ShoppingCart } from "lucide-react";
import { RecipeAI } from "./RecipeAI";

interface MealEditDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  meal: MealPlan | null;
  members: FamilyMember[];
  onSave: (meal: MealPlan) => void;
  onDelete?: (id: string) => void;
  onAddToShoppingList?: (ingredients: MealIngredient[]) => void;
  onAddShoppingItems?: (items: ShoppingItem[]) => void;
  defaultDate?: Date;
  defaultMealType?: MealType;
}

const mealTypes: { value: MealType; label: string; emoji: string }[] = [
  { value: "breakfast", label: "Frühstück", emoji: "🍳" },
  { value: "lunch", label: "Mittagessen", emoji: "🥗" },
  { value: "dinner", label: "Abendessen", emoji: "🍽️" },
  { value: "snack", label: "Snack", emoji: "🍎" },
];

export function MealEditDialog({
  open,
  onOpenChange,
  meal,
  members,
  onSave,
  onDelete,
  onAddToShoppingList,
  onAddShoppingItems,
  defaultDate,
  defaultMealType,
}: MealEditDialogProps) {
  const [title, setTitle]             = useState("");
  const [notes, setNotes]             = useState("");
  const [nutrition, setNutrition]     = useState<MealPlan["nutrition"]>(undefined);
  const [mealType, setMealType] = useState<MealType>("dinner");
  const [date, setDate] = useState<Date>(new Date());
  const [assignedTo, setAssignedTo] = useState<string>("");
  const [ingredients, setIngredients] = useState<MealIngredient[]>([]);
  const [newIngredientName, setNewIngredientName] = useState("");
  const [newIngredientQty, setNewIngredientQty] = useState("");

  useEffect(() => {
    if (meal) {
      setTitle(meal.title);
      setNotes(meal.notes || "");
      setNutrition(meal.nutrition);
      setMealType(meal.mealType);
      setDate(new Date(meal.date));
      setAssignedTo(meal.assignedTo || "");
      setIngredients(meal.ingredients || []);
    } else {
      setTitle("");
      setNotes("");
      setMealType(defaultMealType || "dinner");
      setDate(defaultDate || new Date());
      setAssignedTo("");
      setIngredients([]);
    }
    setNewIngredientName("");
    setNewIngredientQty("");
  }, [meal, defaultDate, defaultMealType, open]);

  const handleSave = () => {
    if (!title.trim()) return;

    // Auto-add pending ingredient if field is not empty
    const finalIngredients = [...ingredients];
    if (newIngredientName.trim()) {
      finalIngredients.push({
        id: generateUUID(),
        name: newIngredientName.trim(),
        quantity: newIngredientQty.trim() || undefined,
      });
      setNewIngredientName("");
      setNewIngredientQty("");
    }

    const updatedMeal: MealPlan = {
      id: meal?.id || generateUUID(),
      title: title.trim(),
      notes: notes.trim() || undefined,
      mealType,
      date,
      assignedTo: assignedTo || undefined,
      ingredients: finalIngredients.length > 0 ? finalIngredients : undefined,
      nutrition: nutrition || undefined,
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

  const addIngredient = () => {
    if (!newIngredientName.trim()) return;
    const ingredient: MealIngredient = {
      id: generateUUID(),
      name: newIngredientName.trim(),
      quantity: newIngredientQty.trim() || undefined,
    };
    setIngredients([...ingredients, ingredient]);
    setNewIngredientName("");
    setNewIngredientQty("");
  };

  const removeIngredient = (id: string) => {
    setIngredients(ingredients.filter((i) => i.id !== id));
  };

  const handleAddToShoppingList = () => {
    if (ingredients.length > 0 && onAddToShoppingList) {
      onAddToShoppingList(ingredients);
    }
  };

  const isEditing = !!meal;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{isEditing ? "Mahlzeit bearbeiten" : "Mahlzeit hinzufügen"}</DialogTitle>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          <div className="grid gap-2">
            <Label htmlFor="title">Name der Mahlzeit</Label>
            <Input
              id="title"
              placeholder="Was wird gekocht?"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && e.preventDefault()}
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="grid gap-2">
              <Label>Mahlzeitentyp</Label>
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
              <Label>Datum</Label>
              <Input
                type="date"
                value={format(date, "yyyy-MM-dd")}
                onChange={(e) => setDate(new Date(e.target.value))}
              />
            </div>
          </div>
          <div className="grid gap-2">
            <Label>Koch</Label>
            <MemberSelect
              members={members}
              value={assignedTo}
              onValueChange={(v) => setAssignedTo(v || "")}
              placeholder="Wer kocht?"
            />
          </div>

          {/* Ingredients Section */}
          <div className="grid gap-2">
            <div className="flex items-center justify-between">
              <Label>Zutaten</Label>
              {ingredients.length > 0 && onAddToShoppingList && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleAddToShoppingList}
                  className="h-7 text-xs gap-1"
                >
                  <ShoppingCart className="h-3 w-3" />
                  Zur Einkaufsliste
                </Button>
              )}
            </div>
            <div className="space-y-2">
              {ingredients.map((ingredient) => (
                <div
                  key={ingredient.id}
                  className="flex items-center gap-2 p-2 bg-muted rounded-md text-sm"
                >
                  <span className="flex-1">
                    {ingredient.name}
                    {ingredient.quantity && (
                      <span className="text-muted-foreground ml-1">({ingredient.quantity})</span>
                    )}
                  </span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-6 w-6"
                    onClick={() => removeIngredient(ingredient.id)}
                  >
                    <Trash2 className="h-3 w-3 text-destructive" />
                  </Button>
                </div>
              ))}
              <div className="flex gap-2">
                <Input
                  placeholder="Zutatname"
                  value={newIngredientName}
                  onChange={(e) => setNewIngredientName(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addIngredient())}
                  className="flex-1"
                />
                <Input
                  placeholder="Menge"
                  value={newIngredientQty}
                  onChange={(e) => setNewIngredientQty(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addIngredient())}
                  className="w-20"
                />
                <Button type="button" variant="outline" size="icon" onClick={addIngredient}>
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>

          {/* KI Rezept Generator */}
          <RecipeAI
            currentServings={4}
            onApply={({ title: recipeTitle, notes: recipeNotes, ingredients: recipeIngredients, nutrition: recipeNutrition }) => {
              setTitle(recipeTitle);
              setNotes(recipeNotes);
              setIngredients(recipeIngredients);
              if (recipeNutrition) setNutrition(recipeNutrition);
            }}
            onAddToShoppingList={onAddShoppingItems}
          />

          <div className="grid gap-2">
            <Label htmlFor="notes">Notizen / Kochanleitung</Label>
            <Textarea
              id="notes"
              placeholder="Rezeptnotizen, Kochanweisungen, etc."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
            />
          </div>
        </div>
        <DialogFooter className="flex justify-between">
          {isEditing && onDelete && (
            <Button variant="destructive" onClick={handleDelete}>
              Löschen
            </Button>
          )}
          <div className="flex gap-2 ml-auto">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Abbrechen
            </Button>
            <Button onClick={handleSave} disabled={!title.trim()}>
              {isEditing ? "Speichern" : "Hinzufügen"}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}