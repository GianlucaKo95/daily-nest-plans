import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CalendarDays, ListTodo, ShoppingCart, Clock, CheckCircle2 } from "lucide-react";
import { CalendarEvent, Task, ShoppingItem, FamilyMember } from "@/types/planner";
import { MemberAvatar } from "./MemberSelect";
import { format, isAfter, startOfDay, addDays, addWeeks, addMonths, addYears, isBefore, isSameDay } from "date-fns";
import { Badge } from "@/components/ui/badge";

interface DashboardTabProps {
  members: FamilyMember[];
  events: CalendarEvent[];
  tasks: Task[];
  shoppingItems: ShoppingItem[];
}

export function DashboardTab({ members, events, tasks, shoppingItems }: DashboardTabProps) {
  const today = startOfDay(new Date());
  const nextWeek = addDays(today, 7);

  // Get upcoming events for the next 7 days
  const getUpcomingEvents = () => {
    const upcomingEvents: { event: CalendarEvent; date: Date }[] = [];
    
    events.forEach((event) => {
      const eventDate = startOfDay(new Date(event.date));
      
      // Check each day in the next week
      for (let i = 0; i < 7; i++) {
        const checkDate = addDays(today, i);
        if (eventOccursOnDate(event, checkDate)) {
          upcomingEvents.push({ event, date: checkDate });
        }
      }
    });

    return upcomingEvents.sort((a, b) => a.date.getTime() - b.date.getTime()).slice(0, 5);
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

  const upcomingEvents = getUpcomingEvents();
  const pendingTasks = tasks.filter((t) => !t.completed);
  const uncheckedItems = shoppingItems.filter((i) => !i.checked);

  const getMemberById = (id: string) => members.find((m) => m.id === id);

  // Get stats per member
  const memberStats = members.map((member) => ({
    member,
    eventCount: events.filter((e) => e.assignedTo.includes(member.id)).length,
    taskCount: pendingTasks.filter((t) => t.assignedTo === member.id).length,
    shoppingCount: uncheckedItems.filter((i) => i.assignedTo === member.id).length,
  }));

  return (
    <div className="animate-fade-in space-y-6">
      {/* Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="card-hover">
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="h-12 w-12 rounded-xl bg-primary/10 flex items-center justify-center">
                <CalendarDays className="h-6 w-6 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold">{upcomingEvents.length}</p>
                <p className="text-sm text-muted-foreground">Upcoming Events</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="card-hover">
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="h-12 w-12 rounded-xl bg-orange-500/10 flex items-center justify-center">
                <ListTodo className="h-6 w-6 text-orange-500" />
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
              <div className="h-12 w-12 rounded-xl bg-green-500/10 flex items-center justify-center">
                <ShoppingCart className="h-6 w-6 text-green-500" />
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
        {/* Upcoming Events */}
        <Card className="card-hover">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-lg">
              <Clock className="h-5 w-5 text-primary" />
              Upcoming Events (Next 7 Days)
            </CardTitle>
          </CardHeader>
          <CardContent>
            {upcomingEvents.length === 0 ? (
              <p className="text-center text-muted-foreground py-4">No upcoming events</p>
            ) : (
              <ul className="space-y-3">
                {upcomingEvents.map(({ event, date }, index) => {
                  const assignees = event.assignedTo
                    .map((id) => getMemberById(id))
                    .filter(Boolean) as FamilyMember[];
                  return (
                    <li
                      key={`${event.id}-${date.toISOString()}`}
                      className="flex items-center gap-3 p-3 bg-muted rounded-lg animate-slide-in"
                      style={{ animationDelay: `${index * 50}ms` }}
                    >
                      {assignees.length > 0 && (
                        <div className="flex -space-x-1">
                          {assignees.slice(0, 2).map((member) => (
                            <MemberAvatar key={member.id} member={member} size="sm" />
                          ))}
                        </div>
                      )}
                      <div className="flex-1 min-w-0">
                        <p className="font-medium truncate">{event.title}</p>
                        <p className="text-xs text-muted-foreground">
                          {format(date, "EEE, MMM d")}
                        </p>
                      </div>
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
              <CheckCircle2 className="h-5 w-5 text-orange-500" />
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
    </div>
  );
}
