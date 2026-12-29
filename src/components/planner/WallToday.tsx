import { useLayoutEffect, useRef, useState } from "react";
import { addDays, format } from "date-fns";
import { de } from "date-fns/locale";
import {
  Cloud, CloudDrizzle, CloudFog, CloudLightning, CloudMoon, CloudRain, CloudSnow, CloudSun, Moon, Plus, Sun, type LucideIcon,
} from "lucide-react";
import type { CalendarEvent, FamilyMember } from "@/types/planner";
import { Button } from "@/components/ui/button";
import { useNow, useToday } from "@/hooks/useToday";
import { getWeatherInfo, useWeather, type WeatherData } from "@/hooks/useWeather";
import { getEventDisplayTitle, isHolidayEvent, timeRange } from "@/lib/eventUtils";
import { eventsOn, planDay, upNext, whenText } from "@/lib/upNext";
import { DayPlan } from "./DayPlan";
import { KidsButtons } from "./KidsDay";
import { Empty, Section } from "./parts";
import { Avatar, namesOf, PenStroke } from "./people";
import { PinBoard } from "./PinBoard";
import { StickerCard } from "./StickerCard";
import type { TodayTabProps } from "./TodayTab";
import { MealSection, RoutineSection, ShoppingSection, TaskSection } from "./TodaySections";

/** The overview for a screen on the wall: read from across the room, touched in passing. */
export function WallToday({
  members, events, actions, setRoutines, setTasks, stars, shopping, meals, notes, setNotes, onNavigate, onOpen,
}: TodayTabProps) {
  const now = useNow();
  const today = useToday();
  const { weather } = useWeather();

  const showsTomorrow = planDay(events, now) === "tomorrow";
  const day = showsTomorrow ? addDays(today, 1) : today;
  const dayEvents = eventsOn(events, day);
  const hasTimed = dayEvents.some((e) => !e.isAllDay && e.time);
  const after = addDays(day, 1);
  const birthdays = eventsOn(events, today).filter((e) => e.eventType === "birthday");

  // The day plan gets the space that is left
  const box = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState(0);
  useLayoutEffect(() => {
    if (!box.current) return;
    const observer = new ResizeObserver(([entry]) => setHeight(entry.contentRect.height));
    observer.observe(box.current);
    return () => observer.disconnect();
  }, []);

  return (
    <div className="flex min-h-[calc(100dvh-var(--tabbar)-1.25rem)] flex-col gap-4 pt-6 lg:min-h-[calc(100dvh-1rem)]">
      <header className="flex items-start justify-between gap-6 px-1">
        <div>
          <p className="text-[6.5rem] font-medium leading-[0.85] tabular-nums tracking-[-0.04em]">{format(now, "HH:mm")}</p>
          <h1 className="mt-5 text-2xl leading-tight">{format(today, "EEEE, d. MMMM", { locale: de })}</h1>
          {birthdays.map((b) => <p key={b.id} className="mt-1 text-lg text-primary">Heute: {getEventDisplayTitle(b, today.getFullYear())}</p>)}
          <KidsButtons members={members} events={events} meals={meals} routines={stars.routines} setRoutines={setRoutines} />
        </div>
        {weather && <Weather weather={weather} now={now} />}
      </header>

      <NextUp events={events} members={members} now={now} onOpen={onOpen} />

      <Section
        title={showsTomorrow ? `Morgen, ${format(day, "EEEE", { locale: de })}` : "Heute"} flush
        action={<Button variant="ghost" size="sm" onClick={() => onOpen({ date: day })}><Plus />Termin</Button>}
        className={hasTimed ? "flex min-h-[22rem] flex-1 flex-col [&>div:last-child]:flex [&>div:last-child]:min-h-0 [&>div:last-child]:flex-1 [&>div:last-child]:flex-col" : undefined}
      >
        <div className="flex min-h-0 flex-1 flex-col px-3 pb-3">
          {members.length === 0 ? <Empty className="px-2">Lege unter Familie zuerst eure Familienmitglieder an</Empty> : (
            <div ref={box} className="relative min-h-0 flex-1">
              <div className={hasTimed ? "no-scrollbar absolute inset-0 overflow-y-auto" : undefined}>
              <DayPlan
                compact height={hasTimed ? height : undefined} members={members} events={dayEvents} day={day}
                onOpen={onOpen} onUpdate={actions.update} onCreate={(assignedTo, time) => onOpen({ date: day, assignedTo, time })}
              />
              {!hasTimed && <Empty className="px-2 pb-1 pt-3 text-center">Keine Termine mit Uhrzeit</Empty>}
              </div>
            </div>
          )}
        </div>
      </Section>

      <div className="columns-2 gap-4 [&>*]:mb-4 [&>*]:break-inside-avoid">
        <Agenda
          title={showsTomorrow ? format(after, "EEEE", { locale: de }) : "Morgen"} events={eventsOn(events, after).filter((e) => e.category !== "Schulferien")} day={after}
          members={members} onOpen={onOpen} onMore={() => onNavigate("calendar")}
        />
        <MealSection
          members={members} meals={meals} day={day} title={showsTomorrow ? "Essen morgen" : "Essen"} onMore={() => onNavigate("meals")}
        />
        {today.getDay() === 0 && now.getHours() >= 17 && members.filter((m) => m.isChild).map((c) => (
          <StickerCard key={c.id} child={c} today={today} data={stars} />
        ))}
        <RoutineSection members={members} routines={stars.routines} setRoutines={setRoutines} hour={now.getHours()} onMore={() => onNavigate("routines")} />
        <TaskSection members={members} tasks={stars.tasks} setTasks={setTasks} max={4} onMore={() => onNavigate("routines")} />
        <ShoppingSection shopping={shopping} meals={meals} today={today} max={6} onMore={() => onNavigate("shopping")} />
      </div>
      <PinBoard notes={notes} setNotes={setNotes} slim className="-mt-4" />
    </div>
  );
}

function NextUp({ events, members, now, onOpen }: {
  events: CalendarEvent[]; members: FamilyMember[]; now: Date; onOpen: (e: CalendarEvent) => void;
}) {
  const next = upNext(events, now);
  if (next.length === 0) return <p className="px-1 text-xl text-soft">Heute und morgen steht nichts mit Uhrzeit an</p>;
  return (
    <div className="grid auto-cols-fr grid-flow-col gap-4">
      {next.map(({ event, start }) => (
        <button
          key={event.id} type="button" onClick={() => onOpen(event)}
          className="flex min-w-0 items-center gap-4 rounded-xl border bg-card px-4 py-3 text-left shadow-card"
        >
          <PenStroke ids={event.assignedTo} members={members} className="w-1.5" />
          <span className="min-w-0 flex-1">
            <span className="block text-lg tabular-nums text-primary">{whenText(start, now)}</span>
            <span className="line-clamp-2 text-[1.75rem] font-medium leading-tight">{getEventDisplayTitle(event)}</span>
            <span className="block truncate text-soft">{[namesOf(event.assignedTo, members), event.location].filter(Boolean).join(", ")}</span>
          </span>
          {next.length === 1 && (
            <span className="flex shrink-0 -space-x-3">
              {event.assignedTo.map((id) => members.find((m) => m.id === id)).map((m) => m && <Avatar key={m.id} member={m} size="lg" className="size-14 text-lg" />)}
            </span>
          )}
        </button>
      ))}
    </div>
  );
}

const SHOWN = 4;

function Agenda({ title, events, day, members, onOpen, onMore }: {
  title: string; events: CalendarEvent[]; day: Date; members: FamilyMember[]; onOpen: (e: CalendarEvent) => void; onMore: () => void;
}) {
  return (
    <Section title={title} onOpen={onMore}>
      {events.length === 0 ? <Empty>Keine Termine</Empty> : (
        <ul className="-my-1">
          {events.slice(0, SHOWN).map((e) => (
            <li key={e.id}>
              <button type="button" onClick={() => onOpen(e)} className="flex min-h-11 w-full items-center gap-3 py-1 text-left">
                <PenStroke ids={isHolidayEvent(e) ? [] : e.assignedTo} members={members} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate leading-snug">{getEventDisplayTitle(e, day.getFullYear())}</span>
                  {!e.isAllDay && e.time && <span className="block text-sm tabular-nums text-muted-foreground">{timeRange(e)}</span>}
                </span>
              </button>
            </li>
          ))}
          {events.length > SHOWN && <li className="py-1 text-sm text-muted-foreground">und {events.length - SHOWN} weitere</li>}
        </ul>
      )}
    </Section>
  );
}

function iconOf(code: number, isDay: boolean): LucideIcon {
  if (code === 0) return isDay ? Sun : Moon;
  if (code <= 2) return isDay ? CloudSun : CloudMoon;
  if (code === 3) return Cloud;
  if (code <= 49) return CloudFog;
  if (code <= 57) return CloudDrizzle;
  if (code <= 67 || (code >= 80 && code <= 82)) return CloudRain;
  if (code <= 86) return CloudSnow;
  return CloudLightning;
}

function Weather({ weather, now }: { weather: WeatherData; now: Date }) {
  const Icon = iconOf(weather.weatherCode, weather.isDay);
  const ahead = weather.hours.filter((h) => new Date(h.time) > now);
  const rain = weather.weatherCode < 51 ? ahead.slice(0, 12).find((h) => h.rain >= 50) : undefined;
  return (
    <div className="w-[21rem] shrink-0">
      <div className="flex items-center justify-end gap-3">
        <Icon className="!size-14 text-soft" strokeWidth={1.25} />
        <span className="text-[3.5rem] font-medium leading-none tabular-nums tracking-[-0.03em]">{weather.temperature}°</span>
      </div>
      <p className="mt-2 text-right text-soft">
        {rain ? `Regen wahrscheinlich ab ${Number(rain.time.slice(11, 13))} Uhr` : `${getWeatherInfo(weather.weatherCode)}, ${weather.min}° bis ${weather.max}°`}
      </p>
      <ul className="mt-3 grid grid-cols-5 text-center">
        {ahead.filter((_, i) => i % 3 === 0).slice(0, 5).map((h) => {
          const HourIcon = iconOf(h.weatherCode, h.isDay);
          return (
            <li key={h.time} className="flex flex-col items-center gap-1">
              <span className="text-sm text-muted-foreground">{Number(h.time.slice(11, 13))} Uhr</span>
              <HourIcon className="!size-6 text-soft" />
              <span className="font-medium tabular-nums">{h.temperature}°</span>
              <span className={h.rain >= 30 ? "text-sm tabular-nums text-primary" : "text-sm tabular-nums text-muted-foreground"}>{h.rain} %</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
