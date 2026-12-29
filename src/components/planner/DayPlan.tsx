import type { CalendarEvent, FamilyMember } from "@/types/planner";
import { hoursOnDay, isHolidayEvent } from "@/lib/eventUtils";
import { useIsDesktop } from "@/hooks/useMediaQuery";
import { scale } from "@/lib/wall";
import { Avatar, PenUnderline } from "./people";
import { TimeGrid, type GridColumn } from "./TimeGrid";

interface DayPlanProps {
  members: FamilyMember[];
  events: CalendarEvent[]; // events of this day
  day: Date;
  /** Only the part of the day that has entries. */
  compact?: boolean;
  /** Pixels to fill. More hours are shown if there is room for them. */
  height?: number;
  onOpen: (event: CalendarEvent) => void;
  onCreate: (memberIds: string[], time: string) => void;
  onUpdate: (event: CalendarEvent) => void;
}

const OPEN = "open";
const HEADER = 66; // avatar, name and pen stroke above a column

/** Rows the all-day bars need when neighbours share one. */
function rowsOf(bars: { from: number; to: number }[]) {
  const rows: { from: number; to: number }[][] = [];
  for (const b of bars) {
    const free = rows.find((r) => r.every((x) => x.to < b.from || x.from > b.to));
    if (free) free.push(b);
    else rows.push([b]);
  }
  return rows.length;
}

/** The day like on a family wall calendar: one column per person. */
export function DayPlan({ members, events, day, compact, height, onOpen, onCreate, onUpdate }: DayPlanProps) {
  const desktop = useIsDesktop();
  const timed = events.filter((e) => !e.isAllDay && e.time);
  const nobody = timed.filter((e) => !e.assignedTo.some((id) => members.some((m) => m.id === id)));

  const columns: GridColumn[] = members.map((m) => ({
    key: m.id,
    day,
    color: m.color,
    events: timed.filter((e) => e.assignedTo.includes(m.id)),
    header: (
      <div className="flex flex-col items-center gap-1 lg:flex-row lg:gap-2">
        <Avatar member={m} size="md" />
        <span className="w-full min-w-0 max-w-24">
          <span className="block truncate text-center text-[0.8125rem] font-medium lg:text-left lg:text-[0.9375rem]">{m.name}</span>
          <PenUnderline color={m.color} />
        </span>
      </div>
    ),
  }));
  if (nobody.length > 0) {
    columns.push({
      key: OPEN, day, events: nobody,
      header: <span className="flex h-full items-end justify-center pb-1.5 text-[0.8125rem] text-muted-foreground lg:justify-start">Offen</span>,
    });
  }

  const allDay = events.filter((e) => e.isAllDay || !e.time).flatMap((event) => {
    const own = isHolidayEvent(event) ? [] : members.flatMap((m, i) => (event.assignedTo.includes(m.id) ? [i] : []));
    if (own.length === 0) return [{ event, from: 0, to: members.length - 1 }];
    // One bar per run of neighbouring columns
    const runs: { event: CalendarEvent; from: number; to: number }[] = [];
    for (const i of own) {
      const last = runs[runs.length - 1];
      if (last && last.to === i - 1) last.to = i;
      else runs.push({ event, from: i, to: i });
    }
    return runs;
  });

  const spans = timed.flatMap((e) => hoursOnDay(e, day) ?? []);
  const first = Math.floor(Math.min(...spans.map((s) => s.from)));
  const last = Math.ceil(Math.max(...spans.map((s) => s.to)));
  let hours = { from: Math.min(7, spans.length ? first : 7), to: Math.max(21, spans.length ? last : 21) };
  if (compact) {
    const to = Math.min(24, Math.max(last, first + 6));
    hours = { from: Math.min(first, to - 6), to };
  }

  const s = scale();
  let hourHeight = (compact ? (desktop ? 48 : 34) : 52) * s;
  if (height && spans.length > 0) {
    const room = height - (HEADER + (allDay.length ? rowsOf(allDay) * 32 + 8 : 0)) * s;
    const fits = Math.floor(room / (36 * s));
    while (hours.to - hours.from < fits && (hours.to < 21 || hours.from > 7)) {
      if (hours.to < 21) hours.to++;
      else hours.from--;
    }
    hourHeight = Math.max(16 * s, Math.min(80 * s, room / (hours.to - hours.from)));
  }

  return (
    <TimeGrid
      columns={columns}
      allDay={allDay}
      members={members}
      hours={compact && spans.length === 0 ? { from: 8, to: 8 } : hours}
      hourHeight={hourHeight}
      minColumn={68 * s}
      onOpen={onOpen}
      onCreate={(key, time) => onCreate(key === OPEN ? [] : [key], time)}
      onMove={(event, from, to, time) => {
        const span = hoursOnDay(event, day)!;
        const length = span.to - span.from;
        const [h, m] = time.split(":").map(Number);
        const people = to === OPEN ? [] : [...new Set([...event.assignedTo.filter((id) => id !== from), to])];
        onUpdate({ ...event, assignedTo: people, time, endTime: endAfter(h + m / 60, length) });
      }}
      onResize={(event, endTime) => onUpdate({ ...event, endTime })}
    />
  );
}

export function endAfter(start: number, length: number) {
  const end = Math.round((start + length) * 60) % (24 * 60);
  return `${String(Math.floor(end / 60)).padStart(2, "0")}:${String(end % 60).padStart(2, "0")}`;
}
