import { useState } from "react";
import { addDays, endOfMonth, format, isSameDay, isSameMonth, startOfMonth, startOfWeek } from "date-fns";
import { de } from "date-fns/locale";
import type { CalendarEvent, FamilyMember } from "@/types/planner";
import { cn } from "@/lib/utils";
import { eventOccursOnDate, getEventDisplayTitle, hoursOnDay, isHolidayEvent, shiftEvent, sortEvents, timeRange } from "@/lib/eventUtils";
import { useToday } from "@/hooks/useToday";
import { useIsDesktop } from "@/hooks/useMediaQuery";
import { endAfter } from "./DayPlan";
import { colorOf, EventBar, TimeGrid } from "./TimeGrid";
import { namesOf, PenStroke, wash } from "./people";

interface ViewProps {
  members: FamilyMember[];
  events: CalendarEvent[];
  date: Date;
  onSelectDay: (day: Date) => void;
  onOpen: (event: CalendarEvent) => void;
  onCreate: (day: Date, time?: string) => void;
  onUpdate: (event: CalendarEvent) => void;
}

const eventsOn = (events: CalendarEvent[], day: Date) => sortEvents(events.filter((e) => eventOccursOnDate(e, day)));

const DayNumber = ({ day, today, className }: { day: Date; today: Date; className?: string }) => (
  <span className={cn(
    "inline-flex size-8 items-center justify-center rounded-full tabular-nums",
    isSameDay(day, today) && "bg-primary font-medium text-primary-foreground", className
  )}>
    {format(day, "d")}
  </span>
);

export function WeekView(props: ViewProps) {
  const desktop = useIsDesktop();
  const start = startOfWeek(props.date, { weekStartsOn: 1 });
  const days = Array.from({ length: 7 }, (_, i) => addDays(start, i));
  return desktop ? <WeekGrid {...props} days={days} /> : <WeekAgenda {...props} days={days} />;
}

function WeekAgenda({ days, events, members, onSelectDay, onOpen }: ViewProps & { days: Date[] }) {
  const today = useToday();
  return (
    <div className="divide-y">
      {days.map((day) => {
        const list = eventsOn(events, day);
        return (
          <div key={day.getTime()} className="flex gap-3 py-3">
            <button type="button" onClick={() => onSelectDay(day)} className="flex w-10 shrink-0 flex-col items-center gap-0.5">
              <span className="text-xs text-muted-foreground">{format(day, "EEEEEE", { locale: de })}</span>
              <DayNumber day={day} today={today} />
            </button>
            <div className="min-w-0 flex-1 space-y-1">
              {list.length === 0 && <p className="flex h-full items-center text-sm text-muted-foreground">Nichts geplant</p>}
              {list.map((e) => (
                <button
                  key={e.id} type="button" onClick={() => onOpen(e)}
                  className="flex min-h-11 w-full gap-2.5 rounded-lg py-1.5 pl-1.5 pr-3 text-left"
                  style={{ backgroundColor: wash(colorOf(e, members), 10) }}
                >
                  <PenStroke ids={isHolidayEvent(e) ? [] : e.assignedTo} members={members} />
                  <span className="min-w-0 flex-1 self-center">
                    <span className="block truncate font-medium">{getEventDisplayTitle(e, day.getFullYear())}</span>
                    <span className="block truncate text-sm tabular-nums text-soft">
                      {[timeRange(e), !isHolidayEvent(e) && namesOf(e.assignedTo, members)].filter(Boolean).join(" · ")}
                    </span>
                  </span>
                </button>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function WeekGrid({ days, events, members, onSelectDay, onOpen, onCreate, onUpdate }: ViewProps & { days: Date[] }) {
  const today = useToday();
  const perDay = days.map((d) => eventsOn(events, d));
  const isAllDay = (e: CalendarEvent) => e.isAllDay || !e.time;

  const allDay: { event: CalendarEvent; from: number; to: number }[] = [];
  perDay.forEach((list, i) => list.filter(isAllDay).forEach((event) => {
    const run = allDay.find((a) => a.event.id === event.id && a.to === i - 1);
    if (run) run.to = i;
    else allDay.push({ event, from: i, to: i });
  }));

  const spans = perDay.flatMap((list, i) => list.flatMap((e) => hoursOnDay(e, days[i]) ?? []));
  const hours = {
    from: Math.min(7, ...spans.map((s) => Math.floor(s.from))),
    to: Math.max(21, ...spans.map((s) => Math.ceil(s.to))),
  };

  return (
    <TimeGrid
      columns={days.map((day, i) => ({
        key: String(i), day, events: perDay[i].filter((e) => !isAllDay(e)),
        header: (
          <button type="button" onClick={() => onSelectDay(day)} className="flex items-center gap-1.5 rounded-lg px-1 text-sm text-soft hover:text-foreground">
            {format(day, "EEEEEE", { locale: de })}
            <DayNumber day={day} today={today} />
          </button>
        ),
      }))}
      allDay={allDay}
      members={members}
      hours={hours}
      hourHeight={46}
      minColumn={96}
      onOpen={onOpen}
      onCreate={(key, time) => onCreate(days[+key], time)}
      onMove={(event, from, to, time) => {
        const span = hoursOnDay(event, days[+from])!;
        const [h, m] = time.split(":").map(Number);
        onUpdate({ ...shiftEvent(event, days[+from], days[+to]), time, endTime: endAfter(h + m / 60, span.to - span.from) });
      }}
      onResize={(event, endTime) => onUpdate({ ...event, endTime })}
    />
  );
}

export function MonthView({ date, events, members, onSelectDay, onOpen, onUpdate }: ViewProps) {
  const today = useToday();
  const [over, setOver] = useState<number | null>(null);
  const [dragged, setDragged] = useState<{ event: CalendarEvent; from: Date } | null>(null);

  const start = startOfWeek(startOfMonth(date), { weekStartsOn: 1 });
  const end = endOfMonth(date);
  const days: Date[] = [];
  for (let d = start; d <= end || days.length % 7 !== 0; d = addDays(d, 1)) days.push(d);

  return (
    <div>
      <div className="grid grid-cols-7 pb-1 text-center text-sm text-muted-foreground">
        {days.slice(0, 7).map((d) => <span key={d.getTime()}>{format(d, "EEEEEE", { locale: de })}</span>)}
      </div>
      <div className="grid grid-cols-7 overflow-hidden rounded-lg border-l border-t">
        {days.map((day) => {
          const list = eventsOn(events, day);
          const inMonth = isSameMonth(day, date);
          return (
            <div
              key={day.getTime()}
              onClick={() => onSelectDay(day)}
              onDragOver={(e) => { e.preventDefault(); setOver(day.getTime()); }}
              onDragLeave={() => setOver(null)}
              onDrop={(e) => {
                e.preventDefault();
                setOver(null);
                if (dragged) onUpdate(shiftEvent(dragged.event, dragged.from, day));
                setDragged(null);
              }}
              className={cn(
                "flex min-h-[4.75rem] min-w-0 cursor-pointer flex-col gap-1 border-b border-r p-1 transition-colors hover:bg-line/[0.03] lg:min-h-32",
                !inMonth && "bg-background",
                over === day.getTime() && "bg-primary/10"
              )}
            >
              <button
                type="button"
                aria-label={`${format(day, "d. MMMM", { locale: de })}, ${list.length} ${list.length === 1 ? "Termin" : "Termine"}`}
                className="self-center rounded-full lg:self-start"
              >
                <DayNumber day={day} today={today} className={cn("text-sm", !inMonth && "text-muted-foreground")} />
              </button>
              {/* Phones: one stroke per event. Larger screens: the events themselves */}
              <div className="flex h-5 justify-center gap-[3px] lg:hidden">
                {list.slice(0, 5).map((e) => (
                  <PenStroke key={e.id} ids={isHolidayEvent(e) ? [] : e.assignedTo} members={members} />
                ))}
              </div>
              <div className="hidden min-w-0 space-y-0.5 lg:block">
                {list.slice(0, 3).map((e) => (
                  <div
                    key={e.id} draggable={!isHolidayEvent(e)}
                    onDragStart={(ev) => { ev.dataTransfer.setData("text/plain", e.id); setDragged({ event: e, from: day }); }}
                  >
                    <EventBar event={e} members={members} day={day} onOpen={onOpen} className="min-h-6 py-0.5" />
                  </div>
                ))}
                {list.length > 3 && <span className="block px-1 text-xs text-muted-foreground">{list.length - 3} weitere</span>}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
