import { useEffect, useRef, useState, type DragEvent, type MouseEvent, type ReactNode } from "react";
import { isSameDay } from "date-fns";
import type { CalendarEvent, FamilyMember } from "@/types/planner";
import { cn } from "@/lib/utils";
import { getEventDisplayTitle, hoursOnDay, isHolidayEvent, placeBlocks, toTime } from "@/lib/eventUtils";
import { scale } from "@/lib/wall";
import { useNow } from "@/hooks/useToday";
import { PenStroke, wash } from "./people";

export interface GridColumn {
  key: string;
  day: Date;
  header: ReactNode;
  events: CalendarEvent[];
  color?: string; // pen colour of the column, otherwise taken from the event
}

interface TimeGridProps {
  columns: GridColumn[];
  /** All-day entries with the columns they cover, both ends included. */
  allDay: { event: CalendarEvent; from: number; to: number }[];
  members: FamilyMember[];
  hours: { from: number; to: number };
  hourHeight: number;
  minColumn: number;
  onOpen: (event: CalendarEvent) => void;
  onCreate: (columnKey: string, time: string) => void;
  onMove: (event: CalendarEvent, from: string, to: string, time: string) => void;
  onResize: (event: CalendarEvent, endTime: string) => void;
}

const GUTTER = 44;

export const colorOf = (event: CalendarEvent, members: FamilyMember[]) =>
  isHolidayEvent(event) ? undefined : members.find((m) => m.id === event.assignedTo[0])?.color;

export function EventBar({ event, members, day, onOpen, className }: {
  event: CalendarEvent; members: FamilyMember[]; day: Date; onOpen: (e: CalendarEvent) => void; className?: string;
}) {
  return (
    <button
      type="button"
      onClick={(e) => { e.stopPropagation(); onOpen(event); }}
      className={cn("flex min-h-7 w-full min-w-0 items-center gap-2 rounded-md py-1 pl-1 pr-2 text-left text-[0.8125rem] leading-tight", className)}
      style={{ backgroundColor: wash(colorOf(event, members)) }}
    >
      <PenStroke ids={isHolidayEvent(event) ? [] : event.assignedTo} members={members} />
      <span className="truncate font-medium">{getEventDisplayTitle(event, day.getFullYear())}</span>
    </button>
  );
}

export function TimeGrid({
  columns, allDay, members, hours, hourHeight, minColumn, onOpen, onCreate, onMove, onResize,
}: TimeGridProps) {
  const now = useNow();
  const s = scale();
  const gutter = GUTTER * s;
  const dragged = useRef<{ event: CalendarEvent; from: string; grab: number } | null>(null);
  const [target, setTarget] = useState<{ key: string; hour: number } | null>(null);
  const [resize, setResize] = useState<{ event: CalendarEvent; key: string; startY: number; to: number; now: number } | null>(null);

  const template = { gridTemplateColumns: `${gutter}px repeat(${columns.length}, minmax(${minColumn}px, 1fr))` };
  const height = (hours.to - hours.from) * hourHeight;
  // Low rows only have room for every other hour
  const labels = Array.from({ length: hours.to - hours.from }, (_, i) => hours.from + i)
    .filter((_, i) => hourHeight >= 24 * s || i % 2 === 0);
  const nowHour = now.getHours() + now.getMinutes() / 60;
  const showNow = nowHour >= hours.from && nowHour < hours.to;
  const today = columns.map((c) => isSameDay(c.day, now));
  const hourAt = (e: MouseEvent | DragEvent) =>
    hours.from + (e.clientY - e.currentTarget.getBoundingClientRect().top) / hourHeight;

  useEffect(() => {
    if (!resize) return;
    const move = (e: globalThis.MouseEvent) => {
      const delta = Math.round(((e.clientY - resize.startY) / hourHeight) * 4) / 4;
      setResize((r) => r && { ...r, now: Math.min(23.75, Math.max(hoursOnDay(r.event, columns.find((c) => c.key === r.key)!.day)!.from + 0.25, r.to + delta)) });
    };
    const up = () => {
      if (resize.now !== resize.to) onResize(resize.event, toTime(resize.now));
      setResize(null);
    };
    window.addEventListener("mousemove", move);
    window.addEventListener("mouseup", up);
    return () => {
      window.removeEventListener("mousemove", move);
      window.removeEventListener("mouseup", up);
    };
  }, [resize, hourHeight, onResize, columns]);

  const drop = (e: DragEvent, key: string) => {
    e.preventDefault();
    const d = dragged.current;
    if (d) onMove(d.event, d.from, key, toTime(hourAt(e) - d.grab));
    dragged.current = null;
    setTarget(null);
  };

  return (
    <div className="no-scrollbar overflow-x-auto">
      <div style={{ minWidth: gutter + columns.length * minColumn }}>
        <div className="grid" style={template}>
          <span />
          {columns.map((c) => <div key={c.key} className="min-w-0 px-1 pb-2">{c.header}</div>)}
        </div>

        {allDay.length > 0 && (
          <div className="grid gap-y-1 pb-2" style={{ ...template, gridAutoFlow: "dense" }}>
            {allDay.map(({ event, from, to }) => (
              <div key={`${event.id}-${from}`} className="min-w-0 px-0.5" style={{ gridColumn: `${from + 2} / ${to + 3}` }}>
                <EventBar event={event} members={members} day={columns[from].day} onOpen={onOpen} />
              </div>
            ))}
          </div>
        )}

        <div className="grid" style={template}>
          <div className="relative" style={{ height }}>
            {labels.map((h) => (
              <span
                key={h}
                className={cn(
                  "absolute right-2 text-xs tabular-nums text-muted-foreground",
                  h !== hours.from && "-translate-y-1/2",
                  showNow && today.some(Boolean) && Math.abs(h - nowHour) < 0.4 && "opacity-0"
                )}
                style={{ top: (h - hours.from) * hourHeight }}
              >
                {String(h).padStart(2, "0")}:00
              </span>
            ))}
            {showNow && today.some(Boolean) && (
              <span
                className="absolute right-2 -translate-y-1/2 text-xs font-medium tabular-nums text-primary"
                style={{ top: (nowHour - hours.from) * hourHeight }}
              >
                {String(now.getHours()).padStart(2, "0")}:{String(now.getMinutes()).padStart(2, "0")}
              </span>
            )}
          </div>

          {columns.map((c, ci) => (
            <div
              key={c.key}
              className="relative cursor-pointer border-l border-t"
              style={{
                height,
                backgroundImage: "linear-gradient(to bottom, transparent calc(100% - 1px), rgb(var(--line) / 0.07) 0)",
                backgroundSize: `100% ${hourHeight}px`,
              }}
              onClick={(e) => onCreate(c.key, toTime(Math.floor(hourAt(e))))}
              onDragOver={(e) => {
                e.preventDefault();
                const hour = Math.round((hourAt(e) - (dragged.current?.grab ?? 0)) * 4) / 4;
                if (target?.key !== c.key || target.hour !== hour) setTarget({ key: c.key, hour });
              }}
              onDragLeave={() => setTarget(null)}
              onDrop={(e) => drop(e, c.key)}
            >
              {target?.key === c.key && (
                <span className="pointer-events-none absolute inset-x-0 h-0.5 bg-primary" style={{ top: (target.hour - hours.from) * hourHeight }} />
              )}

              {placeBlocks(c.events.flatMap((event) => {
                const span = hoursOnDay(event, c.day);
                if (!span) return [];
                const to = resize?.event.id === event.id ? resize.now : span.to;
                return [{ item: event, from: span.from, to }];
              })).map(({ item: event, from, to, column, columns: count }) => {
                const h = Math.max(20 * s, (to - from) * hourHeight - 2);
                const color = c.color ?? colorOf(event, members);
                return (
                  <div
                    key={event.id}
                    className="group absolute px-0.5"
                    style={{
                      top: (from - hours.from) * hourHeight + 1, height: h,
                      left: `${(column / count) * 100}%`, width: `${100 / count}%`,
                    }}
                    draggable={!resize}
                    onDragStart={(e) => {
                      dragged.current = {
                        event, from: c.key,
                        grab: (e.clientY - e.currentTarget.getBoundingClientRect().top) / hourHeight,
                      };
                      e.dataTransfer.effectAllowed = "move";
                      e.dataTransfer.setData("text/plain", event.id);
                    }}
                    onDragEnd={() => { dragged.current = null; setTarget(null); }}
                  >
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); onOpen(event); }}
                      className="flex size-full gap-1.5 overflow-hidden rounded-md p-0.5 text-left"
                      style={{ backgroundColor: wash(color) }}
                    >
                      <PenStroke ids={event.assignedTo} members={members} />
                      <span className={cn("min-w-0 flex-1 text-[0.8125rem] leading-[1.2]", h >= 38 * s && "pt-1")}>
                        <span className={cn("block font-medium", h < 50 * s ? "truncate" : "line-clamp-2 break-words hyphens-auto")}>
                          {getEventDisplayTitle(event, c.day.getFullYear())}
                        </span>
                        {h >= 38 * s && (
                          <span className="block truncate text-xs tabular-nums text-soft">
                            {resize?.event.id === event.id ? `bis ${toTime(resize.now)}` : event.time}
                          </span>
                        )}
                      </span>
                    </button>
                    {to < 24 && (
                      <span
                        aria-hidden
                        className="absolute inset-x-0 bottom-0 hidden h-2 cursor-ns-resize [@media(hover:hover)]:block"
                        onClick={(e) => e.stopPropagation()}
                        onMouseDown={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          setResize({ event, key: c.key, startY: e.clientY, to, now: to });
                        }}
                      />
                    )}
                  </div>
                );
              })}

              {showNow && today[ci] && (
                <span
                  className="pointer-events-none absolute inset-x-0 z-10 h-px bg-primary"
                  style={{ top: (nowHour - hours.from) * hourHeight }}
                />
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
