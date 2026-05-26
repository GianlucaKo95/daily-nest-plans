import { useState, useCallback } from "react";
import { CalendarEvent, FamilyMember } from "@/types/planner";
import {
  format,
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  addDays,
  isSameMonth,
  isSameDay,
} from "date-fns";
import { de } from "date-fns/locale";
import { cn } from "@/lib/utils";
import { getEventDisplayTitle } from "@/lib/eventUtils";
import { getEventBgStyle, isHolidayEvent } from "@/lib/eventColors";
import { MemberAvatar } from "./MemberSelect";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface MonthlyViewProps {
  members: FamilyMember[];
  events: CalendarEvent[];
  selectedDate: Date;
  onSelectDate: (date: Date) => void;
  onEditEvent: (event: CalendarEvent) => void;
  onMoveEvent?: (eventId: string, newDate: Date) => void;
  eventOccursOnDate: (event: CalendarEvent, date: Date) => boolean;
}

const MAX_VISIBLE_EVENTS = 3;
const WEEKDAY_LABELS = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"];

export function MonthlyView({
  members,
  events,
  selectedDate,
  onSelectDate,
  onEditEvent,
  onMoveEvent,
  eventOccursOnDate,
}: MonthlyViewProps) {
  const [dragOverDay, setDragOverDay] = useState<string | null>(null);

  const monthStart = startOfMonth(selectedDate);
  const monthEnd = endOfMonth(selectedDate);
  const calendarStart = startOfWeek(monthStart, { weekStartsOn: 1 });
  const calendarEnd = endOfWeek(monthEnd, { weekStartsOn: 1 });

  const days: Date[] = [];
  let current = calendarStart;
  while (current <= calendarEnd) {
    days.push(current);
    current = addDays(current, 1);
  }

  const weeks: Date[][] = [];
  for (let i = 0; i < days.length; i += 7) {
    weeks.push(days.slice(i, i + 7));
  }

  const today = new Date();

  const getEventsForDay = (day: Date) => {
    return events
      .filter((e) => eventOccursOnDate(e, day))
      .sort((a, b) => {
        if (a.isAllDay && !b.isAllDay) return -1;
        if (!a.isAllDay && b.isAllDay) return 1;
        return (a.time || "00:00").localeCompare(b.time || "00:00");
      });
  };

  const getMemberColor = (event: CalendarEvent): string => {
    if (event.assignedTo.length > 0) {
      const member = members.find((m) => m.id === event.assignedTo[0]);
      return member?.color || "hsl(var(--primary))";
    }
    return "hsl(var(--primary))";
  };

  const getEventStyle = (event: CalendarEvent) => getEventBgStyle(event, members);

  const handleDragStart = useCallback(
    (e: React.DragEvent, event: CalendarEvent) => {
      e.dataTransfer.setData("text/plain", event.id);
      e.dataTransfer.effectAllowed = "move";
    },
    []
  );

  const handleDragOver = useCallback(
    (e: React.DragEvent, dayKey: string) => {
      e.preventDefault();
      e.dataTransfer.dropEffect = "move";
      setDragOverDay(dayKey);
    },
    []
  );

  const handleDragLeave = useCallback(() => {
    setDragOverDay(null);
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent, day: Date) => {
      e.preventDefault();
      setDragOverDay(null);
      const eventId = e.dataTransfer.getData("text/plain");
      if (eventId && onMoveEvent) {
        onMoveEvent(eventId, day);
      }
    },
    [onMoveEvent]
  );

  const getEventTooltipContent = (event: CalendarEvent, day: Date) => {
    const eventMembers = event.assignedTo
      .map((id) => members.find((m) => m.id === id))
      .filter(Boolean) as FamilyMember[];

    return (
      <div className="space-y-1.5 max-w-[220px]">
        <div className="font-semibold text-sm">
          {getEventDisplayTitle(event, day.getFullYear())}
        </div>
        {!event.isAllDay && event.time && (
          <div className="text-xs text-muted-foreground flex items-center gap-1">
            🕐 {event.time}
            {event.endTime && ` – ${event.endTime}`}
          </div>
        )}
        {event.isAllDay && (
          <div className="text-xs text-muted-foreground">Ganztägig</div>
        )}
        {event.recurrence !== "none" && (
          <div className="text-xs text-muted-foreground">
            🔁{" "}
            {event.recurrence === "daily"
              ? "Täglich"
              : event.recurrence === "weekly"
              ? "Wöchentlich"
              : event.recurrence === "monthly"
              ? "Monatlich"
              : "Jährlich"}
          </div>
        )}
        {eventMembers.length > 0 && (
          <div className="flex items-center gap-1.5 pt-1 border-t border-border">
            {eventMembers.map((m) => (
              <div key={m.id} className="flex items-center gap-1">
                <MemberAvatar member={m} size="xs" />
                <span className="text-xs">{m.name}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  };

  return (
    <TooltipProvider delayDuration={400}>
      <div className="w-full">
        {/* Weekday header */}
        <div className="grid grid-cols-7 border-b border-border">
          {WEEKDAY_LABELS.map((label) => (
            <div
              key={label}
              className="py-2 text-center text-sm font-semibold text-muted-foreground border-r last:border-r-0 border-border"
            >
              {label}
            </div>
          ))}
        </div>

        {/* Weeks */}
        {weeks.map((week, weekIdx) => (
          <div
            key={weekIdx}
            className="grid grid-cols-7 border-b last:border-b-0 border-border"
          >
            {week.map((day) => {
              const dayKey = day.toISOString();
              const dayEvents = getEventsForDay(day);
              const isCurrentMonth = isSameMonth(day, selectedDate);
              const isToday = isSameDay(day, today);
              const isSelected = isSameDay(day, selectedDate);
              const visibleEvents = dayEvents.slice(0, MAX_VISIBLE_EVENTS);
              const overflowCount = dayEvents.length - MAX_VISIBLE_EVENTS;
              const isDragOver = dragOverDay === dayKey;

              return (
                <div
                  key={dayKey}
                  className={cn(
                    "min-h-[120px] border-r last:border-r-0 border-border p-1 cursor-pointer transition-colors hover:bg-muted/40",
                    !isCurrentMonth && "bg-muted/20",
                    isSelected && "bg-primary/5",
                    isDragOver &&
                      "bg-primary/15 ring-2 ring-primary/40 ring-inset"
                  )}
                  onClick={() => onSelectDate(day)}
                  onDragOver={(e) => handleDragOver(e, dayKey)}
                  onDragLeave={handleDragLeave}
                  onDrop={(e) => handleDrop(e, day)}
                >
                  {/* Day number + member avatars */}
                  <div className="flex items-center justify-between mb-1">
                    <span
                      className={cn(
                        "inline-flex items-center justify-center w-7 h-7 text-sm font-medium rounded-full",
                        isToday && "bg-primary text-primary-foreground",
                        !isToday &&
                          isCurrentMonth &&
                          "text-foreground",
                        !isToday &&
                          !isCurrentMonth &&
                          "text-muted-foreground/50"
                      )}
                    >
                      {format(day, "d")}
                    </span>
                    {(() => {
                      const dayMembers = dayEvents
                        .flatMap((e) => e.assignedTo)
                        .filter((id, i, arr) => arr.indexOf(id) === i)
                        .map((id) => members.find((m) => m.id === id))
                        .filter(Boolean) as FamilyMember[];
                      return dayMembers.length > 0 ? (
                        <div className="flex -space-x-1.5">
                          {dayMembers.slice(0, 3).map((member) => (
                            <MemberAvatar
                              key={member.id}
                              member={member}
                              size="sm"
                            />
                          ))}
                          {dayMembers.length > 3 && (
                            <span className="text-[9px] text-muted-foreground ml-1">
                              +{dayMembers.length - 3}
                            </span>
                          )}
                        </div>
                      ) : null;
                    })()}
                  </div>

                  {/* Events list */}
                  <div className="space-y-0.5">
                    {visibleEvents.map((event) => {
                      const eventMembers = event.assignedTo
                        .map((id) => members.find((m) => m.id === id))
                        .filter(Boolean) as FamilyMember[];
                      return (
                        <Tooltip key={event.id}>
                          <TooltipTrigger asChild>
                            <div
                              draggable={!isHolidayEvent(event)}
                              onDragStart={(e) => {
                                if (isHolidayEvent(event)) { e.preventDefault(); return; }
                                handleDragStart(e, event);
                              }}
                              className={cn(
                                "flex items-center gap-1 px-1.5 py-0.5 rounded text-xs hover:opacity-80 transition-opacity truncate",
                                isHolidayEvent(event)
                                  ? "cursor-default"
                                  : "cursor-grab active:cursor-grabbing"
                              )}
                              style={getEventStyle(event)}
                              onClick={(e) => {
                                e.stopPropagation();
                                onEditEvent(event);
                              }}
                            >
                              {isHolidayEvent(event) && (
                                <span className="shrink-0 text-[10px]">🎌</span>
                              )}
                              {!event.isAllDay && event.time && (
                                <span className="text-muted-foreground shrink-0 text-[10px] font-medium">
                                  {event.time}
                                </span>
                              )}
                              <span className="truncate font-medium text-foreground">
                                {getEventDisplayTitle(
                                  event,
                                  day.getFullYear()
                                )}
                              </span>
                              {!isHolidayEvent(event) && eventMembers.length > 0 && (
                                <div className="flex -space-x-1 ml-auto shrink-0">
                                  {eventMembers
                                    .slice(0, 2)
                                    .map((m) => (
                                      <MemberAvatar
                                        key={m.id}
                                        member={m}
                                        size="xs"
                                      />
                                    ))}
                                  {eventMembers.length > 2 && (
                                    <span className="text-[8px] text-muted-foreground ml-0.5">
                                      +{eventMembers.length - 2}
                                    </span>
                                  )}
                                </div>
                              )}
                            </div>
                          </TooltipTrigger>
                          <TooltipContent
                            side="right"
                            className="p-3"
                          >
                            {getEventTooltipContent(event, day)}
                          </TooltipContent>
                        </Tooltip>
                      );
                    })}
                    {overflowCount > 0 && (
                      <div className="text-[10px] text-muted-foreground px-1.5 font-medium">
                        +{overflowCount} weitere
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </TooltipProvider>
  );
}
