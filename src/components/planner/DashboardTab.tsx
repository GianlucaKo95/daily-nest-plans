import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CalendarDays, ListTodo, ShoppingCart, CheckCircle2, UtensilsCrossed } from "lucide-react";
import { CalendarEvent, Task, ShoppingItem, FamilyMember, MealPlan } from "@/types/planner";
import { MemberAvatar } from "./MemberSelect";
import { format, isAfter, startOfDay, addDays, addWeeks, addMonths, addYears, isBefore, isSameDay } from "date-fns";
import { Badge } from "@/components/ui/badge";
import { HourlyDayView } from "./HourlyDayView";
import { EventEditDialog } from "./EventEditDialog";
import { MealType } from "@/types/planner";

const mealTypeStyles: Record<MealType, { bg: string; text: string }> = {
  breakfast: { bg: "bg-pastel-peach", text: "text-orange-700 dark:text-orange-300" },
  lunch: { bg: "bg-pastel-mint", text: "text-emerald-700 dark:text-emerald-300" },
  dinner: { bg: "bg-pastel-lavender", text: "text-purple-700 dark:text-purple-300" },
  snack: { bg: "bg-pastel-sky", text: "text-sky-700 dark:text-sky-300" },
};

interface DashboardTabProps {
  members: FamilyMember[];
  events: CalendarEvent[];
  tasks: Task[];
  shoppingItems: ShoppingItem[];
  meals: MealPlan[];
  onEventsChange: (events: CalendarEvent[]) => void;
}

export function DashboardTab({ members, events, tasks, shoppingItems, meals, onEventsChange }: DashboardTabProps) {
  const today = startOfDay(new Date());
  const [editingEvent, setEditingEvent] = useState<CalendarEvent | null>(null);

  // Get events for today
  const getTodayEvents = () => {
    return events.filter((event) => eventOccursOnDate(event, today))
      .sort((a, b) => {
        if (a.isAllDay && !b.isAllDay) return -1;
        if (!a.isAllDay && b.isAllDay) return 1;
        if (!a.isAllDay && !b.isAllDay) {
          return (a.time || "00:00").localeCompare(b.time || "00:00");
        }
        return 0;
      });
  };

  const eventOccursOnDate = (event: CalendarEvent, checkDate: Date): boolean => {
    const eventDate = startOfDay(new Date(event.date));
    const targetDate = startOfDay(checkDate);
    
    if (isBefore(targetDate, eventDate)) return false;
    if (isSameDay(eventDate, targetDate)) return true;
    
    if (event.recurrence === "none") return false;
    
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

  const todayEvents = getTodayEvents();
  const pendingTasks = tasks.filter((t) => !t.completed);
  const uncheckedItems = shoppingItems.filter((i) => !i.checked);
  const todayMeals = meals.filter((m) => isSameDay(new Date(m.date), today));

  const getMemberById = (id: string) => members.find((m) => m.id === id);

  const mealTypeInfo: Record<string, { label: string; emoji: string }> = {
    breakfast: { label: "Breakfast", emoji: "🍳" },
    lunch: { label: "Lunch", emoji: "🥗" },
    dinner: { label: "Dinner", emoji: "🍽️" },
    snack: { label: "Snack", emoji: "🍎" },
  };

  const removeEvent = (id: string) => {
    onEventsChange(events.filter((event) => event.id !== id));
  };

  const updateEvent = (updatedEvent: CalendarEvent) => {
    onEventsChange(events.map((e) => (e.id === updatedEvent.id ? updatedEvent : e)));
  };

  const handleQuickCreate = (memberId: string, time: string) => {
    const title = prompt("Event title:");
    if (title?.trim()) {
      const endTime = `${(parseInt(time.split(":")[0]) + 1).toString().padStart(2, "0")}:${time.split(":")[1]}`;
      const newEvent: CalendarEvent = {
        id: crypto.randomUUID(),
        title: title.trim(),
        date: today,
        assignedTo: [memberId],
        recurrence: "none",
        isAllDay: false,
        time: time,
        endTime: endTime,
      };
      onEventsChange([...events, newEvent]);
    }
  };

  // Get stats per member
  const memberStats = members.map((member) => ({
    member,
    eventCount: events.filter((e) => e.assignedTo.includes(member.id)).length,
    taskCount: pendingTasks.filter((t) => t.assignedTo === member.id).length,
    shoppingCount: uncheckedItems.filter((i) => i.assignedTo === member.id).length,
  }));

  return (
    <div className="animate-fade-in space-y-6">
      {/* Today's Hourly View - Main Component */}
      <Card className="card-hover">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-xl font-semibold">
            <CalendarDays className="h-6 w-6 text-primary" />
            Today – {format(today, "EEEE, MMMM d, yyyy")}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <HourlyDayView
            members={members}
            events={todayEvents}
            selectedDate={today}
            onEditEvent={setEditingEvent}
            onDeleteEvent={removeEvent}
            onUpdateEvent={updateEvent}
            onCreateEvent={handleQuickCreate}
          />
        </CardContent>
      </Card>

      {/* Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="card-hover">
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="h-12 w-12 rounded-xl bg-pastel-lavender flex items-center justify-center">
                <CalendarDays className="h-6 w-6 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold">{todayEvents.length}</p>
                <p className="text-sm text-muted-foreground">Today's Events</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="card-hover">
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="h-12 w-12 rounded-xl bg-pastel-peach flex items-center justify-center">
                <ListTodo className="h-6 w-6 text-orange-600 dark:text-orange-400" />
              </div>
              <div>
                <p className="text-2xl font-bold">{pendingTasks.length}</p>
                <p className="text-sm text-muted-foreground">Pending Tasks</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="card-hover">
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="h-12 w-12 rounded-xl bg-pastel-mint flex items-center justify-center">
                <ShoppingCart className="h-6 w-6 text-emerald-600 dark:text-emerald-400" />
              </div>
              <div>
                <p className="text-2xl font-bold">{uncheckedItems.length}</p>
                <p className="text-sm text-muted-foreground">Shopping Items</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Today's Meals */}
        <Card className="card-hover">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-lg">
              <UtensilsCrossed className="h-5 w-5 text-primary" />
              Today's Meals
            </CardTitle>
          </CardHeader>
          <CardContent>
            {todayMeals.length === 0 ? (
              <p className="text-center text-muted-foreground py-4">No meals planned for today</p>
            ) : (
              <ul className="space-y-3">
                {todayMeals.map((meal, index) => {
                  const member = meal.assignedTo ? getMemberById(meal.assignedTo) : null;
                  const info = mealTypeInfo[meal.mealType];
                  const mealStyle = mealTypeStyles[meal.mealType];
                  return (
                    <li
                      key={meal.id}
                      className={`flex items-center gap-3 p-3 rounded-lg animate-slide-in ${mealStyle.bg}`}
                      style={{ animationDelay: `${index * 50}ms` }}
                    >
                      <span className="text-xl">{info.emoji}</span>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium truncate">{meal.title}</p>
                        <p className={`text-xs font-medium ${mealStyle.text}`}>{info.label}</p>
                      </div>
                      {member && <MemberAvatar member={member} size="sm" />}
                    </li>
                  );
                })}
              </ul>
            )}
          </CardContent>
        </Card>

        {/* Pending Tasks */}
        <Card className="card-hover">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-lg">
              <CheckCircle2 className="h-5 w-5 text-orange-600 dark:text-orange-400" />
              Pending Tasks
            </CardTitle>
          </CardHeader>
          <CardContent>
            {pendingTasks.length === 0 ? (
              <p className="text-center text-muted-foreground py-4">All tasks completed!</p>
            ) : (
              <ul className="space-y-3">
                {pendingTasks.slice(0, 5).map((task, index) => {
                  const member = task.assignedTo ? getMemberById(task.assignedTo) : null;
                  return (
                    <li
                      key={task.id}
                      className="flex items-center gap-3 p-3 bg-muted rounded-lg animate-slide-in"
                      style={{ animationDelay: `${index * 50}ms` }}
                    >
                      {member && <MemberAvatar member={member} size="sm" />}
                      <span className="flex-1 font-medium truncate">{task.title}</span>
                    </li>
                  );
                })}
                {pendingTasks.length > 5 && (
                  <p className="text-sm text-muted-foreground text-center">
                    +{pendingTasks.length - 5} more tasks
                  </p>
                )}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Member Stats */}
      {members.length > 0 && (
        <Card className="card-hover">
          <CardHeader className="pb-3">
            <CardTitle className="text-lg">Family Member Overview</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {memberStats.map((stat, index) => (
                <div
                  key={stat.member.id}
                  className="flex items-center gap-4 p-4 bg-muted rounded-lg animate-slide-in"
                  style={{ animationDelay: `${index * 50}ms` }}
                >
                  <MemberAvatar member={stat.member} size="lg" />
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold truncate">{stat.member.name}</p>
                    <div className="flex gap-2 mt-1 flex-wrap">
                      <Badge variant="secondary" className="text-xs">
                        {stat.eventCount} events
                      </Badge>
                      <Badge variant="secondary" className="text-xs">
                        {stat.taskCount} tasks
                      </Badge>
                      <Badge variant="secondary" className="text-xs">
                        {stat.shoppingCount} items
                      </Badge>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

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
