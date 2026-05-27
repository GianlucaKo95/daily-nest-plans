import { generateUUID } from "@/lib/uuid";
import { useState, useMemo, useEffect } from "react";
import { DeleteConfirmDialog } from "./DeleteConfirmDialog";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import { CalendarDays, Sun, Moon, ShoppingCart, UtensilsCrossed, Star, Trophy, ClipboardList, GraduationCap } from "lucide-react";
import { CalendarEvent, Routine, ShoppingItem, FamilyMember, MealPlan, StarHistory, ChildTask, FamilySettings, StickyNote, WeekDay } from "@/types/planner";
import { PinBoard } from "./PinBoard";
import { MemberAvatar } from "./MemberSelect";
import { cn } from "@/lib/utils";
import { format, startOfDay, addDays, addYears, isSameDay, startOfWeek, getDay } from "date-fns";
import { de } from "date-fns/locale";
import { isHolidayEvent } from "@/lib/eventColors";
import { HourlyDayView } from "./HourlyDayView";
import { EventEditDialog } from "./EventEditDialog";
import { MealType } from "@/types/planner";
import { getEventDisplayTitle, eventOccursOnDate } from "@/lib/eventUtils";
import { getShoppingEmoji } from "@/lib/shoppingEmoji";
import { WeatherWidget } from "./WeatherWidget";

const mealTypeStyles: Record<MealType, { bg: string; text: string }> = {
  breakfast: { bg: "bg-pastel-peach", text: "text-orange-700 dark:text-orange-300" },
  lunch: { bg: "bg-pastel-mint", text: "text-emerald-700 dark:text-emerald-300" },
  dinner: { bg: "bg-pastel-lavender", text: "text-purple-700 dark:text-purple-300" },
  snack: { bg: "bg-pastel-sky", text: "text-sky-700 dark:text-sky-300" },
};

interface DashboardTabProps {
  onTabChange: (tab: string) => void;
  members: FamilyMember[];
  events: CalendarEvent[];
  routines: Routine[];
  shoppingItems: ShoppingItem[];
  meals: MealPlan[];
  onEventsChange: (events: CalendarEvent[]) => void;
  onRoutinesChange: (routines: Routine[]) => void;
  starHistory: StarHistory[];
  childTasks: ChildTask[];
  onChildTasksChange: (tasks: ChildTask[]) => void;
  familySettings: FamilySettings;
  stickyNotes: StickyNote[];
  onStickyNotesChange: (notes: StickyNote[]) => void;
}

export function DashboardTab({ members, events, routines, shoppingItems, meals, onEventsChange, onRoutinesChange, starHistory, childTasks, onChildTasksChange, familySettings, stickyNotes, onStickyNotesChange, onTabChange }: DashboardTabProps) {
  // Reactive today — updates at midnight without page reload
  const [todayTimestamp, setTodayTimestamp] = useState(() => startOfDay(new Date()).getTime());
  useEffect(() => {
    const msUntilMidnight = startOfDay(addDays(new Date(), 1)).getTime() - Date.now();
    const timer = setTimeout(() => setTodayTimestamp(startOfDay(new Date()).getTime()), msUntilMidnight);
    return () => clearTimeout(timer);
  }, [todayTimestamp]);
  const today = new Date(todayTimestamp);
  const [editingEvent, setEditingEvent] = useState<CalendarEvent | null>(null);



  const todayEvents = useMemo(() =>
    events.filter((event) => eventOccursOnDate(event, today))
      .sort((a, b) => {
        if (a.isAllDay && !b.isAllDay) return -1;
        if (!a.isAllDay && b.isAllDay) return 1;
        if (!a.isAllDay && !b.isAllDay) {
          return (a.time || "00:00").localeCompare(b.time || "00:00");
        }
        return 0;
      }),
  [events, todayTimestamp]);

  const currentHour = new Date().getHours();
  const isMorningTime = currentHour >= 7 && currentHour < 11;
  const isEveningTime = currentHour >= 17 && currentHour < 21;

  const morningRoutines = routines.filter((r) => r.routineTime === "morning");
  const eveningRoutines = routines.filter((r) => r.routineTime === "evening");

  const activeRoutines = isMorningTime ? morningRoutines : isEveningTime ? eveningRoutines : null;
  const activeLabel = isMorningTime ? "Morgenroutine" : "Abendroutine";
  const ActiveIcon = isMorningTime ? Sun : Moon;

  const childMembers = members.filter((m) => m.isChild);

  const DAY_MAP: Record<number, WeekDay> = {
    1: "monday", 2: "tuesday", 3: "wednesday", 4: "thursday", 5: "friday",
  };
  const todayDayIndex = new Date().getDay(); // 0=Sun, 6=Sat
  const todayWeekDay: WeekDay | null = DAY_MAP[todayDayIndex] ?? null;

  const getTodayLessons = (member: FamilyMember) => {
    if (!member.isSchoolChild || !member.timetable || !todayWeekDay) return [];
    return [...(member.timetable[todayWeekDay] ?? [])]
      .sort((a, b) => a.startTime.localeCompare(b.startTime));
  };

  const getAge = (member: { birthYear?: number }): number | null => {
    if (!member.birthYear) return null;
    return new Date().getFullYear() - member.birthYear;
  };

  // Group active routines by child
  const routinesByChild = activeRoutines
    ? childMembers
        .map((child) => ({
          child,
          routines: activeRoutines.filter((r) => r.assignedTo === child.id),
        }))
        .filter((group) => group.routines.length > 0)
    : [];

  const unassignedRoutines = activeRoutines?.filter((r) => !r.assignedTo) || [];

  const toggleRoutine = (id: string) => {
    onRoutinesChange(
      routines.map((r) => r.id === id ? { ...r, completed: !r.completed } : r)
    );
  };
  // Filter shopping items for dashboard: only manual items or items for tomorrow's meals
  const tomorrow = addDays(today, 1);
  const tomorrowStr = format(tomorrow, "yyyy-MM-dd"); // reactive via todayTimestamp

  // Build a meal date lookup by meal ID for dynamic date resolution
  const mealDateById = useMemo(() => {
    const map = new Map<string, string>();
    meals.forEach((m) => map.set(m.id, format(new Date(m.date), "yyyy-MM-dd")));
    return map;
  }, [meals]);

  // Build a set of meal dates that exist tomorrow (for legacy items without sourceMealId)
  const tomorrowMealIds = useMemo(() =>
    new Set(meals.filter((m) => format(new Date(m.date), "yyyy-MM-dd") === tomorrowStr).map((m) => m.id)),
  [meals, tomorrowStr]);

  const dashboardShoppingItems = useMemo(() => shoppingItems.filter((item) => {
    if (item.checked) return false;
    if (!item.source || item.source === "manual") return true;
    if (item.source === "meal") {
      if (item.sourceMealId) {
        // Has meal ID → look up current meal date dynamically
        const actualMealDate = mealDateById.get(item.sourceMealId);
        if (!actualMealDate) return false; // meal was deleted
        return actualMealDate === tomorrowStr;
      }
      // Legacy item (no sourceMealId) → check if any meal still exists tomorrow
      // with the same stored date (best-effort, not perfect for moved meals)
      return item.sourceMealDate === tomorrowStr;
    }
    return false;
  }), [shoppingItems, mealDateById, tomorrowStr, tomorrowMealIds]);

  const uncheckedItems = dashboardShoppingItems; // already memoized above
  const todayMeals = useMemo(() => meals.filter((m) => isSameDay(new Date(m.date), today)), [meals, todayTimestamp]);

  // Sunday evening weekly star overview
  const isSundayEvening = getDay(new Date()) === 0 && new Date().getHours() >= 17;
  const weekStartDate = startOfWeek(today, { weekStartsOn: 1 });
  const weekDays = useMemo(
    () => Array.from({ length: 7 }, (_, i) => format(addDays(weekStartDate, i), "yyyy-MM-dd")),
    [weekStartDate]
  );
  const weeklyStarData = useMemo(() => childMembers.map((child) => {
    const childHistory = starHistory.filter(
      (h) => h.childId === child.id && weekDays.includes(h.date)
    );
    const totalStars = childHistory.reduce(
      (sum, h) => sum + h.morningCompleted + h.eveningCompleted, 0
    );
    const totalPossible = childHistory.reduce(
      (sum, h) => sum + h.morningTotal + h.eveningTotal, 0
    );
    return { child, totalStars, totalPossible, history: childHistory };
  }).filter(d => d.totalPossible > 0), [childMembers, starHistory, weekDays]);

  const getMemberById = (id: string) => members.find((m) => m.id === id);

  const mealTypeInfo: Record<string, { label: string; emoji: string }> = {
    breakfast: { label: "Frühstück", emoji: "🍳" },
    lunch: { label: "Mittagessen", emoji: "🥗" },
    dinner: { label: "Abendessen", emoji: "🍽️" },
    snack: { label: "Snack", emoji: "🍎" },
  };

  const [deletingEventId, setDeletingEventId] = useState<string | null>(null);

  const removeEvent = (id: string) => {
    const event = events.find((e) => e.id === id);
    if (event && isHolidayEvent(event)) return; // Feiertage können nicht gelöscht werden
    setDeletingEventId(id);
  };

  const confirmDeleteEvent = () => {
    if (deletingEventId) {
      onEventsChange(events.filter((event) => event.id !== deletingEventId));
      setDeletingEventId(null);
    }
  };

  const updateEvent = (updatedEvent: CalendarEvent) => {
    if (isHolidayEvent(updatedEvent)) return; // Feiertage sind schreibgeschützt
    onEventsChange(events.map((e) => (e.id === updatedEvent.id ? updatedEvent : e)));
  };

  const [quickCreateData, setQuickCreateData] = useState<{ memberId: string; time: string } | null>(null);
  const [quickCreateTitle, setQuickCreateTitle] = useState("");

  const handleQuickCreate = (memberId: string, time: string) => {
    setQuickCreateData({ memberId, time });
    setQuickCreateTitle("");
  };

  const confirmQuickCreate = () => {
    if (!quickCreateData || !quickCreateTitle.trim()) return;
    const { memberId, time } = quickCreateData;
    const endTime = `${(parseInt(time.split(":")[0]) + 1).toString().padStart(2, "0")}:${time.split(":")[1]}`;
    const newEvent: CalendarEvent = {
      id: generateUUID(),
      title: quickCreateTitle.trim(),
      date: today,
      assignedTo: [memberId],
      recurrence: "none",
      isAllDay: false,
      time,
      endTime,
    };
    onEventsChange([...events, newEvent]);
    setQuickCreateData(null);
    setQuickCreateTitle("");
  };

  return (
    <div className="animate-fade-in space-y-6">

      {/* Today's Hourly View - Main Component */}
      <Card className="card-hover">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-2 text-xl font-semibold">
              <CalendarDays className="h-6 w-6 text-primary" />
              Heute – {format(today, "EEEE, d. MMMM yyyy", { locale: de })}
            </span>
            <WeatherWidget />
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

      {/* Pinnwand */}
      <PinBoard notes={stickyNotes} onNotesChange={onStickyNotesChange} />

      {/* Active Routines Checklist - only shown when family has children */}
      {childMembers.length > 0 && activeRoutines && activeRoutines.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center gap-2 text-lg font-semibold">
            <ActiveIcon className="h-5 w-5 text-primary" />
            {activeLabel}
          </div>

          <div className="grid gap-4" style={{ gridTemplateColumns: `repeat(${routinesByChild.length}, 1fr)` }}>

          {routinesByChild.map(({ child, routines: childRoutines }) => {
            const completedCount = childRoutines.filter((r) => r.completed).length;
            const allDone = completedCount === childRoutines.length && childRoutines.length > 0;
            return (
            <Card key={child.id} className={cn("card-hover", allDone && "ring-2 ring-yellow-400/50")}>
              <CardHeader className="pb-2 pt-4 px-4 cursor-pointer hover:opacity-80 transition-opacity" onClick={() => onTabChange("routines")}>
                <CardTitle className="flex items-center gap-2 text-base font-semibold">
                  <MemberAvatar member={child} size="sm" />
                  <span>
                    {child.name}
                    {getAge(child) !== null && (
                      <span className="text-xs font-normal text-muted-foreground ml-1">({getAge(child)} J.)</span>
                    )}
                  </span>
                  <span className="text-sm font-normal text-muted-foreground ml-auto">
                    {completedCount}/{childRoutines.length} ⭐
                  </span>
                </CardTitle>
              </CardHeader>
              <CardContent className="px-4 pb-4">
                {allDone ? (
                  <div className="text-center py-4 animate-fade-in">
                    <Trophy className="h-10 w-10 text-yellow-400 mx-auto mb-2 animate-check-bounce" />
                    <p className="text-lg font-bold">🎉 Super gemacht!</p>
                    <p className="text-sm text-muted-foreground">
                      {child.name} hat heute {completedCount} ⭐ verdient!
                    </p>
                  </div>
                ) : (
                <ul className="space-y-2">
                  {childRoutines.map((routine, index) => (
                    <li
                      key={routine.id}
                      className={cn(
                        "flex items-center gap-3 p-3 rounded-lg transition-all animate-slide-in cursor-pointer",
                        routine.completed ? "bg-secondary/50" : "bg-muted"
                      )}
                      style={{ animationDelay: `${index * 30}ms` }}
                      onClick={() => toggleRoutine(routine.id)}
                    >
                      <button
                        onClick={(e) => { e.stopPropagation(); toggleRoutine(routine.id); }}
                        className="shrink-0 transition-transform hover:scale-110"
                      >
                        <Star
                          className={cn(
                            "h-7 w-7 transition-colors",
                            routine.completed
                              ? "text-yellow-400 fill-yellow-400 animate-check-bounce"
                              : "text-muted-foreground"
                          )}
                        />
                      </button>
                      <span className={cn("flex-1 font-medium text-base transition-all", routine.completed && "list-item-done")}>
                        {routine.title}
                      </span>
                    </li>
                  ))}
                </ul>
                )}
              </CardContent>
            </Card>
            );
          })}
          </div>

          {unassignedRoutines.length > 0 && (
            <Card className="card-hover">
              <CardHeader className="pb-2 pt-4 px-4">
                <CardTitle className="text-base font-semibold text-muted-foreground">
                  Nicht zugewiesen
                </CardTitle>
              </CardHeader>
              <CardContent className="px-4 pb-4">
                <ul className="space-y-2">
                  {unassignedRoutines.map((routine, index) => (
                    <li
                      key={routine.id}
                      className={cn(
                        "flex items-center gap-3 p-3 rounded-lg transition-all animate-slide-in cursor-pointer",
                        routine.completed ? "bg-secondary/50" : "bg-muted"
                      )}
                      style={{ animationDelay: `${index * 30}ms` }}
                      onClick={() => toggleRoutine(routine.id)}
                    >
                      <button
                        onClick={(e) => { e.stopPropagation(); toggleRoutine(routine.id); }}
                        className="shrink-0 transition-transform hover:scale-110"
                      >
                        <Star
                          className={cn(
                            "h-7 w-7 transition-colors",
                            routine.completed
                              ? "text-yellow-400 fill-yellow-400 animate-check-bounce"
                              : "text-muted-foreground"
                          )}
                        />
                      </button>
                      <span className={cn("flex-1 font-medium text-base transition-all", routine.completed && "list-item-done")}>
                        {routine.title}
                      </span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {/* Sunday Evening Weekly Star Overview */}
      {isSundayEvening && weeklyStarData.length > 0 && (
        <Card className="card-hover ring-2 ring-yellow-400/30">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-lg font-semibold">
              <Trophy className="h-5 w-5 text-yellow-500" />
              Wochenübersicht ⭐
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {weeklyStarData.map(({ child, totalStars, totalPossible }) => {
              const percentage = totalPossible > 0 ? Math.round((totalStars / totalPossible) * 100) : 0;
              return (
                <div key={child.id} className="space-y-2">
                  <div className="flex items-center gap-2">
                    <MemberAvatar member={child} size="sm" />
                    <span className="font-medium flex-1">
                      {child.name}
                      {getAge(child) !== null && (
                        <span className="text-xs font-normal text-muted-foreground ml-1">({getAge(child)} J.)</span>
                      )}
                    </span>
                    <span className="text-sm font-bold">
                      {totalStars}/{totalPossible} ⭐ ({percentage}%)
                    </span>
                  </div>
                  <Progress value={percentage} className="h-3" />
                </div>
              );
            })}
          </CardContent>
        </Card>
      )}

      {/* Routine tiles: only show when children exist AND routines are defined */}
      {!activeRoutines && childMembers.length > 0 && (morningRoutines.length > 0 || eveningRoutines.length > 0) && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Card className="card-hover">
              <CardContent className="pt-6">
                <div className="flex items-center gap-4">
                  <div className="h-12 w-12 rounded-xl bg-pastel-peach flex items-center justify-center">
                    <Sun className="h-6 w-6 text-orange-600 dark:text-orange-400" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold">{morningRoutines.filter(r => !r.completed).length}</p>
                    <p className="text-sm text-muted-foreground">Morgenroutinen (07:00–11:00)</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card className="card-hover">
              <CardContent className="pt-6">
                <div className="flex items-center gap-4">
                  <div className="h-12 w-12 rounded-xl bg-pastel-lavender flex items-center justify-center">
                    <Moon className="h-6 w-6 text-purple-600 dark:text-purple-400" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold">{eveningRoutines.filter(r => !r.completed).length}</p>
                    <p className="text-sm text-muted-foreground">Abendroutinen (17:00–21:00)</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* One-time child tasks shown when routines are not active */}
          {childTasks.filter(t => !t.completed).length > 0 && (
            <Card className="card-hover">
              <CardHeader className="pb-2 pt-4 px-4 cursor-pointer hover:opacity-80 transition-opacity" onClick={() => onTabChange("routines")}>
                <CardTitle className="flex items-center gap-2 text-base font-semibold">
                  <ClipboardList className="h-5 w-5 text-primary" />
                  Tagesaufgaben
                  <span className="text-sm font-normal text-muted-foreground ml-auto">
                    {childTasks.filter(t => t.completed).length}/{childTasks.length} erledigt
                  </span>
                </CardTitle>
              </CardHeader>
              <CardContent className="px-4 pb-4">
                <ul className="space-y-2">
                  {childTasks.filter(t => !t.completed).map((task, index) => {
                    const assignee = task.assignedTo ? members.find(m => m.id === task.assignedTo) : null;
                    return (
                      <li
                        key={task.id}
                        className="flex items-center gap-3 p-3 bg-muted rounded-lg animate-slide-in cursor-pointer"
                        style={{ animationDelay: `${index * 30}ms` }}
                        onClick={() => onChildTasksChange(childTasks.map(t => t.id === task.id ? { ...t, completed: true } : t))}
                      >
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onChildTasksChange(childTasks.map(t => t.id === task.id ? { ...t, completed: !t.completed } : t));
                          }}
                          className="shrink-0 transition-transform hover:scale-110"
                        >
                          <Star className="h-7 w-7 text-muted-foreground transition-colors" />
                        </button>
                        {assignee && <MemberAvatar member={assignee} size="sm" />}
                        <span className="flex-1 font-medium text-base">{task.title}</span>
                      </li>
                    );
                  })}
                </ul>
              </CardContent>
            </Card>
          )}
        </div>
      )}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Today's Meals */}
        <Card className="card-hover">
          <CardHeader className="pb-3 cursor-pointer hover:opacity-80 transition-opacity" onClick={() => onTabChange("meals")}>
            <CardTitle className="flex items-center gap-2 text-lg">
              <UtensilsCrossed className="h-5 w-5 text-primary" />
              Heutige Mahlzeiten
            </CardTitle>
          </CardHeader>
          <CardContent>
            {todayMeals.length === 0 ? (
              <p className="text-center text-muted-foreground py-4">Keine Mahlzeiten für heute geplant</p>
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

        {/* Shopping Items */}
        <Card className="card-hover">
          <CardHeader className="pb-3 cursor-pointer hover:opacity-80 transition-opacity" onClick={() => onTabChange("shopping")}>
            <CardTitle className="flex items-center gap-2 text-lg">
              <ShoppingCart className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
              Einkaufsliste
            </CardTitle>
          </CardHeader>
          <CardContent>
            {uncheckedItems.length === 0 ? (
              <p className="text-center text-muted-foreground py-4">Keine Artikel auf der Einkaufsliste</p>
            ) : (
              <>
                <div className="grid grid-cols-4 sm:grid-cols-5 gap-2">
                  {uncheckedItems.slice(0, 8).map((item, index) => (
                    <div
                      key={item.id}
                      className="flex flex-col items-center gap-1 p-2 rounded-xl bg-muted animate-slide-in"
                      style={{ animationDelay: `${index * 50}ms` }}
                    >
                      <span className="text-3xl select-none leading-none">
                        {getShoppingEmoji(item.name)}
                      </span>
                      <span className="text-xs font-medium text-center leading-tight line-clamp-2 w-full">
                        {item.name}
                        {item.quantity && item.quantity > 1 && (
                          <span className="block text-muted-foreground">×{item.quantity}</span>
                        )}
                      </span>
                    </div>
                  ))}
                </div>
                {uncheckedItems.length > 8 && (
                  <p className="text-sm text-muted-foreground text-center mt-2">
                    +{uncheckedItems.length - 8} weitere Artikel
                  </p>
                )}
              </>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Quick Create Dialog */}
      <Dialog open={!!quickCreateData} onOpenChange={(o) => { if (!o) setQuickCreateData(null); }}>
        <DialogContent className="sm:max-w-[360px]">
          <DialogHeader>
            <DialogTitle>Neuer Termin um {quickCreateData?.time}</DialogTitle>
          </DialogHeader>
          <Input
            autoFocus
            placeholder="Termin-Titel..."
            value={quickCreateTitle}
            onChange={(e) => setQuickCreateTitle(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") confirmQuickCreate(); }}
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setQuickCreateData(null)}>Abbrechen</Button>
            <Button onClick={confirmQuickCreate} disabled={!quickCreateTitle.trim()}>Erstellen</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <EventEditDialog
        event={editingEvent}
        members={members}
        open={!!editingEvent}
        onOpenChange={(open) => !open && setEditingEvent(null)}
        onSave={updateEvent}
      />

      <DeleteConfirmDialog
        open={!!deletingEventId}
        onOpenChange={(open) => { if (!open) setDeletingEventId(null); }}
        onConfirm={confirmDeleteEvent}
        title="Termin löschen"
        description="Möchtest du diesen Termin wirklich löschen?"
      />
    </div>
  );
}
