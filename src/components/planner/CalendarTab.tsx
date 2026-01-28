import { useState } from "react";
import { Calendar } from "@/components/ui/calendar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Plus, X, CalendarDays } from "lucide-react";
import { CalendarEvent } from "@/types/planner";
import { format, isSameDay } from "date-fns";

export function CalendarTab() {
  const [date, setDate] = useState<Date | undefined>(new Date());
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [newEventTitle, setNewEventTitle] = useState("");
  const [showAddEvent, setShowAddEvent] = useState(false);

  const addEvent = () => {
    if (newEventTitle.trim() && date) {
      const newEvent: CalendarEvent = {
        id: crypto.randomUUID(),
        title: newEventTitle.trim(),
        date: date,
      };
      setEvents([...events, newEvent]);
      setNewEventTitle("");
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
            <div className="flex gap-2 animate-fade-in">
              <Input
                placeholder="Event title..."
                value={newEventTitle}
                onChange={(e) => setNewEventTitle(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && addEvent()}
                autoFocus
              />
              <Button onClick={addEvent} size="icon">
                <Plus className="h-4 w-4" />
              </Button>
              <Button
                variant="outline"
                size="icon"
                onClick={() => setShowAddEvent(false)}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          )}

          {eventsForSelectedDate.length === 0 ? (
            <p className="text-center text-muted-foreground py-8">
              No events scheduled for this day
            </p>
          ) : (
            <ul className="space-y-2">
              {eventsForSelectedDate.map((event, index) => (
                <li
                  key={event.id}
                  className="flex items-center justify-between p-3 bg-muted rounded-lg animate-slide-in"
                  style={{ animationDelay: `${index * 50}ms` }}
                >
                  <span className="font-medium">{event.title}</span>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-muted-foreground hover:text-destructive"
                    onClick={() => removeEvent(event.id)}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
