import { addDays, format, isSameDay } from "date-fns";
import { de } from "date-fns/locale";
import { Plus } from "lucide-react";
import type { CalendarEvent, ChildTask, FamilyMember, MealPlan, Routine, ShoppingItem, StickyNote, Updater } from "@/types/planner";
import { Button } from "@/components/ui/button";
import type { EventActions } from "@/hooks/useEventActions";
import { useNow, useToday } from "@/hooks/useToday";
import { getWeatherInfo, useWeather } from "@/hooks/useWeather";
import { eventOccursOnDate, sortEvents } from "@/lib/eventUtils";
import { getShoppingEmoji } from "@/lib/shoppingEmoji";
import { DayPlan } from "./DayPlan";
import type { EventTarget } from "./EventDialog";
import { MEAL_TYPES } from "./mealTypes";
import { Empty, Section, Tick } from "./parts";
import { Avatar, namesOf, PenStroke, PenUnderline } from "./people";
import { PinBoard } from "./PinBoard";
import { RoutineChecklist } from "./RoutineChecklist";
import { PageHeader, type TabType } from "./Shell";
import { StickerCard, type StarData } from "./StickerCard";

interface TodayTabProps {
  members: FamilyMember[]; events: CalendarEvent[]; actions: EventActions;
  setRoutines: Updater<Routine[]>; setTasks: Updater<ChildTask[]>; stars: StarData;
  shopping: ShoppingItem[]; meals: MealPlan[]; notes: StickyNote[]; setNotes: Updater<StickyNote[]>;
  onNavigate: (tab: TabType) => void; onOpen: (target: EventTarget) => void;
}

export function TodayTab({
  members, events, actions, setRoutines, setTasks, stars, shopping, meals, notes, setNotes, onNavigate, onOpen,
}: TodayTabProps) {
  const today = useToday();
  const hour = useNow().getHours();
  const { weather } = useWeather();

  const todayEvents = sortEvents(events.filter((e) => eventOccursOnDate(e, today)));
  const hasTimed = todayEvents.some((e) => !e.isAllDay && e.time);
  const children = members.filter((m) => m.isChild);

  const time = hour < 14 ? "morning" : "evening";
  const routines = stars.routines.filter((r) => r.routineTime === time);
  const groups = children
    .map((child) => ({ child, list: routines.filter((r) => r.assignedTo === child.id) }))
    .filter((g) => g.list.length > 0);
  const openTasks = stars.tasks.filter((t) => !t.completed);
  const toggleRoutine = (id: string) =>
    setRoutines((prev) => prev.map((r) => (r.id === id ? { ...r, completed: !r.completed } : r)));

  const todayMeals = MEAL_TYPES.flatMap((type) =>
    meals.filter((m) => m.mealType === type.value && isSameDay(new Date(m.date), today)).map((meal) => ({ meal, label: type.label }))
  );

  // Ingredients only matter here once their meal is due tomorrow
  const tomorrow = format(addDays(today, 1), "yyyy-MM-dd");
  const toBuy = shopping.filter((i) => {
    if (i.checked) return false;
    if (i.source !== "meal") return true;
    const meal = i.sourceMealId ? meals.find((m) => m.id === i.sourceMealId) : null;
    return (meal ? format(new Date(meal.date), "yyyy-MM-dd") : i.sourceMealId ? null : i.sourceMealDate) === tomorrow;
  });

  const isSundayEvening = today.getDay() === 0 && hour >= 17;

  return (
    <>
      <PageHeader
        title={format(today, "EEEE, d. MMMM", { locale: de })}
        meta={weather && `${weather.temperature} °C, ${getWeatherInfo(weather.weatherCode).toLowerCase()}${weather.city ? ` in ${weather.city}` : ""}`}
      />

      <div className="grid animate-rise gap-4 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start lg:gap-6">
        <div className="contents lg:block lg:space-y-6">
          <Section
            title="Tagesplan"
            action={<Button variant="ghost" size="sm" onClick={() => onOpen({ date: today })}><Plus />Termin</Button>}
            flush
          >
            <div className="px-2 pb-3 lg:px-4 lg:pb-5">
              {members.length === 0 ? (
                <Empty className="px-2">Lege unter Familie zuerst eure Familienmitglieder an</Empty>
              ) : (
                <>
                  <DayPlan
                    compact members={members} events={todayEvents} day={today}
                    onOpen={onOpen} onUpdate={actions.update}
                    onCreate={(assignedTo, t) => onOpen({ date: today, assignedTo, time: t })}
                  />
                  {!hasTimed && <Empty className="px-2 pb-1 pt-3 text-center">Keine Termine mit Uhrzeit</Empty>}
                </>
              )}
            </div>
          </Section>
          <PinBoard notes={notes} setNotes={setNotes} className="order-last lg:order-none" />
        </div>

        <div className="contents lg:block lg:space-y-4">
          {isSundayEvening && children.map((c) => <StickerCard key={c.id} child={c} today={today} data={stars} />)}

          {groups.length > 0 && (
            <Section title={time === "morning" ? "Morgenroutine" : "Abendroutine"} onOpen={() => onNavigate("routines")}>
              <div className="grid grid-cols-[repeat(auto-fit,minmax(136px,1fr))] gap-x-4 gap-y-3">
                {groups.map(({ child, list }) => (
                  <div key={child.id} className="min-w-0">
                    <div className="mb-1 inline-block max-w-full">
                      <span className="block truncate font-medium">{child.name}</span>
                      <PenUnderline color={child.color} />
                    </div>
                    <RoutineChecklist routines={list} onToggle={toggleRoutine} />
                  </div>
                ))}
              </div>
            </Section>
          )}

          {openTasks.length > 0 && (
            <Section title="Aufgaben" meta={openTasks.length} onOpen={() => onNavigate("routines")}>
              <ul className="-mb-2">
                {openTasks.slice(0, 5).map((t) => (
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
          )}

          <Section title="Essen" onOpen={() => onNavigate("meals")}>
            {todayMeals.length === 0 ? <Empty>Für heute ist nichts geplant</Empty> : (
              <ul className="space-y-3">
                {todayMeals.map(({ meal, label }) => {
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

          <Section title="Einkauf" meta={toBuy.length || undefined} onOpen={() => onNavigate("shopping")}>
            {toBuy.length === 0 ? <Empty>Die Liste ist leer</Empty> : (
              <>
                <ul className="grid grid-cols-2 gap-x-4 gap-y-2">
                  {toBuy.slice(0, 8).map((i) => (
                    <li key={i.id} className="flex min-w-0 items-center gap-2">
                      <span aria-hidden className="w-6 text-center text-lg leading-none">{getShoppingEmoji(i.name)}</span>
                      <span className="truncate">{i.name}</span>
                    </li>
                  ))}
                </ul>
                {toBuy.length > 8 && <p className="pt-2 text-sm text-muted-foreground">und {toBuy.length - 8} weitere</p>}
              </>
            )}
          </Section>
        </div>
      </div>
    </>
  );
}
