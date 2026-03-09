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
  getDay,
} from "date-fns";
import { de } from "date-fns/locale";
import { cn } from "@/lib/utils";
import { getEventDisplayTitle } from "@/lib/eventUtils";
import { MemberAvatar } from "./MemberSelect";

interface MonthlyViewProps {
  members: FamilyMember[];
  events: CalendarEvent[];
  selectedDate: Date;
  onSelectDate: (date: Date) => void;
  onEditEvent: (event: CalendarEvent) => void;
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
  eventOccursOnDate,
}: MonthlyViewProps) {
  const monthStart = startOfMonth(selectedDate);
  const monthEnd = endOfMonth(selectedDate);
  const calendarStart = startOfWeek(monthStart, { weekStartsOn: 1 });
  const calendarEnd = endOfWeek(monthEnd, { weekStartsOn: 1 });

  // Build array of all days to display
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

  const getMember = (event: CalendarEvent): FamilyMember | undefined => {
    if (event.assignedTo.length > 0) {
      return members.find((m) => m.id === event.assignedTo[0]);
    }
    return undefined;
  };

  return (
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
        <div key={weekIdx} className="grid grid-cols-7 border-b last:border-b-0 border-border">
          {week.map((day) => {
            const dayEvents = getEventsForDay(day);
            const isCurrentMonth = isSameMonth(day, selectedDate);
            const isToday = isSameDay(day, today);
            const isSelected = isSameDay(day, selectedDate);
            const visibleEvents = dayEvents.slice(0, MAX_VISIBLE_EVENTS);
            const overflowCount = dayEvents.length - MAX_VISIBLE_EVENTS;

            return (
              <div
                key={day.toISOString()}
                className={cn(
                  "min-h-[120px] border-r last:border-r-0 border-border p-1 cursor-pointer transition-colors hover:bg-muted/40",
                  !isCurrentMonth && "bg-muted/20",
                  isSelected && "bg-primary/5"
                )}
                onClick={() => onSelectDate(day)}
              >
                {/* Day number + member avatars */}
                <div className="flex items-center justify-between mb-1">
                  <span
                    className={cn(
                      "inline-flex items-center justify-center w-7 h-7 text-sm font-medium rounded-full",
                      isToday && "bg-primary text-primary-foreground",
                      !isToday && isCurrentMonth && "text-foreground",
                      !isToday && !isCurrentMonth && "text-muted-foreground/50"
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
                          <MemberAvatar key={member.id} member={member} size="sm" />
                        ))}
                        {dayMembers.length > 3 && (
                          <span className="text-[9px] text-muted-foreground ml-1">+{dayMembers.length - 3}</span>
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
                      <div
                        key={event.id}
                        className="flex items-center gap-1 px-1.5 py-0.5 rounded text-xs cursor-pointer hover:opacity-80 transition-opacity truncate"
                        style={{
                          backgroundColor: getMemberColor(event) + "22",
                          borderLeft: `3px solid ${getMemberColor(event)}`,
                        }}
                        onClick={(e) => {
                          e.stopPropagation();
                          onEditEvent(event);
                        }}
                        title={getEventDisplayTitle(event, day.getFullYear())}
                      >
                        {!event.isAllDay && event.time && (
                          <span className="text-muted-foreground shrink-0 text-[10px] font-medium">
                            {event.time}
                          </span>
                        )}
                        <span className="truncate font-medium text-foreground">
                          {getEventDisplayTitle(event, day.getFullYear())}
                        </span>
                        {eventMembers.length > 0 && (
                          <div className="flex -space-x-1 ml-auto shrink-0">
                            {eventMembers.slice(0, 2).map((m) => (
                              <MemberAvatar key={m.id} member={m} size="xs" />
                            ))}
                            {eventMembers.length > 2 && (
                              <span className="text-[8px] text-muted-foreground ml-0.5">+{eventMembers.length - 2}</span>
                            )}
                          </div>
                        )}
                      </div>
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
  );
}
