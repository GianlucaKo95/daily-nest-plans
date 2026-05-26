import { useMemo } from "react";
import { useState } from "react";
import { CalendarEvent, FamilyMember } from "@/types/planner";
import { format, addDays, startOfWeek, isSameDay } from "date-fns";
import { de } from "date-fns/locale";
import { cn } from "@/lib/utils";
import { getEventDisplayTitle } from "@/lib/eventUtils";
import { getEventColorStyle, isHolidayEvent } from "@/lib/eventColors";
import { Button } from "@/components/ui/button";
import { Pencil, X } from "lucide-react";
import { MemberAvatar } from "./MemberSelect";

interface WeeklyViewProps {
  members: FamilyMember[];
  events: CalendarEvent[];
  selectedDate: Date;
  onEditEvent: (event: CalendarEvent) => void;
  onDeleteEvent: (id: string) => void;
  onSelectDate: (date: Date) => void;
  onMoveEvent?: (eventId: string, newDate: Date, newTime?: string) => void;
  onCreateAtSlot?: (date: Date, time: string) => void;
  eventOccursOnDate: (event: CalendarEvent, date: Date) => boolean;
}

const HOURS = Array.from({ length: 24 }, (_, i) => i);
const HOUR_HEIGHT = 40;

function formatHour(hour: number): string {
  return `${hour.toString().padStart(2, "0")}:00`;
}

function parseTime(time: string): number {
  const [hours, minutes] = time.split(":").map(Number);
  return hours + minutes / 60;
}

export function WeeklyView({
  members,
  events,
  selectedDate,
  onEditEvent,
  onDeleteEvent,
  onSelectDate,
  onMoveEvent,
  onCreateAtSlot,
  eventOccursOnDate,
}: WeeklyViewProps) {
  const [draggedEvent, setDraggedEvent] = useState<CalendarEvent | null>(null);
  const [dropTarget, setDropTarget] = useState<{ day: string; hour?: number } | null>(null);

  const handleDragStart = (e: React.DragEvent, event: CalendarEvent) => {
    setDraggedEvent(event);
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", event.id);
  };

  const handleDragEnd = () => {
    setDraggedEvent(null);
    setDropTarget(null);
  };

  const handleDragOver = (e: React.DragEvent, day: Date, hour?: number) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    setDropTarget({ day: day.toISOString(), hour });
  };

  const handleDragLeave = () => {
    setDropTarget(null);
  };

  const handleDrop = (e: React.DragEvent, day: Date, hour?: number) => {
    e.preventDefault();
    if (!draggedEvent || !onMoveEvent) return;

    const newTime = hour !== undefined
      ? `${hour.toString().padStart(2, "0")}:00`
      : undefined;

    onMoveEvent(draggedEvent.id, day, newTime);
    setDraggedEvent(null);
    setDropTarget(null);
  };
  const weekStart = startOfWeek(selectedDate, { weekStartsOn: 1 });
  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));

  const eventsPerDay = useMemo(() => {
    return weekDays.map((day) => ({
      day,
      events: events.filter((e) => eventOccursOnDate(e, day)),
    }));
  }, [weekDays, events]);

  const getEventsForDay = (day: Date) => {
    return eventsPerDay.find((e) => isSameDay(e.day, day))?.events ?? [];
  };

  const isToday = (day: Date) => {
    const today = new Date();
    return isSameDay(day, today);
  };

  const getColorStyle = (event: CalendarEvent) => getEventColorStyle(event, members);

  return (
    <div className="overflow-x-auto">
      <div className="min-w-[800px]">
        {/* Header with days */}
        <div className="grid grid-cols-8 border-b">
          <div className="w-16" /> {/* Time column spacer */}
          {weekDays.map((day) => {
            const dayMembers = getEventsForDay(day)
              .flatMap((e) => e.assignedTo)
              .filter((id, i, arr) => arr.indexOf(id) === i)
              .map((id) => members.find((m) => m.id === id))
              .filter(Boolean) as FamilyMember[];

            return (
              <div
                key={day.toISOString()}
                className={cn(
                  "p-2 text-center border-l cursor-pointer hover:bg-muted/50 transition-colors",
                  isToday(day) && "bg-primary/10",
                  isSameDay(day, selectedDate) && "bg-primary/20"
                )}
                onClick={() => onSelectDate(day)}
              >
                <div className="text-xs text-muted-foreground">
                  {format(day, "EEE", { locale: de })}
                </div>
                <div
                  className={cn(
                    "text-lg font-semibold",
                    isToday(day) && "text-primary"
                  )}
                >
                  {format(day, "d")}
                </div>
                {dayMembers.length > 0 && (
                  <div className="flex justify-center -space-x-2 mt-2">
                    {dayMembers.slice(0, 4).map((member) => (
                      <MemberAvatar key={member.id} member={member} size="sm" />
                    ))}
                    {dayMembers.length > 4 && (
                      <span className="text-[10px] text-muted-foreground ml-1">+{dayMembers.length - 4}</span>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* All-day events row */}
        <div className="grid grid-cols-8 border-b min-h-[40px]">
          <div className="w-16 text-xs text-muted-foreground pr-2 text-right py-1">
            Ganztägig
          </div>
          {weekDays.map((day) => {
            const dayEvents = getEventsForDay(day).filter((e) => e.isAllDay);
            return (
              <div
                key={day.toISOString()}
                className={cn(
                  "border-l p-1 space-y-1 transition-colors",
                  dropTarget?.day === day.toISOString() && dropTarget?.hour === undefined && "bg-primary/20"
                )}
                onDragOver={(e) => handleDragOver(e, day)}
                onDragLeave={handleDragLeave}
                onDrop={(e) => handleDrop(e, day)}
              >
                {dayEvents.slice(0, 2).map((event) => (
                  <div
                    key={event.id}
                    draggable={!isHolidayEvent(event)}
                    onDragStart={(e) => {
                      if (isHolidayEvent(event)) { e.preventDefault(); return; }
                      handleDragStart(e, event);
                    }}
                    onDragEnd={handleDragEnd}
                    className={cn(
                      "text-xs px-1 py-0.5 rounded truncate group relative",
                      isHolidayEvent(event)
                        ? "text-amber-800 cursor-default"
                        : "text-white cursor-grab active:cursor-grabbing",
                      draggedEvent?.id === event.id && "opacity-50"
                    )}
                    style={getColorStyle(event)}
                  >
                    {isHolidayEvent(event) && <span className="mr-0.5">🎌</span>}
                    <span className="truncate">{getEventDisplayTitle(event, day.getFullYear())}</span>
                    {!isHolidayEvent(event) && (
                      <div className="absolute right-0 top-0 hidden group-hover:flex gap-0.5 bg-black/20 rounded">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-4 w-4 text-white/80 hover:text-white"
                          onClick={(e) => {
                            e.stopPropagation();
                            onEditEvent(event);
                          }}
                        >
                          <Pencil className="h-2 w-2" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-4 w-4 text-white/80 hover:text-white"
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeleteEvent(event.id);
                          }}
                        >
                          <X className="h-2 w-2" />
                        </Button>
                      </div>
                    )}
                  </div>
                ))}
                {dayEvents.length > 2 && (
                  <div className="text-xs text-muted-foreground">
                    +{dayEvents.length - 2} weitere
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Hourly grid */}
        <div className="relative grid grid-cols-8" style={{ height: 24 * HOUR_HEIGHT }}>
          {/* Time labels */}
          <div className="w-16">
            {HOURS.map((hour) => (
              <div
                key={hour}
                className="h-10 text-xs text-muted-foreground pr-2 text-right border-b border-dashed"
                style={{ lineHeight: "10px" }}
              >
                {hour > 0 && formatHour(hour)}
              </div>
            ))}
          </div>

          {/* Day columns */}
          {weekDays.map((day) => {
            const timedEvents = getEventsForDay(day).filter(
              (e) => !e.isAllDay && e.time
            );

            return (
              <div
                key={day.toISOString()}
                className={cn(
                  "relative border-l",
                  isSameDay(day, selectedDate) && "bg-primary/5"
                )}
                onClick={() => onSelectDate(day)}
              >
                {/* Hour grid lines */}
                {HOURS.map((hour) => (
                  <div
                    key={hour}
                    className={cn(
                      "h-10 border-b border-dashed border-muted hover:bg-muted/30 cursor-pointer transition-colors",
                      dropTarget?.day === day.toISOString() && dropTarget?.hour === hour && "bg-primary/20"
                    )}
                    onDragOver={(e) => handleDragOver(e, day, hour)}
                    onDragLeave={handleDragLeave}
                    onDrop={(e) => handleDrop(e, day, hour)}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (onCreateAtSlot) {
                        onCreateAtSlot(day, `${hour.toString().padStart(2, "0")}:00`);
                      }
                    }}
                  />
                ))}

                {/* Events — collision-aware layout */}
                {(() => {
                  // Compute top/height for each event
                  type Pos = { event: CalendarEvent; top: number; height: number; duration: number };
                  const positions: Pos[] = timedEvents.map((event) => {
                    const parseLocal = (d: string | Date) => d instanceof Date ? d :
                      (/^\d{4}-\d{2}-\d{2}$/.test(d as string)
                        ? (() => { const [y,m,dd] = (d as string).split("-").map(Number); return new Date(y,m-1,dd); })()
                        : new Date(d as string));
                    const oStart = parseLocal(event.date).toDateString();
                    const oEnd   = event.endDate ? parseLocal(event.endDate).toDateString() : oStart;
                    const cur    = day.toDateString();
                    const isRec  = event.recurrence && event.recurrence !== "none";
                    const isRecOcc = isRec && oStart !== cur;
                    let s: number, e: number;
                    if (isRecOcc) {
                      s = parseTime(event.time!); e = event.endTime ? parseTime(event.endTime) : s + 1;
                      if (e <= s) e = s + 1;
                    } else if (oStart === cur && oEnd === cur) {
                      s = parseTime(event.time!); e = event.endTime ? parseTime(event.endTime) : s + 1;
                      if (e <= s && !event.endDate) e = 24;
                    } else if (oStart === cur) { s = parseTime(event.time!); e = 24;
                    } else if (oEnd === cur)   { s = 0; e = event.endTime ? parseTime(event.endTime) : 24;
                    } else                      { s = 0; e = 24; }
                    const dur = Math.max(e - s, 0.5);
                    return { event, top: s * HOUR_HEIGHT, height: Math.max(dur * HOUR_HEIGHT - 2, 16), duration: dur };
                  });

                  // Collision detection — greedy column assignment
                  const cols      = new Array(positions.length).fill(0);
                  const colCounts = new Array(positions.length).fill(1);
                  for (let i = 0; i < positions.length; i++) {
                    const group = positions
                      .map((_, j) => j)
                      .filter((j) => positions[i].top < positions[j].top + positions[j].height &&
                                     positions[i].top + positions[i].height > positions[j].top);
                    if (group.length > 1) {
                      const used = new Set<number>();
                      for (const idx of group) { let c = 0; while (used.has(c)) c++; cols[idx] = c; used.add(c); }
                      for (const idx of group) colCounts[idx] = group.length;
                    }
                  }

                  return positions.map(({ event, top, height, duration }, i) => {
                    const colIndex = cols[i];
                    const colCount = colCounts[i];
                    const widthPct = 100 / colCount;
                    return (
                      <div
                        key={event.id}
                        draggable={!isHolidayEvent(event)}
                        onDragStart={(e) => {
                          if (isHolidayEvent(event)) { e.preventDefault(); return; }
                          handleDragStart(e, event);
                        }}
                        onDragEnd={handleDragEnd}
                        className={cn(
                          "absolute rounded text-xs overflow-hidden group",
                          isHolidayEvent(event)
                            ? "text-amber-800 cursor-default"
                            : "text-white cursor-grab active:cursor-grabbing",
                          draggedEvent?.id === event.id && "opacity-50"
                        )}
                        style={{
                          top,
                          height,
                          left:  `calc(${colIndex * widthPct}% + 2px)`,
                          width: `calc(${widthPct}% - 4px)`,
                          ...getColorStyle(event),
                        }}
                        onClick={(e) => {
                          e.stopPropagation();
                          onEditEvent(event);
                        }}
                      >
                        <div className="px-1 py-0.5 truncate font-medium">
                          {getEventDisplayTitle(event, day.getFullYear())}
                        </div>
                        {duration >= 1 && (
                          <div className="px-1 text-[10px] opacity-80">
                            {event.time}
                          </div>
                        )}
                      </div>
                    );
                  });
                })()}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
