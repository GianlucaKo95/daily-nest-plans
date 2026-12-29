import { format } from "date-fns";
import { de } from "date-fns/locale";
import { Plus } from "lucide-react";
import type { CalendarEvent, ChildTask, FamilyMember, MealPlan, Routine, ShoppingItem, StickyNote, Updater } from "@/types/planner";
import { Button } from "@/components/ui/button";
import type { EventActions } from "@/hooks/useEventActions";
import { useNow, useToday } from "@/hooks/useToday";
import { getWeatherInfo, useWeather } from "@/hooks/useWeather";
import { eventOccursOnDate, sortEvents } from "@/lib/eventUtils";
import { DayPlan } from "./DayPlan";
import type { EventTarget } from "./EventDialog";
import { Empty, Section } from "./parts";
import { PinBoard } from "./PinBoard";
import { PageHeader, type TabType } from "./Shell";
import { StickerCard, type StarData } from "./StickerCard";
import { MealSection, RoutineSection, ShoppingSection, TaskSection } from "./TodaySections";

export interface TodayTabProps {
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
  const isSundayEvening = today.getDay() === 0 && hour >= 17;

  return (
    <>
      <PageHeader
        title={format(today, "EEEE, d. MMMM", { locale: de })}
        meta={weather && `${weather.temperature} °C, ${getWeatherInfo(weather.weatherCode).toLowerCase()}${weather.city ? ` in ${weather.city}` : ""}`}
      />

      <div className="grid animate-rise gap-4 lg:grid-cols-[minmax(0,1fr)_22.5rem] lg:items-start lg:gap-6">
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
          {isSundayEvening && members.filter((m) => m.isChild).map((c) => <StickerCard key={c.id} child={c} today={today} data={stars} />)}
          <RoutineSection members={members} routines={stars.routines} setRoutines={setRoutines} hour={hour} onMore={() => onNavigate("routines")} />
          <TaskSection members={members} tasks={stars.tasks} setTasks={setTasks} onMore={() => onNavigate("routines")} />
          <MealSection members={members} meals={meals} day={today} onMore={() => onNavigate("meals")} />
          <ShoppingSection shopping={shopping} meals={meals} today={today} onMore={() => onNavigate("shopping")} />
        </div>
      </div>
    </>
  );
}
