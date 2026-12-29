import { useState } from "react";
import { addDays, format, isSameDay, startOfWeek } from "date-fns";
import { de } from "date-fns/locale";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { toast } from "sonner";
import type { FamilyMember, MealPlan, Updater } from "@/types/planner";
import { cn } from "@/lib/utils";
import { generateUUID } from "@/lib/uuid";
import type { NewItem, ShoppingActions } from "@/hooks/useShoppingActions";
import { useToday } from "@/hooks/useToday";
import { Button } from "@/components/ui/button";
import { MealDialog } from "./MealDialog";
import { MealHelpers } from "./MealHelpers";
import { MEAL_TYPES } from "./mealTypes";
import { PenStroke, wash } from "./people";
import { PageHeader } from "./Shell";

const ORDER = MEAL_TYPES.map((t) => t.value);

export function MealsTab({ members, meals, setMeals, shopping }: {
  members: FamilyMember[]; meals: MealPlan[]; setMeals: Updater<MealPlan[]>; shopping: ShoppingActions;
}) {
  const today = useToday();
  const [weekStart, setWeekStart] = useState(() => startOfWeek(today, { weekStartsOn: 1 }));
  const [target, setTarget] = useState<MealPlan | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [dragged, setDragged] = useState<string | null>(null);
  const [over, setOver] = useState<number | null>(null);

  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));

  const plan = (day: Date) => {
    const taken = meals.filter((m) => isSameDay(new Date(m.date), day)).map((m) => m.mealType);
    const free = (["dinner", "lunch", "breakfast", "snack"] as const).find((t) => !taken.includes(t)) ?? "dinner";
    setIsNew(true);
    setTarget({ id: generateUUID(), title: "", date: day, mealType: free });
  };
  const save = (meal: MealPlan) => {
    setMeals((prev) => (prev.some((m) => m.id === meal.id) ? prev.map((m) => (m.id === meal.id ? meal : m)) : [...prev, meal]));
    // Ingredients on the list belong to the day of their meal
    const date = format(new Date(meal.date), "yyyy-MM-dd");
    shopping.setItems((prev) =>
      prev.some((i) => i.sourceMealId === meal.id && i.sourceMealDate !== date)
        ? prev.map((i) => (i.sourceMealId === meal.id ? { ...i, sourceMealDate: date } : i))
        : prev
    );
  };
  const addShopping = (items: NewItem[]) => {
    shopping.add(items);
    toast(`${items.length} ${items.length === 1 ? "Zutat" : "Zutaten"} auf der Einkaufsliste`);
  };

  return (
    <>
      <PageHeader title="Essen" meta={`${format(weekStart, "d. MMM", { locale: de })} – ${format(addDays(weekStart, 6), "d. MMM", { locale: de })}`}>
        <div className="flex w-full items-center gap-1 lg:w-auto">
          <Button variant="ghost" size="icon" aria-label="Vorige Woche" className="-ml-2" onClick={() => setWeekStart(addDays(weekStart, -7))}><ChevronLeft /></Button>
          <Button variant="ghost" size="icon" aria-label="Nächste Woche" className="mr-1" onClick={() => setWeekStart(addDays(weekStart, 7))}><ChevronRight /></Button>
          <div className="min-w-0 flex-1"><MealHelpers meals={meals} setMeals={setMeals} members={members} onAddShopping={addShopping} /></div>
        </div>
      </PageHeader>

      <div className="animate-rise divide-y rounded-xl border bg-card shadow-card lg:grid lg:grid-cols-7 lg:divide-x lg:divide-y-0">
        {days.map((day, i) => {
          const list = meals
            .filter((m) => isSameDay(new Date(m.date), day))
            .sort((a, b) => ORDER.indexOf(a.mealType) - ORDER.indexOf(b.mealType));
          const isToday = isSameDay(day, today);
          return (
            <div
              key={day.getTime()}
              onDragOver={(e) => { e.preventDefault(); setOver(i); }}
              onDragLeave={() => setOver(null)}
              onDrop={(e) => {
                e.preventDefault();
                setOver(null);
                const meal = meals.find((m) => m.id === dragged);
                if (meal) save({ ...meal, date: day });
              }}
              className={cn("flex gap-3 px-4 py-3 transition-colors lg:min-h-80 lg:flex-col lg:px-2", over === i && dragged && "bg-primary/[0.07]")}
            >
              <div className="flex w-10 shrink-0 flex-col items-center gap-0.5 lg:w-auto lg:flex-row lg:gap-1.5 lg:px-1">
                <span className="text-xs text-muted-foreground lg:text-sm">{format(day, "EEEEEE", { locale: de })}</span>
                <span className={cn("flex size-8 items-center justify-center rounded-full tabular-nums", isToday && "bg-primary font-medium text-primary-foreground")}>{format(day, "d")}</span>
              </div>
              <div className="min-w-0 flex-1 space-y-1 lg:flex-none">
                {list.map((m) => (
                  <button
                    key={m.id} type="button" draggable
                    onDragStart={(e) => { e.dataTransfer.setData("text/plain", m.id); setDragged(m.id); }}
                    onDragEnd={() => setDragged(null)}
                    onClick={() => { setIsNew(false); setTarget(m); }}
                    className="flex w-full gap-2.5 rounded-lg py-1.5 pl-1.5 pr-2 text-left"
                    style={{ backgroundColor: wash(members.find((x) => x.id === m.assignedTo)?.color, 10) }}
                  >
                    <PenStroke ids={m.assignedTo ? [m.assignedTo] : []} members={members} />
                    <span className="min-w-0">
                      <span className="block text-sm text-muted-foreground">{MEAL_TYPES.find((t) => t.value === m.mealType)?.label}</span>
                      <span className="block break-words leading-snug hyphens-auto">{m.title}</span>
                    </span>
                  </button>
                ))}
                {list.length === 0 && (
                  <button type="button" onClick={() => plan(day)} className="flex min-h-12 w-full items-center gap-2 rounded-lg px-1.5 text-left text-muted-foreground transition-colors hover:text-foreground lg:min-h-10">
                    <Plus className="!size-4" />Planen
                  </button>
                )}
              </div>
              {list.length > 0 && (
                <Button variant="ghost" size="icon" className="-mr-2 self-center lg:mr-0 lg:-mt-2 lg:self-start" aria-label={`Weitere Mahlzeit am ${format(day, "EEEE", { locale: de })}`} onClick={() => plan(day)}><Plus /></Button>
              )}
            </div>
          );
        })}
      </div>

      <MealDialog
        target={target} isNew={isNew} members={members} onClose={() => setTarget(null)}
        onSave={save} onDelete={(id) => setMeals((prev) => prev.filter((m) => m.id !== id))} onAddShopping={addShopping}
      />
    </>
  );
}
