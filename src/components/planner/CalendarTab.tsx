import { useState } from "react";
import { Calendar } from "@/components/ui/calendar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Plus, X, CalendarDays } from "lucide-react";
import { CalendarEvent, FamilyMember } from "@/types/planner";
import { format, isSameDay } from "date-fns";
import { MemberSelect, MemberAvatar } from "./MemberSelect";

interface CalendarTabProps {
  members: FamilyMember[];
}

export function CalendarTab({ members }: CalendarTabProps) {
  const [date, setDate] = useState<Date | undefined>(new Date());
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [newEventTitle, setNewEventTitle] = useState("");
  const [newEventAssignee, setNewEventAssignee] = useState<string | undefined>();
  const [showAddEvent, setShowAddEvent] = useState(false);

  const addEvent = () => {
    if (newEventTitle.trim() && date) {
      const newEvent: CalendarEvent = {
        id: crypto.randomUUID(),
        title: newEventTitle.trim(),
        date: date,
        assignedTo: newEventAssignee,
      };
      setEvents([...events, newEvent]);
      setNewEventTitle("");
      setNewEventAssignee(undefined);
      setShowAddEvent(false);
    }
  };

  const removeEvent = (id: string) => {
    setEvents(events.filter((event) => event.id !== id));
  };

  const eventsForSelectedDate = events.filter(
    (event) => date && isSameDay(new Date(event.date), date)
  );

  const hasEventsOnDate = (checkDate: Date) => {
    return events.some((event) => isSameDay(new Date(event.date), checkDate));
  };

  const getMemberById = (id: string | undefined) => {
    return members.find((m) => m.id === id);
  };

  return (
    <div className="grid gap-6 lg:grid-cols-2 animate-fade-in">
      <Card className="card-hover">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-lg font-semibold">
            <CalendarDays className="h-5 w-5 text-primary" />
            Family Calendar
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Calendar
            mode="single"
            selected={date}
            onSelect={setDate}
            className="rounded-lg border-0 pointer-events-auto"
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

      <Card className="card-hover">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg font-semibold">
              {date ? format(date, "MMMM d, yyyy") : "Select a date"}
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
            <div className="space-y-2 animate-fade-in p-3 bg-muted rounded-lg">
              <Input
                placeholder="Event title..."
                value={newEventTitle}
                onChange={(e) => setNewEventTitle(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && addEvent()}
                autoFocus
              />
              <div className="flex gap-2 items-center">
                <MemberSelect
                  members={members}
                  value={newEventAssignee}
                  onValueChange={setNewEventAssignee}
                />
                <div className="flex-1" />
                <Button onClick={addEvent} size="sm">
                  <Plus className="h-4 w-4 mr-1" />
                  Add
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setShowAddEvent(false);
                    setNewEventAssignee(undefined);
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
            </p>
          ) : (
            <ul className="space-y-2">
              {eventsForSelectedDate.map((event, index) => {
                const assignee = getMemberById(event.assignedTo);
                return (
                  <li
                    key={event.id}
                    className="flex items-center gap-3 p-3 bg-muted rounded-lg animate-slide-in"
                    style={{ animationDelay: `${index * 50}ms` }}
                  >
                    {assignee && <MemberAvatar member={assignee} size="sm" />}
                    <span className="flex-1 font-medium">{event.title}</span>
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
    </div>
  );
}
