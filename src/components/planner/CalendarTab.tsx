import { useState } from "react";
import { Calendar } from "@/components/ui/calendar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Plus, X, CalendarDays } from "lucide-react";
import { CalendarEvent, FamilyMember } from "@/types/planner";
import { format, isSameDay } from "date-fns";
import { MultiMemberSelect } from "./MultiMemberSelect";
import { MemberAvatar } from "./MemberSelect";

interface CalendarTabProps {
  members: FamilyMember[];
}

export function CalendarTab({ members }: CalendarTabProps) {
  const [date, setDate] = useState<Date | undefined>(new Date());
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [newEventTitle, setNewEventTitle] = useState("");
  const [newEventAssignees, setNewEventAssignees] = useState<string[]>([]);
  const [showAddEvent, setShowAddEvent] = useState(false);

  const addEvent = () => {
    if (newEventTitle.trim() && date) {
      const newEvent: CalendarEvent = {
        id: crypto.randomUUID(),
        title: newEventTitle.trim(),
        date: date,
        assignedTo: newEventAssignees,
      };
      setEvents([...events, newEvent]);
      setNewEventTitle("");
      setNewEventAssignees([]);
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

  const getMemberById = (id: string) => {
    return members.find((m) => m.id === id);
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
                    setNewEventAssignees([]);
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
                const assignees = event.assignedTo
                  .map((id) => getMemberById(id))
                  .filter(Boolean) as FamilyMember[];
                return (
                  <li
                    key={event.id}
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
