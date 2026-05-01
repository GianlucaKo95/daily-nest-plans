import { useMemo } from "react";
import { useState } from "react";
import { CalendarEvent, FamilyMember } from "@/types/planner";
import { format, addDays, startOfWeek, isSameDay } from "date-fns";
import { de } from "date-fns/locale";
import { cn } from "@/lib/utils";
import { getEventDisplayTitle } from "@/lib/eventUtils";
import { getEventColorStyle } from "@/lib/eventColors";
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
                    draggable
                    onDragStart={(e) => handleDragStart(e, event)}
                    onDragEnd={handleDragEnd}
                    className={cn(
                      "text-xs px-1 py-0.5 rounded truncate text-white group relative cursor-grab active:cursor-grabbing",
                      draggedEvent?.id === event.id && "opacity-50"
                    )}
                    style={getColorStyle(event)}
                  >
                    <span className="truncate">{getEventDisplayTitle(event, day.getFullYear())}</span>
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

                {/* Events */}
                {timedEvents.map((event) => {
                  // Use local date parsing to avoid UTC midnight timezone bug
                  const originalStartDay = (() => { const s = event.date instanceof Date ? event.date : (/^\d{4}-\d{2}-\d{2}$/.test(event.date) ? new Date(...(event.date.split("-").map(Number) as [number,number,number]).map((v,i) => i===1?v-1:v) as [number,number,number]) : new Date(event.date)); return s.toDateString(); })();
                  const eventEndDay = event.endDate ? (() => { const e = event.endDate instanceof Date ? event.endDate : (/^\d{4}-\d{2}-\d{2}$/.test(event.endDate) ? new Date(...(event.endDate.split("-").map(Number) as [number,number,number]).map((v,i) => i===1?v-1:v) as [number,number,number]) : new Date(event.endDate)); return e.toDateString(); })() : originalStartDay;
                  const currentDay = day.toDateString();
                  const isRecurring = event.recurrence && event.recurrence !== "none";
                  const isRecurrenceOccurrence = isRecurring && originalStartDay !== currentDay;

                  let startHour: number;
                  let endHour: number;

                  if (isRecurrenceOccurrence) {
                    // Recurring occurrence: show at original time on this day
                    startHour = parseTime(event.time!);
                    endHour = event.endTime ? parseTime(event.endTime) : startHour + 1;
                    if (endHour <= startHour) endHour = startHour + 1;
                  } else if (originalStartDay === currentDay && eventEndDay === currentDay) {
                    startHour = parseTime(event.time!);
                    endHour = event.endTime ? parseTime(event.endTime) : startHour + 1;
                    if (endHour <= startHour && !event.endDate) endHour = 24;
                  } else if (originalStartDay === currentDay) {
                    startHour = parseTime(event.time!);
                    endHour = 24;
                  } else if (eventEndDay === currentDay) {
                    startHour = 0;
                    endHour = event.endTime ? parseTime(event.endTime) : 24;
                  } else {
                    startHour = 0;
                    endHour = 24;
                  }

                  const duration = Math.max(endHour - startHour, 0.5);

                  return (
                    <div
                      key={event.id}
                      draggable
                      onDragStart={(e) => handleDragStart(e, event)}
                      onDragEnd={handleDragEnd}
                      className={cn(
                        "absolute left-0.5 right-0.5 rounded text-xs text-white overflow-hidden group cursor-grab active:cursor-grabbing",
                        draggedEvent?.id === event.id && "opacity-50"
                      )}
                      style={{
                        top: startHour * HOUR_HEIGHT,
                        height: Math.max(duration * HOUR_HEIGHT - 2, 16),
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
                })}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
