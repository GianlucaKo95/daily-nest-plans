/** What the overview on phones and the display on the wall have in common. */
import { addDays, format, isSameDay } from "date-fns";
import type { ChildTask, FamilyMember, MealPlan, Routine, ShoppingItem, Updater } from "@/types/planner";
import { getShoppingEmoji } from "@/lib/shoppingEmoji";
import { MEAL_TYPES } from "./mealTypes";
import { Empty, Section, Tick } from "./parts";
import { Avatar, namesOf, PenStroke, PenUnderline } from "./people";
import { RoutineChecklist } from "./RoutineChecklist";

interface Common { members: FamilyMember[]; onMore: () => void; className?: string }

export function RoutineSection({ members, routines, setRoutines, hour, onMore, className }: Common & {
  routines: Routine[]; setRoutines: Updater<Routine[]>; hour: number;
}) {
  const time = hour < 14 ? "morning" : "evening";
  const groups = members.filter((m) => m.isChild)
    .map((child) => ({ child, list: routines.filter((r) => r.routineTime === time && r.assignedTo === child.id) }))
    .filter((g) => g.list.length > 0);
  if (groups.length === 0) return null;
  return (
    <Section title={time === "morning" ? "Morgenroutine" : "Abendroutine"} onOpen={onMore} className={className}>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(8.5rem,1fr))] gap-x-4 gap-y-3">
        {groups.map(({ child, list }) => (
          <div key={child.id} className="min-w-0">
            <div className="mb-1 inline-block max-w-full">
              <span className="block truncate font-medium">{child.name}</span>
              <PenUnderline color={child.color} />
            </div>
            <RoutineChecklist
              routines={list}
              onToggle={(id) => setRoutines((prev) => prev.map((r) => (r.id === id ? { ...r, completed: !r.completed } : r)))}
            />
          </div>
        ))}
      </div>
    </Section>
  );
}

export function TaskSection({ members, tasks, setTasks, max = 5, onMore, className }: Common & {
  tasks: ChildTask[]; setTasks: Updater<ChildTask[]>; max?: number;
}) {
  const open = tasks.filter((t) => !t.completed);
  if (open.length === 0) return null;
  return (
    <Section title="Aufgaben" meta={open.length} onOpen={onMore} className={className}>
      <ul className="-mb-2">
        {open.slice(0, max).map((t) => (
          <li key={t.id}>
            <button
              type="button" role="checkbox" aria-checked={false}
              onClick={() => setTasks((prev) => prev.map((x) => (x.id === t.id ? { ...x, completed: true } : x)))}
              className="flex min-h-11 w-full items-center gap-3 text-left"
            >
              <Tick done={false} />
              <span className="min-w-0 flex-1">{t.title}</span>
              <span className="text-sm text-muted-foreground">{namesOf(t.assignedTo ? [t.assignedTo] : [], members)}</span>
            </button>
          </li>
        ))}
      </ul>
    </Section>
  );
}

export function MealSection({ members, meals, day, title = "Essen", onMore, className }: Common & {
  meals: MealPlan[]; day: Date; title?: string;
}) {
  const list = MEAL_TYPES.flatMap((type) =>
    meals.filter((m) => m.mealType === type.value && isSameDay(new Date(m.date), day)).map((meal) => ({ meal, label: type.label }))
  );
  return (
    <Section title={title} onOpen={onMore} className={className}>
      {list.length === 0 ? <Empty>Noch nichts geplant</Empty> : (
        <ul className="space-y-3">
          {list.map(({ meal, label }) => {
            const cook = members.find((m) => m.id === meal.assignedTo);
            return (
              <li key={meal.id} className="flex items-center gap-3">
                <PenStroke ids={cook ? [cook.id] : []} members={members} />
                <div className="min-w-0 flex-1">
                  <p className="leading-snug">{meal.title}</p>
                  <p className="text-sm text-muted-foreground">{label}{cook && `, ${cook.name} kocht`}</p>
                </div>
                {cook && <Avatar member={cook} size="sm" />}
              </li>
            );
          })}
        </ul>
      )}
    </Section>
  );
}

export function ShoppingSection({ shopping, meals, today, max = 8, onMore, className }: Omit<Common, "members"> & {
  shopping: ShoppingItem[]; meals: MealPlan[]; today: Date; max?: number;
}) {
  // Ingredients only matter here once their meal is due tomorrow
  const tomorrow = format(addDays(today, 1), "yyyy-MM-dd");
  const toBuy = shopping.filter((i) => {
    if (i.checked) return false;
    if (i.source !== "meal") return true;
    const meal = i.sourceMealId ? meals.find((m) => m.id === i.sourceMealId) : null;
    return (meal ? format(new Date(meal.date), "yyyy-MM-dd") : i.sourceMealId ? null : i.sourceMealDate) === tomorrow;
  });
  return (
    <Section title="Einkauf" meta={toBuy.length || undefined} onOpen={onMore} className={className}>
      {toBuy.length === 0 ? <Empty>Die Liste ist leer</Empty> : (
        <>
          <ul className="grid grid-cols-2 gap-x-4 gap-y-2">
            {toBuy.slice(0, max).map((i) => (
              <li key={i.id} className="flex min-w-0 items-center gap-2">
                <span aria-hidden className="w-6 text-center text-lg leading-none">{getShoppingEmoji(i.name)}</span>
                <span className="truncate">{i.name}</span>
              </li>
            ))}
          </ul>
          {toBuy.length > max && <p className="pt-2 text-sm text-muted-foreground">und {toBuy.length - max} weitere</p>}
        </>
      )}
    </Section>
  );
}
