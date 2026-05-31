import { generateUUID } from "@/lib/uuid";
import { eventOccursOnDate as eventOccursOnDateUtil } from "@/lib/eventUtils";
import { useState, useCallback, useMemo } from "react";
import { syncAssigneesByTitle } from "@/lib/calendarExport";
import { DeleteConfirmDialog } from "./DeleteConfirmDialog";
import { Calendar } from "@/components/ui/calendar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Plus, CalendarDays, Repeat, Clock, ChevronLeft, ChevronRight, Cake, Bell, X } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { CalendarEvent, FamilyMember, RecurrenceType, EventType, ReminderOffset } from "@/types/planner";
import { format, isSameDay, addDays, addWeeks, addMonths, addYears, subDays, subWeeks, subMonths, isBefore, isAfter, startOfDay, startOfWeek, endOfWeek } from "date-fns";
import { de } from "date-fns/locale";
import { MultiMemberSelect } from "./MultiMemberSelect";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { isHolidayEvent } from "@/lib/eventColors";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { EventEditDialog } from "./EventEditDialog";
import { HourlyDayView } from "./HourlyDayView";
import { LocationAutocomplete, type LocationResult } from "./LocationAutocomplete";
import { WeeklyView } from "./WeeklyView";
import { MonthlyView } from "./MonthlyView";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CalendarExportImport } from "./CalendarExportImport";

interface CalendarTabProps {
  members: FamilyMember[];
  events: CalendarEvent[];
  onEventsChange: (events: CalendarEvent[]) => void;
  myMemberId?: string | null;
  familyId?: string | null;
}

const recurrenceLabels: Record<RecurrenceType, string> = {
  none: "Keine Wiederholung",
  daily: "Täglich",
  weekly: "Wöchentlich",
  monthly: "Monatlich",
  yearly: "Jährlich",
};

export type CalendarViewMode = "day" | "week" | "month";

import { useGoogleCalendar } from "@/hooks/useGoogleCalendar";
import { useCalDAVSync } from "@/hooks/useCalDAVSync";
import { useEventChangelog } from "@/hooks/useEventChangelog";

export function CalendarTab({ members, events, onEventsChange, myMemberId, familyId }: CalendarTabProps) {
  const { state: gcState, pushEventToGoogle, updateEventInGoogle, deleteEventFromGoogle } = useGoogleCalendar();
  const { pushEvent: pushCalDAV, deleteCalDAVEvent } = useCalDAVSync(familyId ?? null);
  const myMemberName = members.find((m) => m.id === myMemberId)?.name ?? null;
  const stableMembers = useMemo(() => members, [members.map(m => m.id).join(",")]);
  const { unreadCount, changelog, markAllRead, notifyChange, formatEntry } =
    useEventChangelog(familyId ?? null, myMemberId ?? null, myMemberName, stableMembers);
  const [showChangelog, setShowChangelog] = useState(false);

  // Filter private events — only show own private events, hide others'
  const visibleEvents = events.filter((e) => {
    if (!e.isPrivate) return true;
    if (!myMemberId) return false;
    return e.assignedTo.includes(myMemberId);
  });
  const [date, setDate] = useState<Date | undefined>(new Date());
  const [viewMode, setViewMode] = useState<CalendarViewMode>("day");
  const [newEventTitle, setNewEventTitle] = useState("");
  const [newEventAssignees, setNewEventAssignees] = useState<string[]>([]);
  const [newEventRecurrence, setNewEventRecurrence] = useState<RecurrenceType>("none");
  const [newEventType, setNewEventType] = useState<EventType>("default");
  const [newEventBirthYear, setNewEventBirthYear] = useState<string>("");
  const [newEventLocation, setNewEventLocation] = useState<string>("");
  const [newEventLocationLat, setNewEventLocationLat] = useState<number | undefined>(undefined);
  const [newEventLocationLng, setNewEventLocationLng] = useState<number | undefined>(undefined);
  
  // Default to current time, not all-day
  const getCurrentTimeRounded = () => {
    const now = new Date();
    const minutes = Math.ceil(now.getMinutes() / 15) * 15;
    const hours = minutes === 60 ? now.getHours() + 1 : now.getHours();
    return `${(hours % 24).toString().padStart(2, "0")}:${(minutes % 60).toString().padStart(2, "0")}`;
  };
  
  const getEndTimeFromStart = (startTime: string) => {
    const [hours, minutes] = startTime.split(":").map(Number);
    const endHours = (hours + 1) % 24;
    return `${endHours.toString().padStart(2, "0")}:${minutes.toString().padStart(2, "0")}`;
  };
  
  const [newEventIsAllDay, setNewEventIsAllDay] = useState(false);
  const [newEventIsPrivate, setNewEventIsPrivate] = useState(false);
  const [newEventReminder, setNewEventReminder] = useState<ReminderOffset>("none");
  const [newEventTime, setNewEventTime] = useState(getCurrentTimeRounded);
  const [newEventEndTime, setNewEventEndTime] = useState(() => getEndTimeFromStart(getCurrentTimeRounded()));
  const [newEventEndDate, setNewEventEndDate] = useState<Date | undefined>(undefined);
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
      
      const isBirthday = title ? false : newEventType === "birthday";
      const newEvent: CalendarEvent = {
        id: generateUUID(),
        title: eventTitle,
        date: date,
        endDate: isBirthday ? undefined : (newEventEndDate || undefined),
        assignedTo: eventAssignees,
        recurrence: isBirthday ? "yearly" : (title ? "none" : newEventRecurrence),
        isAllDay: isBirthday ? true : (title ? false : newEventIsAllDay),
        time: isBirthday ? undefined : eventTime,
        endTime: isBirthday ? undefined : (title ? endTime : (newEventIsAllDay ? undefined : newEventEndTime || undefined)),
        eventType: isBirthday ? "birthday" : "default",
        birthYear: isBirthday && newEventBirthYear ? parseInt(newEventBirthYear) : undefined,
        location: newEventLocation.trim() || undefined,
        locationLat: newEventLocationLat,
        locationLng: newEventLocationLng,
        isPrivate: (!title && newEventIsPrivate) ? true : undefined,
        reminder: (!title && newEventReminder !== "none") ? newEventReminder : undefined,
      };
      onEventsChange([...events, newEvent]);
      // Push to Google Calendar if connected
      if (gcState.connected && newEvent.eventType !== "holiday") {
        pushEventToGoogle(newEvent);
      }
      // Push to CalDAV if configured
      if (newEvent.eventType !== "holiday" && newEvent.source !== "caldav") {
        pushCalDAV(newEvent);
      }
      // Notify family members
      if (newEvent.eventType !== "holiday" && newEvent.source !== "caldav") {
        notifyChange("created", newEvent);
      }
      
      if (!title) {
        setNewEventTitle("");
        setNewEventAssignees([]);
        setNewEventRecurrence("none");
        setNewEventIsAllDay(false);
        setNewEventIsPrivate(false);
        setNewEventReminder("none");
        setNewEventEndDate(undefined);
        setNewEventType("default");
        setNewEventBirthYear("");
        const currentTime = getCurrentTimeRounded();
        setNewEventTime(currentTime);
        setNewEventEndTime(getEndTimeFromStart(currentTime));
        setShowAddEvent(false);
      }
      
      return newEvent;
    }
    return null;
  };

  const handleQuickCreate = (memberId: string, time: string) => {
    const title = prompt("Termin-Titel:");
    if (title?.trim()) {
      addEvent(title.trim(), [memberId], time);
    }
  };

  const [deletingEventId, setDeletingEventId] = useState<string | null>(null);

  const removeEvent = (id: string) => {
    const event = events.find((e) => e.id === id);
    if (event && isHolidayEvent(event)) return; // Feiertage können nicht gelöscht werden
    setDeletingEventId(id);
  };

  const confirmDeleteEvent = () => {
    if (deletingEventId) {
      const deletedEvent = events.find((e) => e.id === deletingEventId);
      onEventsChange(events.filter((event) => event.id !== deletingEventId));
      if (gcState.connected) deleteEventFromGoogle(deletingEventId);
      deleteCalDAVEvent(deletingEventId);
      if (deletedEvent && deletedEvent.eventType !== "holiday") {
        notifyChange("deleted", deletedEvent);
      }
      setDeletingEventId(null);
    }
  };

  const updateEvent = (updatedEvent: CalendarEvent) => {
    if (isHolidayEvent(updatedEvent)) return; // Feiertage sind schreibgeschützt

    // Find the original event to check if assignees changed
    const originalEvent = events.find(e => e.id === updatedEvent.id);
    const assigneesChanged = originalEvent &&
      JSON.stringify(originalEvent.assignedTo.sort()) !== JSON.stringify(updatedEvent.assignedTo.sort());

    if (assigneesChanged) {
      onEventsChange(syncAssigneesByTitle(events, updatedEvent));
    } else {
      onEventsChange(events.map((e) => (e.id === updatedEvent.id ? updatedEvent : e)));
    }
    // Update in Google Calendar if connected
    if (gcState.connected && updatedEvent.source !== "google-calendar") {
      updateEventInGoogle(updatedEvent);
    }
    // Notify if relevant fields changed
    if (originalEvent && !isHolidayEvent(updatedEvent) && updatedEvent.source !== "holiday-sync") {
      notifyChange("updated", updatedEvent, originalEvent);
    }
  };

  // Shared implementation from eventUtils (multi-day + overnight + recurrence aware)
  const eventOccursOnDate = eventOccursOnDateUtil; // from @/lib/eventUtils

  const eventsForSelectedDate = sortEvents(
    visibleEvents.filter((event) => {
      if (!date) return false;
      return eventOccursOnDate(event, date);
    })
  );

  const hasEventsOnDate = (checkDate: Date) => {
    return events.some((event) => eventOccursOnDate(event, checkDate));
  };

  const navigateDate = (direction: "prev" | "next") => {
    if (!date) return;
    const fn = direction === "prev" 
      ? { day: subDays, week: subWeeks, month: subMonths }
      : { day: addDays, week: addWeeks, month: addMonths };
    setDate(fn[viewMode](date, 1));
  };

  const goToToday = () => setDate(new Date());

  const getViewTitle = () => {
    if (!date) return "Datum auswählen";
    switch (viewMode) {
      case "day":
        return format(date, "EEEE, d. MMMM yyyy", { locale: de });
      case "week":
        const weekStart = startOfWeek(date, { weekStartsOn: 1 });
        const weekEnd = addDays(weekStart, 6);
        return `${format(weekStart, "d. MMM", { locale: de })} – ${format(weekEnd, "d. MMM yyyy", { locale: de })}`;
      case "month":
        return format(date, "MMMM yyyy", { locale: de });
    }
  };

  return (
    <div className="animate-fade-in">

      {/* Changelog Drawer */}
      {showChangelog && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div className="absolute inset-0 bg-black/40" onClick={() => { setShowChangelog(false); markAllRead(); }} />
          <div className="relative w-full max-w-sm bg-background shadow-xl flex flex-col h-full" style={{ paddingTop: "env(safe-area-inset-top)" }}>
            <div className="flex items-center justify-between p-4 border-b">
              <h2 className="font-semibold text-base">Letzte Änderungen</h2>
              <Button variant="ghost" size="icon" onClick={() => { setShowChangelog(false); markAllRead(); }}>
                <X className="h-4 w-4" />
              </Button>
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {changelog.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-8">
                  Keine Änderungen seit deinem letzten Login.
                </p>
              ) : (
                changelog.map((entry) => {
                  const { icon, text, sub } = formatEntry(entry);
                  return (
                    <div key={entry.id} className="flex gap-3 p-3 rounded-lg bg-muted">
                      <span className="text-lg shrink-0">{icon}</span>
                      <div className="min-w-0">
                        <p className="text-sm font-medium leading-snug">{text}</p>
                        {sub && <p className="text-xs text-muted-foreground mt-0.5">{sub}</p>}
                        <p className="text-[0.6rem] text-muted-foreground mt-1">
                          {new Date(entry.created_at).toLocaleString("de-DE", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}
                        </p>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* Events view */}
      <Card className="card-hover">
        <CardHeader className="pb-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => navigateDate("prev")}>
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button variant="outline" size="sm" className="h-8 text-xs" onClick={goToToday}>
                Heute
              </Button>
              <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => navigateDate("next")}>
                <ChevronRight className="h-4 w-4" />
              </Button>
              <CardTitle className="text-lg font-semibold ml-2">
                {getViewTitle()}
              </CardTitle>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Tabs value={viewMode} onValueChange={(v) => setViewMode(v as CalendarViewMode)}>
                <TabsList className="h-8">
                  <TabsTrigger value="day" className="text-xs px-3">Tag</TabsTrigger>
                  <TabsTrigger value="week" className="text-xs px-3">Woche</TabsTrigger>
                  <TabsTrigger value="month" className="text-xs px-3">Monat</TabsTrigger>
                </TabsList>
              </Tabs>
              <CalendarExportImport
                events={events}
                members={members}
                onImport={(importedEvents) => {
                  const eventsWithDates = importedEvents.map(e => ({
                    ...e,
                    date: new Date(e.date),
                  }));
                  onEventsChange([...events, ...eventsWithDates]);
                }}
              />
              {/* Changelog Button */}
              {myMemberId && (
                <Button
                  variant="outline"
                  size="sm"
                  className="relative gap-1.5"
                  onClick={() => setShowChangelog(true)}
                >
                  <Bell className="h-4 w-4" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-1.5 -right-1.5 h-4 w-4 rounded-full bg-red-500 text-white text-[0.6rem] flex items-center justify-center font-bold">
                      {unreadCount > 9 ? "9+" : unreadCount}
                    </span>
                  )}
                </Button>
              )}
              {!showAddEvent && (
                <Button
                  size="sm"
                  onClick={() => setShowAddEvent(true)}
                  className="gap-1"
                >
                  <Plus className="h-4 w-4" />
                  Termin hinzufügen
                </Button>
              )}
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {showAddEvent && (
            <div className="space-y-3 animate-fade-in p-4 bg-muted rounded-lg">
              <Input
                placeholder="Termin-Titel..."
                value={newEventTitle}
                onChange={(e) => setNewEventTitle(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && addEvent()}
                autoFocus
              />
              <div className="flex flex-wrap gap-2 items-center">
                <Select
                  value={newEventType}
                  onValueChange={(v) => {
                    setNewEventType(v as EventType);
                    if (v === "birthday") {
                      setNewEventIsAllDay(true);
                      setNewEventRecurrence("yearly");
                    }
                  }}
                >
                  <SelectTrigger className="w-[160px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="default">Termin</SelectItem>
                    <SelectItem value="birthday">
                      <span className="flex items-center gap-1">🎂 Geburtstag</span>
                    </SelectItem>
                  </SelectContent>
                </Select>
                <MultiMemberSelect
                  members={members}
                  value={newEventAssignees}
                  onValueChange={setNewEventAssignees}
                  placeholder="Mitglieder zuweisen..."
                />
                {newEventType !== "birthday" && (
                  <Select
                    value={newEventRecurrence}
                    onValueChange={(v) => setNewEventRecurrence(v as RecurrenceType)}
                  >
                    <SelectTrigger className="w-[180px]">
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
                )}
              </div>
              {newEventType === "birthday" && (
                <div className="flex items-center gap-2">
                  <Label className="shrink-0">Geburtsjahr:</Label>
                  <Input
                    type="number"
                    placeholder="z.B. 1990"
                    value={newEventBirthYear}
                    onChange={(e) => setNewEventBirthYear(e.target.value)}
                    className="w-[120px]"
                    min="1900"
                    max={new Date().getFullYear()}
                  />
                  <span className="text-sm text-muted-foreground">(optional, für Altersberechnung)</span>
                </div>
              )}

              {/* Location field */}
              {newEventType !== "birthday" && (
                <div className="space-y-1">
                  <Label>Ort (optional)</Label>
                  <LocationAutocomplete
                    value={newEventLocation}
                    onChange={(val, result?: LocationResult) => {
                      setNewEventLocation(val);
                      if (result) {
                        setNewEventLocationLat(result.lat);
                        setNewEventLocationLng(result.lng);
                      } else {
                        setNewEventLocationLat(undefined);
                        setNewEventLocationLng(undefined);
                      }
                    }}
                  />
                </div>
              )}
              {newEventType !== "birthday" && (
                <div className="flex flex-wrap gap-4 items-center">
                  <div className="flex items-center space-x-2">
                    <Switch
                      id="all-day"
                      checked={newEventIsAllDay}
                      onCheckedChange={setNewEventIsAllDay}
                    />
                    <Label htmlFor="all-day">Ganztägig</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Switch
                      id="is-private"
                      checked={newEventIsPrivate}
                      onCheckedChange={setNewEventIsPrivate}
                    />
                    <Label htmlFor="is-private">🔒 Privat</Label>
                  </div>
                </div>

                {/* Reminder */}
                {!newEventIsAllDay && (
                  <div className="flex items-center gap-3">
                    <Label className="text-sm flex items-center gap-1.5 shrink-0">
                      <Bell className="h-3.5 w-3.5" />
                      Erinnerung
                    </Label>
                    <Select value={newEventReminder} onValueChange={(v) => setNewEventReminder(v as ReminderOffset)}>
                      <SelectTrigger className="flex-1 h-8 text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">Keine</SelectItem>
                        <SelectItem value="5min">5 Min vorher</SelectItem>
                        <SelectItem value="15min">15 Min vorher</SelectItem>
                        <SelectItem value="30min">30 Min vorher</SelectItem>
                        <SelectItem value="1h">1 Std vorher</SelectItem>
                        <SelectItem value="2h">2 Std vorher</SelectItem>
                        <SelectItem value="1d">1 Tag vorher</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                )}
              )}
              {newEventType === "birthday" ? (
                <div className="flex items-center gap-2">
                  <Label className="w-16 shrink-0">Datum:</Label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button variant="outline" size="sm" className={cn("w-[140px] justify-start text-left font-normal")}>
                        <Cake className="mr-2 h-4 w-4" />
                        {date ? format(date, "dd.MM.yyyy", { locale: de }) : "Datum"}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar
                        mode="single"
                        selected={date}
                        onSelect={setDate}
                        locale={de}
                        className="pointer-events-auto"
                      />
                    </PopoverContent>
                  </Popover>
                </div>
              ) : (
                <div className="flex flex-wrap gap-4 items-center">
                  <div className="flex items-center gap-2">
                    <Label className="w-16 shrink-0">Start:</Label>
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button variant="outline" size="sm" className={cn("w-[140px] justify-start text-left font-normal")}>
                          <CalendarDays className="mr-2 h-4 w-4" />
                          {date ? format(date, "dd.MM.yyyy", { locale: de }) : "Datum"}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0" align="start">
                        <Calendar
                          mode="single"
                          selected={date}
                          onSelect={setDate}
                          locale={de}
                        />
                      </PopoverContent>
                    </Popover>
                    {!newEventIsAllDay && (
                      <Input
                        type="time"
                        value={newEventTime}
                        onChange={(e) => setNewEventTime(e.target.value)}
                        className="w-[110px]"
                      />
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <Label className="w-16 shrink-0">Ende:</Label>
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button variant="outline" size="sm" className={cn("w-[140px] justify-start text-left font-normal")}>
                          <CalendarDays className="mr-2 h-4 w-4" />
                          {newEventEndDate ? format(newEventEndDate, "dd.MM.yyyy", { locale: de }) : (date ? format(date, "dd.MM.yyyy", { locale: de }) : "Datum")}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0" align="start">
                        <Calendar
                          mode="single"
                          selected={newEventEndDate || date}
                          onSelect={(d) => d && setNewEventEndDate(d)}
                          locale={de}
                        />
                      </PopoverContent>
                    </Popover>
                    {!newEventIsAllDay && (
                      <Input
                        type="time"
                        value={newEventEndTime}
                        onChange={(e) => setNewEventEndTime(e.target.value)}
                        className="w-[110px]"
                      />
                    )}
                  </div>
                </div>
              )}
              <div className="flex gap-2 justify-end">
                <Button onClick={() => addEvent()} size="sm">
                  <Plus className="h-4 w-4 mr-1" />
                  Hinzufügen
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setShowAddEvent(false);
                    setNewEventAssignees([]);
                    setNewEventRecurrence("none");
                    setNewEventIsAllDay(false);
                    setNewEventEndDate(undefined);
                    setNewEventType("default");
                    setNewEventBirthYear("");
                    const currentTime = getCurrentTimeRounded();
                    setNewEventTime(currentTime);
                    setNewEventEndTime(getEndTimeFromStart(currentTime));
                  }}
                >
                  Abbrechen
                </Button>
              </div>
            </div>
          )}

          {/* View content based on mode */}
          {viewMode === "day" && (
            <HourlyDayView
              members={members}
              events={eventsForSelectedDate}
              selectedDate={date || new Date()}
              onEditEvent={setEditingEvent}
              onDeleteEvent={removeEvent}
              onUpdateEvent={updateEvent}
              onCreateEvent={handleQuickCreate}
            />
          )}

          {viewMode === "week" && (
            <WeeklyView
              members={members}
              events={events}
              selectedDate={date || new Date()}
              onEditEvent={setEditingEvent}
              onDeleteEvent={removeEvent}
              onSelectDate={setDate}
              onMoveEvent={(eventId, newDate, newTime) => {
                const target = events.find((e) => e.id === eventId);
                if (target && isHolidayEvent(target)) return; // Feiertage nicht verschiebbar
                const updated = events.map((e) => {
                  if (e.id !== eventId) return e;
                  const updatedEvent = { ...e, date: newDate };
                  if (newTime !== undefined) {
                    updatedEvent.time = newTime;
                    updatedEvent.isAllDay = false;
                  }
                  return updatedEvent;
                });
                onEventsChange(updated);
              }}
              onCreateAtSlot={(slotDate, time) => {
                setDate(slotDate);
                setNewEventTime(time);
                setNewEventEndTime(getEndTimeFromStart(time));
                setNewEventIsAllDay(false);
                setShowAddEvent(true);
              }}
              eventOccursOnDate={eventOccursOnDate}
            />
          )}

          {viewMode === "month" && (
            <MonthlyView
              members={members}
              events={events}
              selectedDate={date || new Date()}
              onSelectDate={(d) => {
                setDate(d);
                setViewMode("day");
              }}
              onEditEvent={setEditingEvent}
              onMoveEvent={(eventId, newDate) => {
                const target = events.find((e) => e.id === eventId);
                if (target && isHolidayEvent(target)) return; // Feiertage nicht verschiebbar
                const updated = events.map((e) =>
                  e.id === eventId ? { ...e, date: newDate } : e
                );
                onEventsChange(updated);
              }}
              eventOccursOnDate={eventOccursOnDate}
            />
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
