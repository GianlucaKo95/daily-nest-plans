import { useState } from "react";
import { Calendar } from "@/components/ui/calendar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Plus, X, CalendarDays, Filter, Repeat, Pencil, Clock } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { CalendarEvent, FamilyMember, RecurrenceType } from "@/types/planner";
import { format, isSameDay, addDays, addWeeks, addMonths, addYears, isBefore, isAfter, startOfDay } from "date-fns";
import { MultiMemberSelect } from "./MultiMemberSelect";
import { MemberAvatar, MemberSelect } from "./MemberSelect";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { EventEditDialog } from "./EventEditDialog";

interface CalendarTabProps {
  members: FamilyMember[];
  events: CalendarEvent[];
  onEventsChange: (events: CalendarEvent[]) => void;
}

const recurrenceLabels: Record<RecurrenceType, string> = {
  none: "Does not repeat",
  daily: "Daily",
  weekly: "Weekly",
  monthly: "Monthly",
  yearly: "Yearly",
};

export function CalendarTab({ members, events, onEventsChange }: CalendarTabProps) {
  const [date, setDate] = useState<Date | undefined>(new Date());
  const [newEventTitle, setNewEventTitle] = useState("");
  const [newEventAssignees, setNewEventAssignees] = useState<string[]>([]);
  const [newEventRecurrence, setNewEventRecurrence] = useState<RecurrenceType>("none");
  const [newEventIsAllDay, setNewEventIsAllDay] = useState(true);
  const [newEventTime, setNewEventTime] = useState("");
  const [newEventEndTime, setNewEventEndTime] = useState("");
  const [showAddEvent, setShowAddEvent] = useState(false);
  const [filterMember, setFilterMember] = useState<string | undefined>();
  const [editingEvent, setEditingEvent] = useState<CalendarEvent | null>(null);

  // Sort events: all-day first, then by start time
  const sortEvents = (eventsList: CalendarEvent[]) => {
    return [...eventsList].sort((a, b) => {
      // All-day events come first
      if (a.isAllDay && !b.isAllDay) return -1;
      if (!a.isAllDay && b.isAllDay) return 1;
      
      // Both all-day or both timed: sort by time
      if (!a.isAllDay && !b.isAllDay) {
        const timeA = a.time || "00:00";
        const timeB = b.time || "00:00";
        return timeA.localeCompare(timeB);
      }
      
      return 0;
    });
  };

  const addEvent = () => {
    if (newEventTitle.trim() && date) {
      const newEvent: CalendarEvent = {
        id: crypto.randomUUID(),
        title: newEventTitle.trim(),
        date: date,
        assignedTo: newEventAssignees,
        recurrence: newEventRecurrence,
        isAllDay: newEventIsAllDay,
        time: newEventIsAllDay ? undefined : newEventTime || undefined,
        endTime: newEventIsAllDay ? undefined : newEventEndTime || undefined,
      };
      onEventsChange([...events, newEvent]);
      setNewEventTitle("");
      setNewEventAssignees([]);
      setNewEventRecurrence("none");
      setNewEventIsAllDay(true);
      setNewEventTime("");
      setNewEventEndTime("");
      setShowAddEvent(false);
    }
  };

  const removeEvent = (id: string) => {
    onEventsChange(events.filter((event) => event.id !== id));
  };

  const updateEvent = (updatedEvent: CalendarEvent) => {
    onEventsChange(events.map((e) => (e.id === updatedEvent.id ? updatedEvent : e)));
  };

  // Check if an event occurs on a specific date (including recurrences)
  const eventOccursOnDate = (event: CalendarEvent, checkDate: Date): boolean => {
    const eventDate = startOfDay(new Date(event.date));
    const targetDate = startOfDay(checkDate);
    
    if (isBefore(targetDate, eventDate)) return false;
    if (isSameDay(eventDate, targetDate)) return true;
    
    if (event.recurrence === "none") return false;
    
    // Check recurrence (limit to 2 years ahead for performance)
    const maxDate = addYears(eventDate, 2);
    if (isAfter(targetDate, maxDate)) return false;
    
    let current = eventDate;
    const addFn = {
      daily: (d: Date) => addDays(d, 1),
      weekly: (d: Date) => addWeeks(d, 1),
      monthly: (d: Date) => addMonths(d, 1),
      yearly: (d: Date) => addYears(d, 1),
    }[event.recurrence];
    
    while (isBefore(current, targetDate) || isSameDay(current, targetDate)) {
      if (isSameDay(current, targetDate)) return true;
      current = addFn(current);
      if (isAfter(current, maxDate)) break;
    }
    
    return false;
  };

  const eventsForSelectedDate = sortEvents(
    events.filter((event) => {
      if (!date) return false;
      const occursOnDate = eventOccursOnDate(event, date);
      if (!occursOnDate) return false;
      
      // Apply member filter
      if (filterMember) {
        return event.assignedTo.includes(filterMember);
      }
      return true;
    })
  );

  const hasEventsOnDate = (checkDate: Date) => {
    return events.some((event) => {
      const occurs = eventOccursOnDate(event, checkDate);
      if (!occurs) return false;
      if (filterMember) {
        return event.assignedTo.includes(filterMember);
      }
      return true;
    });
  };

  const getMemberById = (id: string) => {
    return members.find((m) => m.id === id);
  };

  return (
    <div className="animate-fade-in">
      {/* Calendar as the main focus */}
      <Card className="card-hover mb-6">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <CardTitle className="flex items-center gap-2 text-xl font-semibold">
              <CalendarDays className="h-6 w-6 text-primary" />
              Family Calendar
            </CardTitle>
            {members.length > 0 && (
              <div className="flex items-center gap-2">
                <Filter className="h-4 w-4 text-muted-foreground" />
                <MemberSelect
                  members={members}
                  value={filterMember}
                  onValueChange={setFilterMember}
                  placeholder="All members"
                />
              </div>
            )}
          </div>
        </CardHeader>
        <CardContent className="flex justify-center">
          <Calendar
            mode="single"
            selected={date}
            onSelect={setDate}
            className="rounded-lg border-0 pointer-events-auto scale-110 origin-top"
            modifiers={{
              hasEvent: (day) => hasEventsOnDate(day),
            }}
            modifiersStyles={{
              hasEvent: {
                backgroundColor: "hsl(var(--primary) / 0.15)",
                fontWeight: "600",
              },
            }}
          />
        </CardContent>
      </Card>

      {/* Events for selected date */}
      <Card className="card-hover">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg font-semibold">
              {date ? format(date, "EEEE, MMMM d, yyyy") : "Select a date"}
            </CardTitle>
            {!showAddEvent && (
              <Button
                size="sm"
                onClick={() => setShowAddEvent(true)}
                className="gap-1"
              >
                <Plus className="h-4 w-4" />
                Add Event
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {showAddEvent && (
            <div className="space-y-3 animate-fade-in p-4 bg-muted rounded-lg">
              <Input
                placeholder="Event title..."
                value={newEventTitle}
                onChange={(e) => setNewEventTitle(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && addEvent()}
                autoFocus
              />
              <div className="flex flex-wrap gap-2 items-center">
                <MultiMemberSelect
                  members={members}
                  value={newEventAssignees}
                  onValueChange={setNewEventAssignees}
                  placeholder="Assign members..."
                />
                <Select
                  value={newEventRecurrence}
                  onValueChange={(v) => setNewEventRecurrence(v as RecurrenceType)}
                >
                  <SelectTrigger className="w-[160px]">
                    <Repeat className="h-4 w-4 mr-2 text-muted-foreground" />
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {(Object.keys(recurrenceLabels) as RecurrenceType[]).map((key) => (
                      <SelectItem key={key} value={key}>
                        {recurrenceLabels[key]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex flex-wrap gap-4 items-center">
                <div className="flex items-center space-x-2">
                  <Switch
                    id="all-day"
                    checked={newEventIsAllDay}
                    onCheckedChange={setNewEventIsAllDay}
                  />
                  <Label htmlFor="all-day">All day</Label>
                </div>
                {!newEventIsAllDay && (
                  <div className="flex items-center gap-2">
                    <Clock className="h-4 w-4 text-muted-foreground" />
                    <Input
                      type="time"
                      value={newEventTime}
                      onChange={(e) => setNewEventTime(e.target.value)}
                      className="w-[120px]"
                      placeholder="Start"
                    />
                    <span className="text-muted-foreground">–</span>
                    <Input
                      type="time"
                      value={newEventEndTime}
                      onChange={(e) => setNewEventEndTime(e.target.value)}
                      className="w-[120px]"
                      placeholder="End"
                    />
                  </div>
                )}
              </div>
              <div className="flex gap-2 justify-end">
                <Button onClick={addEvent} size="sm">
                  <Plus className="h-4 w-4 mr-1" />
                  Add
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setShowAddEvent(false);
                    setNewEventAssignees([]);
                    setNewEventRecurrence("none");
                    setNewEventIsAllDay(true);
                    setNewEventTime("");
                    setNewEventEndTime("");
                  }}
                >
                  Cancel
                </Button>
              </div>
            </div>
          )}

          {eventsForSelectedDate.length === 0 ? (
            <p className="text-center text-muted-foreground py-8">
              No events scheduled for this day
              {filterMember && " for this member"}
            </p>
          ) : (
            <ul className="space-y-2">
              {eventsForSelectedDate.map((event, index) => {
                const assignees = event.assignedTo
                  .map((id) => getMemberById(id))
                  .filter(Boolean) as FamilyMember[];
                const isRecurring = event.recurrence !== "none";
                return (
                  <li
                    key={`${event.id}-${date?.toISOString()}`}
                    className="flex items-center gap-3 p-3 bg-muted rounded-lg animate-slide-in"
                    style={{ animationDelay: `${index * 50}ms` }}
                  >
                    {assignees.length > 0 && (
                      <div className="flex -space-x-1">
                        {assignees.slice(0, 4).map((member) => (
                          <MemberAvatar key={member.id} member={member} size="sm" />
                        ))}
                        {assignees.length > 4 && (
                          <div className="h-5 w-5 rounded-full bg-muted-foreground/20 flex items-center justify-center text-[10px] font-bold">
                            +{assignees.length - 4}
                          </div>
                        )}
                      </div>
                    )}
                    <span className="flex-1 font-medium">
                      {event.title}
                      {!event.isAllDay && event.time && (
                        <span className="ml-2 text-sm text-muted-foreground">
                          <Clock className="h-3 w-3 inline mr-1" />
                          {event.time}
                          {event.endTime && ` – ${event.endTime}`}
                        </span>
                      )}
                    </span>
                    {isRecurring && (
                      <Badge variant="secondary" className="text-xs gap-1">
                        <Repeat className="h-3 w-3" />
                        {recurrenceLabels[event.recurrence]}
                      </Badge>
                    )}
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-muted-foreground hover:text-primary"
                      onClick={() => setEditingEvent(event)}
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-muted-foreground hover:text-destructive"
                      onClick={() => removeEvent(event.id)}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </li>
                );
              })}
            </ul>
          )}
        </CardContent>
      </Card>

      <EventEditDialog
        event={editingEvent}
        members={members}
        open={!!editingEvent}
        onOpenChange={(open) => !open && setEditingEvent(null)}
        onSave={updateEvent}
      />
    </div>
  );
}
