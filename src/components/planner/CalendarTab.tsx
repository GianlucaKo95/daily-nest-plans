import { useState } from "react";
import { Calendar } from "@/components/ui/calendar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Plus, CalendarDays, Repeat, Clock } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { CalendarEvent, FamilyMember, RecurrenceType } from "@/types/planner";
import { format, isSameDay, addDays, addWeeks, addMonths, addYears, isBefore, isAfter, startOfDay } from "date-fns";
import { MultiMemberSelect } from "./MultiMemberSelect";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { EventEditDialog } from "./EventEditDialog";
import { HourlyDayView } from "./HourlyDayView";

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

  const addEvent = (title?: string, assignees?: string[], time?: string) => {
    const eventTitle = title || newEventTitle.trim();
    const eventAssignees = assignees || newEventAssignees;
    const eventTime = time || (newEventIsAllDay ? undefined : newEventTime || undefined);
    
    if (eventTitle && date) {
      const endTime = eventTime ? 
        `${(parseInt(eventTime.split(":")[0]) + 1).toString().padStart(2, "0")}:${eventTime.split(":")[1]}` : 
        undefined;
      
      const newEvent: CalendarEvent = {
        id: crypto.randomUUID(),
        title: eventTitle,
        date: date,
        assignedTo: eventAssignees,
        recurrence: title ? "none" : newEventRecurrence,
        isAllDay: title ? false : newEventIsAllDay,
        time: eventTime,
        endTime: title ? endTime : (newEventIsAllDay ? undefined : newEventEndTime || undefined),
      };
      onEventsChange([...events, newEvent]);
      
      if (!title) {
        setNewEventTitle("");
        setNewEventAssignees([]);
        setNewEventRecurrence("none");
        setNewEventIsAllDay(true);
        setNewEventTime("");
        setNewEventEndTime("");
        setShowAddEvent(false);
      }
      
      return newEvent;
    }
    return null;
  };

  const handleQuickCreate = (memberId: string, time: string) => {
    const title = prompt("Event title:");
    if (title?.trim()) {
      addEvent(title.trim(), [memberId], time);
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
      return eventOccursOnDate(event, date);
    })
  );

  const hasEventsOnDate = (checkDate: Date) => {
    return events.some((event) => eventOccursOnDate(event, checkDate));
  };

  return (
    <div className="animate-fade-in">
      {/* Calendar as the main focus */}
      <Card className="card-hover mb-6">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-xl font-semibold">
            <CalendarDays className="h-6 w-6 text-primary" />
            Family Calendar
          </CardTitle>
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
                <Button onClick={() => addEvent()} size="sm">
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

          <HourlyDayView
            members={members}
            events={eventsForSelectedDate}
            selectedDate={date || new Date()}
            onEditEvent={setEditingEvent}
            onDeleteEvent={removeEvent}
            onUpdateEvent={updateEvent}
            onCreateEvent={handleQuickCreate}
          />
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
