import { generateUUID } from "@/lib/uuid";
import { useState, useRef, useCallback, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight, UtensilsCrossed, GripVertical } from "lucide-react";
import { MealPlan, MealType, FamilyMember, MealIngredient, ShoppingItem } from "@/types/planner";
import { MemberAvatar } from "./MemberSelect";
import { MealEditDialog } from "./MealEditDialog";
import { MealAIPanel } from "./MealAIPanel";
import { format, addDays, startOfWeek, isSameDay } from "date-fns";
import { de } from "date-fns/locale";
import { toast } from "sonner";

const mealTypeStyles: Record<MealType, { bg: string; border: string; text: string }> = {
  breakfast: { bg: "bg-pastel-peach/50", border: "border-pastel-peach", text: "text-orange-700 dark:text-orange-300" },
  lunch: { bg: "bg-pastel-mint/50", border: "border-pastel-mint", text: "text-emerald-700 dark:text-emerald-300" },
  dinner: { bg: "bg-pastel-lavender/50", border: "border-pastel-lavender", text: "text-purple-700 dark:text-purple-300" },
  snack: { bg: "bg-pastel-sky/50", border: "border-pastel-sky", text: "text-sky-700 dark:text-sky-300" },
};

interface MealsTabProps {
  members: FamilyMember[];
  meals: MealPlan[];
  onMealsChange: (meals: MealPlan[]) => void;
  onAddShoppingItems?: (items: ShoppingItem[]) => void;
  onUpdateShoppingItems?: (updater: (items: ShoppingItem[]) => ShoppingItem[]) => void;
}

const mealTypes: { value: MealType; label: string; emoji: string }[] = [
  { value: "breakfast", label: "Frühstück", emoji: "🍳" },
  { value: "lunch", label: "Mittagessen", emoji: "🥗" },
  { value: "dinner", label: "Abendessen", emoji: "🍽️" },
  { value: "snack", label: "Snack", emoji: "🍎" },
];

export function MealsTab({ members, meals, onMealsChange, onAddShoppingItems, onUpdateShoppingItems }: MealsTabProps) {
  const [weekStart, setWeekStart] = useState(() => startOfWeek(new Date(), { weekStartsOn: 1 }));
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [editingMeal, setEditingMeal] = useState<MealPlan | null>(null);
  const [defaultDate, setDefaultDate] = useState<Date>(new Date());
  const [defaultMealType, setDefaultMealType] = useState<MealType>("dinner");
  const [draggedMeal, setDraggedMeal] = useState<MealPlan | null>(null);

  // Touch drag state
  const touchDragMeal = useRef<MealPlan | null>(null);
  const touchGhost = useRef<HTMLDivElement | null>(null);
  const touchDropTarget = useRef<{ date: Date; mealType: MealType } | null>(null);
  const [touchDragId, setTouchDragId] = useState<string | null>(null);
  const dropZones = useRef<Array<{ el: HTMLElement; date: Date; mealType: MealType }>>([]);

  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));

  const getMealsForDay = (date: Date, type: MealType) => {
    return meals.filter(
      (m) => isSameDay(new Date(m.date), date) && m.mealType === type
    );
  };

  const getMemberById = (id: string) => members.find((m) => m.id === id);

  const navigateWeek = (direction: number) => {
    setWeekStart((prev) => addDays(prev, direction * 7));
  };

  const handleMealClick = (meal: MealPlan) => {
    setEditingMeal(meal);
    setEditDialogOpen(true);
  };

  const handleEmptySlotClick = (date: Date, mealType: MealType) => {
    setEditingMeal(null);
    setDefaultDate(date);
    setDefaultMealType(mealType);
    setEditDialogOpen(true);
  };

  const handleSaveMeal = (meal: MealPlan) => {
    if (editingMeal) {
      // Update existing meal
      onMealsChange(meals.map((m) => (m.id === meal.id ? meal : m)));
      // Sync sourceMealDate on shopping items if date changed
      const oldDate = format(new Date(editingMeal.date), "yyyy-MM-dd");
      const newDate = format(new Date(meal.date), "yyyy-MM-dd");
      if (onUpdateShoppingItems && oldDate !== newDate) {
        onUpdateShoppingItems((items) =>
          items.map((item) =>
            item.sourceMealId === meal.id
              ? { ...item, sourceMealDate: newDate }
              : item
          )
        );
      }
    } else {
      // Add new meal
      onMealsChange([...meals, meal]);
    }
  };

  const handleDeleteMeal = (id: string) => {
    onMealsChange(meals.filter((m) => m.id !== id));
  };

  const handleAddToShoppingList = (ingredients: MealIngredient[]) => {
    if (!onAddShoppingItems) return;
    
    const mealDate = editingMeal ? new Date(editingMeal.date) : defaultDate;
    const mealId = editingMeal?.id;
    const shoppingItems: ShoppingItem[] = ingredients.map((ing) => ({
      id: generateUUID(),
      name: ing.name,
      checked: false,
      quantity: ing.quantity ? parseInt(ing.quantity) || 1 : 1,
      source: "meal" as const,
      sourceMealDate: format(mealDate, "yyyy-MM-dd"),
      sourceMealId: mealId,
    }));
    
    onAddShoppingItems(shoppingItems);
    toast.success(`${ingredients.length} Zutat${ingredients.length > 1 ? 'en' : ''} zur Einkaufsliste hinzugefügt`);
  };

  const handleDragStart = (e: React.DragEvent, meal: MealPlan) => {
    setDraggedMeal(meal);
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", meal.id);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
  };

  const handleDrop = (e: React.DragEvent, targetDate: Date, targetMealType: MealType) => {
    e.preventDefault();
    if (!draggedMeal) return;

    const updatedMeal: MealPlan = {
      ...draggedMeal,
      date: targetDate,
      mealType: targetMealType,
    };

    onMealsChange(meals.map((m) => (m.id === draggedMeal.id ? updatedMeal : m)));

    // Sync sourceMealDate on all shopping items linked to this meal
    if (onUpdateShoppingItems) {
      const newDateStr = format(targetDate, "yyyy-MM-dd");
      onUpdateShoppingItems((items) =>
        items.map((item) =>
          item.sourceMealId === draggedMeal.id
            ? { ...item, sourceMealDate: newDateStr }
            : item
        )
      );
    }

    setDraggedMeal(null);
  };

  const handleDragEnd = () => {
    setDraggedMeal(null);
  };

  // ── Touch drag handlers ──────────────────────────────────────────────────

  const handleTouchStart = useCallback((e: React.TouchEvent, meal: MealPlan) => {
    touchDragMeal.current = meal;
    setTouchDragId(meal.id);

    // Create floating ghost element
    const ghost = document.createElement("div");
    ghost.style.cssText = `
      position: fixed; z-index: 9999; pointer-events: none;
      background: var(--primary); color: white;
      padding: 6px 12px; border-radius: 8px;
      font-size: 12px; font-weight: 600;
      box-shadow: 0 4px 16px rgba(0,0,0,0.3);
      white-space: nowrap; max-width: 160px;
      overflow: hidden; text-overflow: ellipsis;
    `;
    ghost.textContent = meal.title;
    document.body.appendChild(ghost);
    touchGhost.current = ghost;

    const touch = e.touches[0];
    ghost.style.left = `${touch.clientX - 80}px`;
    ghost.style.top = `${touch.clientY - 24}px`;
  }, []);

  const handleTouchMove = useCallback((e: React.TouchEvent) => {
    if (!touchDragMeal.current || !touchGhost.current) return;
    e.preventDefault();

    const touch = e.touches[0];

    // Move ghost
    touchGhost.current.style.left = `${touch.clientX - 80}px`;
    touchGhost.current.style.top = `${touch.clientY - 24}px`;

    // Find drop target under finger
    touchGhost.current.style.display = "none";
    const el = document.elementFromPoint(touch.clientX, touch.clientY);
    touchGhost.current.style.display = "";

    // Walk up DOM to find a drop zone
    let current = el as HTMLElement | null;
    touchDropTarget.current = null;
    while (current) {
      const date = current.dataset.dropDate;
      const mealType = current.dataset.dropMealType;
      if (date && mealType) {
        touchDropTarget.current = { date: new Date(date), mealType: mealType as MealType };
        // Visual feedback
        dropZones.current.forEach((z) => z.el.classList.remove("ring-2", "ring-primary"));
        current.classList.add("ring-2", "ring-primary");
        break;
      }
      current = current.parentElement;
    }
  }, []);

  const handleTouchEnd = useCallback(() => {
    if (!touchDragMeal.current) return;

    // Remove ghost
    if (touchGhost.current) {
      document.body.removeChild(touchGhost.current);
      touchGhost.current = null;
    }

    // Remove visual feedback
    dropZones.current.forEach((z) => z.el.classList.remove("ring-2", "ring-primary"));

    // Apply drop if valid target
    if (touchDropTarget.current) {
      const { date: targetDate, mealType: targetMealType } = touchDropTarget.current;
      const dragged = touchDragMeal.current;
      const oldDateStr = format(new Date(dragged.date), "yyyy-MM-dd");
      const newDateStr = format(targetDate, "yyyy-MM-dd");

      if (oldDateStr !== newDateStr || dragged.mealType !== targetMealType) {
        const updatedMeal: MealPlan = { ...dragged, date: targetDate, mealType: targetMealType };
        onMealsChange(meals.map((m) => (m.id === dragged.id ? updatedMeal : m)));

        if (onUpdateShoppingItems) {
          onUpdateShoppingItems((items) =>
            items.map((item) =>
              item.sourceMealId === dragged.id
                ? { ...item, sourceMealDate: newDateStr }
                : item
            )
          );
        }
      }
    }

    touchDragMeal.current = null;
    touchDropTarget.current = null;
    setTouchDragId(null);
  }, [meals, onMealsChange, onUpdateShoppingItems]);

  return (
    <div className="animate-fade-in space-y-6">
      {/* KI-Assistent */}
      <MealAIPanel
        meals={meals}
        onMealsChange={onMealsChange}
        onAddShoppingItems={onAddShoppingItems}
        members={members}
      />

      {/* Header */}
      <Card className="card-hover">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-xl font-semibold">
            <UtensilsCrossed className="h-6 w-6 text-primary" />
            Wöchentlicher Mahlzeitenplaner
          </CardTitle>
          <p className="text-sm text-muted-foreground">
            Klicke auf ein leeres Feld, um eine Mahlzeit hinzuzufügen, oder ziehe Mahlzeiten, um sie zu verschieben
          </p>
        </CardHeader>
      </Card>

      {/* Week Navigation */}
      <div className="flex items-center justify-between">
        <Button variant="outline" size="icon" onClick={() => navigateWeek(-1)}>
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <h2 className="text-lg font-semibold">
          {format(weekStart, "d. MMM", { locale: de })} - {format(addDays(weekStart, 6), "d. MMM yyyy", { locale: de })}
        </h2>
        <Button variant="outline" size="icon" onClick={() => navigateWeek(1)}>
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>

      {/* Weekly Meal Grid */}
      <div className="grid grid-cols-1 md:grid-cols-7 gap-4">
        {weekDays.map((day) => (
          <Card
            key={day.toISOString()}
            className={`card-hover ${isSameDay(day, new Date()) ? "ring-2 ring-primary" : ""}`}
          >
            <CardHeader className="pb-2 pt-4 px-3">
              <CardTitle className="text-sm font-semibold text-center">
                <div>{format(day, "EEE", { locale: de })}</div>
                <div className="text-lg">{format(day, "d")}</div>
              </CardTitle>
            </CardHeader>
            <CardContent className="px-2 pb-3 space-y-2">
              {mealTypes.map((type) => {
                const dayMeals = getMealsForDay(day, type.value);
                return (
                  <div
                    key={type.value}
                    className="space-y-1 rounded transition-all"
                    onDragOver={handleDragOver}
                    onDrop={(e) => handleDrop(e, day, type.value)}
                    data-drop-date={day.toISOString()}
                    data-drop-meal-type={type.value}
                  >
                    <div className={`text-xs font-medium flex items-center gap-1 px-1.5 py-0.5 rounded ${mealTypeStyles[type.value].bg} ${mealTypeStyles[type.value].text}`}>
                      <span>{type.emoji}</span>
                      <span>{type.label}</span>
                    </div>
                    {dayMeals.length === 0 ? (
                      <div
                        className="text-xs text-muted-foreground/50 italic px-1 py-2 rounded border-2 border-dashed border-transparent hover:border-primary/30 hover:bg-muted/50 cursor-pointer transition-colors text-center"
                        onClick={() => handleEmptySlotClick(day, type.value)}
                      >
                        + Mahlzeit hinzufügen
                      </div>
                    ) : (
                      <>
                        {dayMeals.map((meal, index) => {
                          const member = meal.assignedTo ? getMemberById(meal.assignedTo) : null;
                          return (
                            <div
                              key={meal.id}
                              draggable
                              onDragStart={(e) => handleDragStart(e, meal)}
                              onDragEnd={handleDragEnd}
                              onTouchStart={(e) => handleTouchStart(e, meal)}
                              onTouchMove={handleTouchMove}
                              onTouchEnd={handleTouchEnd}
                              onClick={() => handleMealClick(meal)}
                              className={`group flex items-center gap-1 p-1.5 bg-muted rounded text-xs animate-slide-in cursor-pointer hover:bg-muted/80 transition-colors touch-none ${
                                (draggedMeal?.id === meal.id || touchDragId === meal.id) ? "opacity-40 scale-95" : ""
                              }`}
                              style={{ animationDelay: `${index * 30}ms` }}
                            >
                              <GripVertical className="h-3 w-3 text-muted-foreground/50 cursor-grab active:cursor-grabbing" />
                              {member && <MemberAvatar member={member} size="xs" />}
                              <span className="flex-1 truncate font-medium">{meal.title}</span>
                            </div>
                          );
                        })}
                        <div
                          className="text-xs text-muted-foreground/30 italic px-1 py-1 rounded border-2 border-dashed border-transparent hover:border-primary/30 hover:bg-muted/50 cursor-pointer transition-colors text-center"
                          onClick={() => handleEmptySlotClick(day, type.value)}
                        >
                          +
                        </div>
                      </>
                    )}
                  </div>
                );
              })}
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Edit Dialog */}
      <MealEditDialog
        open={editDialogOpen}
        onOpenChange={setEditDialogOpen}
        meal={editingMeal}
        members={members}
        onSave={handleSaveMeal}
        onDelete={handleDeleteMeal}
        onAddToShoppingList={handleAddToShoppingList}
        onAddShoppingItems={onAddShoppingItems}
        defaultDate={defaultDate}
        defaultMealType={defaultMealType}
      />
    </div>
  );
}
