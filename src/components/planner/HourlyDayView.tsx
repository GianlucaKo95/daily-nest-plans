import { CalendarEvent, FamilyMember } from "@/types/planner";
import { MemberAvatar } from "./MemberSelect";
import { cn } from "@/lib/utils";
import { Clock, Pencil, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

interface HourlyDayViewProps {
  members: FamilyMember[];
  events: CalendarEvent[];
  onEditEvent: (event: CalendarEvent) => void;
  onDeleteEvent: (id: string) => void;
}

const HOURS = Array.from({ length: 24 }, (_, i) => i);

function formatHour(hour: number): string {
  if (hour === 0) return "12 AM";
  if (hour < 12) return `${hour} AM`;
  if (hour === 12) return "12 PM";
  return `${hour - 12} PM`;
}

function parseTime(time: string): number {
  const [hours, minutes] = time.split(":").map(Number);
  return hours + minutes / 60;
}

function getEventPosition(event: CalendarEvent): { top: number; height: number } | null {
  if (event.isAllDay || !event.time) return null;
  
  const startHour = parseTime(event.time);
  const endHour = event.endTime ? parseTime(event.endTime) : startHour + 1;
  const duration = Math.max(endHour - startHour, 0.5); // Minimum 30 min display
  
  return {
    top: startHour * 48, // 48px per hour
    height: duration * 48,
  };
}

export function HourlyDayView({ members, events, onEditEvent, onDeleteEvent }: HourlyDayViewProps) {
  // Separate all-day events from timed events
  const allDayEvents = events.filter((e) => e.isAllDay);
  const timedEvents = events.filter((e) => !e.isAllDay && e.time);

  // Get events for a specific member
  const getEventsForMember = (memberId: string, eventsList: CalendarEvent[]) => {
    return eventsList.filter((e) => e.assignedTo.includes(memberId));
  };

  // Get unassigned events
  const getUnassignedEvents = (eventsList: CalendarEvent[]) => {
    return eventsList.filter((e) => e.assignedTo.length === 0);
  };

  const unassignedAllDay = getUnassignedEvents(allDayEvents);
  const unassignedTimed = getUnassignedEvents(timedEvents);

  // If no members, show a simple list view
  if (members.length === 0) {
    return (
      <div className="text-center text-muted-foreground py-8">
        <p>Add family members to see their daily schedules</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* All-day events section */}
      {allDayEvents.length > 0 && (
        <div className="border-b pb-3">
          <div className="text-sm font-medium text-muted-foreground mb-2 flex items-center gap-2">
            <Clock className="h-4 w-4" />
            All Day
          </div>
          <div className="grid gap-2" style={{ gridTemplateColumns: `80px repeat(${members.length}, 1fr)` }}>
            <div /> {/* Empty cell for time column */}
            {members.map((member) => {
              const memberAllDay = getEventsForMember(member.id, allDayEvents);
              return (
                <div key={member.id} className="space-y-1">
                  {memberAllDay.map((event) => (
                    <EventCard
                      key={event.id}
                      event={event}
                      member={member}
                      onEdit={() => onEditEvent(event)}
                      onDelete={() => onDeleteEvent(event.id)}
                      compact
                    />
                  ))}
                </div>
              );
            })}
          </div>
          {unassignedAllDay.length > 0 && (
            <div className="mt-2 pl-[80px]">
              <div className="text-xs text-muted-foreground mb-1">Unassigned</div>
              <div className="flex flex-wrap gap-1">
                {unassignedAllDay.map((event) => (
                  <EventCard
                    key={event.id}
                    event={event}
                    onEdit={() => onEditEvent(event)}
                    onDelete={() => onDeleteEvent(event.id)}
                    compact
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Hourly grid */}
      <div className="overflow-x-auto">
        <div
          className="grid min-w-[600px]"
          style={{ gridTemplateColumns: `80px repeat(${members.length}, 1fr)` }}
        >
          {/* Header row with member avatars */}
          <div className="sticky top-0 bg-background z-10 border-b pb-2" />
          {members.map((member) => (
            <div
              key={member.id}
              className="sticky top-0 bg-background z-10 border-b pb-2 flex flex-col items-center gap-1"
            >
              <MemberAvatar member={member} size="md" />
              <span className="text-sm font-medium truncate max-w-full px-1">
                {member.name}
              </span>
            </div>
          ))}

          {/* Time slots and events */}
          <div className="col-span-full grid" style={{ gridTemplateColumns: `80px repeat(${members.length}, 1fr)` }}>
            {/* Time labels column */}
            <div className="relative">
              {HOURS.map((hour) => (
                <div
                  key={hour}
                  className="h-12 border-b border-dashed border-muted text-xs text-muted-foreground pr-2 text-right"
                  style={{ lineHeight: "12px" }}
                >
                  {formatHour(hour)}
                </div>
              ))}
            </div>

            {/* Member columns */}
            {members.map((member) => {
              const memberEvents = getEventsForMember(member.id, timedEvents);
              return (
                <div
                  key={member.id}
                  className="relative border-l"
                  style={{ height: 24 * 48 }} // 24 hours * 48px
                >
                  {/* Hour grid lines */}
                  {HOURS.map((hour) => (
                    <div
                      key={hour}
                      className="absolute w-full h-12 border-b border-dashed border-muted"
                      style={{ top: hour * 48 }}
                    />
                  ))}

                  {/* Events */}
                  {memberEvents.map((event) => {
                    const position = getEventPosition(event);
                    if (!position) return null;

                    return (
                      <div
                        key={event.id}
                        className="absolute left-1 right-1 z-10"
                        style={{
                          top: position.top,
                          height: Math.max(position.height, 24),
                        }}
                      >
                        <EventCard
                          event={event}
                          member={member}
                          onEdit={() => onEditEvent(event)}
                          onDelete={() => onDeleteEvent(event.id)}
                          showTime
                        />
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>

        {/* Unassigned timed events */}
        {unassignedTimed.length > 0 && (
          <div className="mt-4 pt-3 border-t">
            <div className="text-sm font-medium text-muted-foreground mb-2">
              Unassigned Events
            </div>
            <div className="flex flex-wrap gap-2">
              {unassignedTimed.map((event) => (
                <EventCard
                  key={event.id}
                  event={event}
                  onEdit={() => onEditEvent(event)}
                  onDelete={() => onDeleteEvent(event.id)}
                  showTime
                />
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

interface EventCardProps {
  event: CalendarEvent;
  member?: FamilyMember;
  onEdit: () => void;
  onDelete: () => void;
  compact?: boolean;
  showTime?: boolean;
}

function EventCard({ event, member, onEdit, onDelete, compact, showTime }: EventCardProps) {
  const bgColor = member?.color || "hsl(var(--primary))";

  return (
    <div
      className={cn(
        "rounded-md text-white overflow-hidden group relative",
        compact ? "px-2 py-1 text-xs" : "px-2 py-1.5 text-sm h-full"
      )}
      style={{ backgroundColor: bgColor }}
    >
      <div className="flex items-start justify-between gap-1">
        <div className="flex-1 min-w-0">
          <div className="font-medium truncate">{event.title}</div>
          {showTime && event.time && (
            <div className="text-xs opacity-80">
              {event.time}
              {event.endTime && ` – ${event.endTime}`}
            </div>
          )}
        </div>
        <div className="flex gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
          <Button
            variant="ghost"
            size="icon"
            className="h-5 w-5 text-white/80 hover:text-white hover:bg-white/20"
            onClick={(e) => {
              e.stopPropagation();
              onEdit();
            }}
          >
            <Pencil className="h-3 w-3" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-5 w-5 text-white/80 hover:text-white hover:bg-white/20"
            onClick={(e) => {
              e.stopPropagation();
              onDelete();
            }}
          >
            <X className="h-3 w-3" />
          </Button>
        </div>
      </div>
    </div>
  );
}
