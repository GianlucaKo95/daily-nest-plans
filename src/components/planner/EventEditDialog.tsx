import { useState, useEffect } from "react";
import { LocationAutocomplete, type LocationResult } from "./LocationAutocomplete";
import { getMapsUrl } from "@/lib/getMapsUrl";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { CalendarEvent, FamilyMember, RecurrenceType, EventType } from "@/types/planner";
import { MultiMemberSelect } from "./MultiMemberSelect";
import { Repeat, CalendarDays, Cake, Navigation } from "lucide-react";
import { format } from "date-fns";
import { de } from "date-fns/locale";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { isHolidayEvent } from "@/lib/eventColors";

interface EventEditDialogProps {
  event: CalendarEvent | null;
  members: FamilyMember[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (event: CalendarEvent) => void;
}

const recurrenceLabels: Record<RecurrenceType, string> = {
  none: "Keine Wiederholung",
  daily: "Täglich",
  weekly: "Wöchentlich",
  monthly: "Monatlich",
  yearly: "Jährlich",
};

export function EventEditDialog({
  event,
  members,
  open,
  onOpenChange,
  onSave,
}: EventEditDialogProps) {
  const [title, setTitle] = useState("");
  const [assignees, setAssignees] = useState<string[]>([]);
  const [recurrence, setRecurrence] = useState<RecurrenceType>("none");
  const [isAllDay, setIsAllDay] = useState(true);
  const [time, setTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [startDate, setStartDate] = useState<Date>(new Date());
  const [endDate, setEndDate] = useState<Date | undefined>(undefined);
  const [eventType, setEventType] = useState<EventType>("default");
  const [birthYear, setBirthYear] = useState<string>("");
  const [location, setLocation]   = useState("");
  const [locationLat, setLocationLat] = useState<number | undefined>(undefined);
  const [locationLng, setLocationLng] = useState<number | undefined>(undefined);

  // Whether the currently opened event is a locked holiday
  const isHoliday = event ? isHolidayEvent(event) : false;

  useEffect(() => {
    if (event) {
      setTitle(event.title);
      setAssignees(event.assignedTo);
      setRecurrence(event.recurrence);
      setIsAllDay(event.isAllDay);
      setTime(event.time || "");
      setEndTime(event.endTime || "");
      setStartDate(new Date(event.date));
      setEndDate(event.endDate ? new Date(event.endDate) : undefined);
      setEventType(event.eventType || "default");
      setBirthYear(event.birthYear ? String(event.birthYear) : "");
      setLocation(event.location || "");
      setLocationLat(event.locationLat);
      setLocationLng(event.locationLng);
    }
  }, [event]);

  const handleSave = () => {
    if (event && title.trim()) {
      const isBirthday = eventType === "birthday";
      
      // Auto-fix: if endTime is before startTime on the same day, move endDate to next day
      let finalEndDate = isBirthday ? undefined : endDate;
      if (!isBirthday && !isAllDay && time && endTime && endTime <= time) {
        const nextDay = new Date(startDate);
        nextDay.setDate(nextDay.getDate() + 1);
        finalEndDate = finalEndDate || nextDay;
      }
      
      onSave({
        ...event,
        title: title.trim(),
        date: startDate,
        endDate: finalEndDate,
        assignedTo: isBirthday ? [] : assignees,
        recurrence: isBirthday ? "yearly" : recurrence,
        isAllDay: isBirthday ? true : isAllDay,
        time: isBirthday ? undefined : (isAllDay ? undefined : time || undefined),
        endTime: isBirthday ? undefined : (isAllDay ? undefined : endTime || undefined),
        eventType,
        birthYear: isBirthday && birthYear ? parseInt(birthYear) : undefined,
        location: location.trim() || undefined,
        locationLat,
        locationLng,
      });
      onOpenChange(false);
    }
  };

  // ── Read-only view for Feiertage ─────────────────────────────────────────
  if (isHoliday) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-[380px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <span className="text-lg">🗓️</span>
              {event?.title}
            </DialogTitle>
          </DialogHeader>
          <div className="py-3 space-y-3">
            {/* Category badge */}
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-100 text-amber-800 border border-amber-200">
              🎌 Feiertage
            </div>
            {/* Date info */}
            <div className="text-sm text-muted-foreground space-y-1">
              <div>
                <span className="font-medium text-foreground">Datum: </span>
                {format(new Date(event!.date), "dd. MMMM yyyy", { locale: de })}
                {event?.endDate && (
                  <span> – {format(new Date(event.endDate), "dd. MMMM yyyy", { locale: de })}</span>
                )}
              </div>
            </div>
            <p className="text-xs text-muted-foreground border-t pt-3">
              Dieser Termin wurde automatisch importiert und kann nicht bearbeitet werden.
            </p>
          </div>
          <DialogFooter>
            <Button onClick={() => onOpenChange(false)}>Schließen</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Termin bearbeiten</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="title">Termin-Titel</Label>
            <Input
              id="title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Termin-Titel eingeben..."
            />
          </div>

          {eventType !== "birthday" && (
            <div className="space-y-2">
              <Label>Zugewiesene Mitglieder</Label>
              <MultiMemberSelect
                members={members}
                value={assignees}
                onValueChange={setAssignees}
                placeholder="Mitglieder zuweisen..."
              />
            </div>
          )}

          <div className="space-y-2">
            <Label>Typ</Label>
            <Select
              value={eventType}
              onValueChange={(v) => {
                setEventType(v as EventType);
                if (v === "birthday") {
                  setIsAllDay(true);
                  setRecurrence("yearly");
                  setAssignees([]);
                }
              }}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="default">Termin</SelectItem>
                <SelectItem value="birthday">🎂 Geburtstag</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {eventType === "birthday" && (
            <div className="space-y-2">
              <Label>Geburtsjahr</Label>
              <Input
                type="number"
                placeholder="z.B. 1990"
                value={birthYear}
                onChange={(e) => setBirthYear(e.target.value)}
                min={1900}
                max={new Date().getFullYear()}
              />
              <p className="text-xs text-muted-foreground">Optional – für die Berechnung des Alters</p>
            </div>
          )}

          {eventType !== "birthday" && (
            <div className="space-y-2">
              <Label>Wiederholung</Label>
              <Select
                value={recurrence}
                onValueChange={(v) => setRecurrence(v as RecurrenceType)}
              >
                <SelectTrigger>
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
          )}

          <div className="space-y-3">
            {eventType !== "birthday" && (
              <div className="flex items-center space-x-2">
                <Switch
                  id="all-day-edit"
                  checked={isAllDay}
                  onCheckedChange={setIsAllDay}
                />
                <Label htmlFor="all-day-edit">Ganztägig</Label>
              </div>
            )}

            {/* Start date */}
            <div className="flex items-center gap-2 flex-wrap">
              <Label className="w-16 shrink-0">Start:</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" size="sm" className={cn("w-[140px] justify-start text-left font-normal")}>
                    <CalendarDays className="mr-2 h-4 w-4" />
                    {format(startDate, "dd.MM.yyyy", { locale: de })}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={startDate}
                    onSelect={(d) => d && setStartDate(d)}
                    defaultMonth={startDate}
                    locale={de}
                  />
                </PopoverContent>
              </Popover>
              {!isAllDay && (
                <Input
                  type="time"
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                  className="w-[110px]"
                />
              )}
            </div>

            {/* End date */}
            <div className="flex items-center gap-2 flex-wrap">
              <Label className="w-16 shrink-0">Ende:</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" size="sm" className={cn("w-[140px] justify-start text-left font-normal")}>
                    <CalendarDays className="mr-2 h-4 w-4" />
                    {endDate ? format(endDate, "dd.MM.yyyy", { locale: de }) : format(startDate, "dd.MM.yyyy", { locale: de })}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={endDate || startDate}
                    onSelect={(d) => d && setEndDate(d)}
                    defaultMonth={endDate || startDate}
                    locale={de}
                  />
                </PopoverContent>
              </Popover>
              {!isAllDay && (
                <Input
                  type="time"
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  className="w-[110px]"
                />
              )}
            </div>
          </div>

          {/* Location */}
          {eventType !== "birthday" && (
            <div className="space-y-2">
              <Label>Ort (optional)</Label>
              <div className="flex gap-2 items-center">
                <LocationAutocomplete
                  className="flex-1"
                  value={location}
                  onChange={(val, result?: LocationResult) => {
                    setLocation(val);
                    if (result) {
                      setLocationLat(result.lat);
                      setLocationLng(result.lng);
                    } else {
                      setLocationLat(undefined);
                      setLocationLng(undefined);
                    }
                  }}
                />
                {location && (
                  <a
                    href={getMapsUrl(location, locationLat, locationLng)}
                    target="_blank"
                    rel="noopener noreferrer"
                    title="Navigation starten"
                    className="shrink-0 flex items-center justify-center h-9 w-9 rounded-md border bg-muted hover:bg-primary/10 hover:text-primary transition-colors"
                  >
                    <Navigation className="h-4 w-4" />
                  </a>
                )}
              </div>
            </div>
          )}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Abbrechen
          </Button>
          <Button onClick={handleSave} disabled={!title.trim()}>
            Speichern
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

interface EventEditDialogProps {
  event: CalendarEvent | null;
  members: FamilyMember[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (event: CalendarEvent) => void;
}

const recurrenceLabels: Record<RecurrenceType, string> = {
  none: "Keine Wiederholung",
  daily: "Täglich",
  weekly: "Wöchentlich",
  monthly: "Monatlich",
  yearly: "Jährlich",
};

export function EventEditDialog({
  event,
  members,
  open,
  onOpenChange,
  onSave,
}: EventEditDialogProps) {
  const [title, setTitle] = useState("");
  const [assignees, setAssignees] = useState<string[]>([]);
  const [recurrence, setRecurrence] = useState<RecurrenceType>("none");
  const [isAllDay, setIsAllDay] = useState(true);
  const [time, setTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [startDate, setStartDate] = useState<Date>(new Date());
  const [endDate, setEndDate] = useState<Date | undefined>(undefined);
  const [eventType, setEventType] = useState<EventType>("default");
  const [birthYear, setBirthYear] = useState<string>("");
  const [location, setLocation]   = useState("");
  const [locationLat, setLocationLat] = useState<number | undefined>(undefined);
  const [locationLng, setLocationLng] = useState<number | undefined>(undefined);

  useEffect(() => {
    if (event) {
      setTitle(event.title);
      setAssignees(event.assignedTo);
      setRecurrence(event.recurrence);
      setIsAllDay(event.isAllDay);
      setTime(event.time || "");
      setEndTime(event.endTime || "");
      setStartDate(new Date(event.date));
      setEndDate(event.endDate ? new Date(event.endDate) : undefined);
      setEventType(event.eventType || "default");
      setBirthYear(event.birthYear ? String(event.birthYear) : "");
      setLocation(event.location || "");
      setLocationLat(event.locationLat);
      setLocationLng(event.locationLng);
    }
  }, [event]);

  const handleSave = () => {
    if (event && title.trim()) {
      const isBirthday = eventType === "birthday";
      
      // Auto-fix: if endTime is before startTime on the same day, move endDate to next day
      let finalEndDate = isBirthday ? undefined : endDate;
      if (!isBirthday && !isAllDay && time && endTime && endTime <= time) {
        const nextDay = new Date(startDate);
        nextDay.setDate(nextDay.getDate() + 1);
        finalEndDate = finalEndDate || nextDay;
      }
      
      onSave({
        ...event,
        title: title.trim(),
        date: startDate,
        endDate: finalEndDate,
        assignedTo: isBirthday ? [] : assignees,
        recurrence: isBirthday ? "yearly" : recurrence,
        isAllDay: isBirthday ? true : isAllDay,
        time: isBirthday ? undefined : (isAllDay ? undefined : time || undefined),
        endTime: isBirthday ? undefined : (isAllDay ? undefined : endTime || undefined),
        eventType,
        birthYear: isBirthday && birthYear ? parseInt(birthYear) : undefined,
        location: location.trim() || undefined,
        locationLat,
        locationLng,
      });
      onOpenChange(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Termin bearbeiten</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="title">Termin-Titel</Label>
            <Input
              id="title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Termin-Titel eingeben..."
            />
          </div>

          {eventType !== "birthday" && (
            <div className="space-y-2">
              <Label>Zugewiesene Mitglieder</Label>
              <MultiMemberSelect
                members={members}
                value={assignees}
                onValueChange={setAssignees}
                placeholder="Mitglieder zuweisen..."
              />
            </div>
          )}

          <div className="space-y-2">
            <Label>Typ</Label>
            <Select
              value={eventType}
              onValueChange={(v) => {
                setEventType(v as EventType);
                if (v === "birthday") {
                  setIsAllDay(true);
                  setRecurrence("yearly");
                  setAssignees([]);
                }
              }}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="default">Termin</SelectItem>
                <SelectItem value="birthday">🎂 Geburtstag</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {eventType === "birthday" && (
            <div className="space-y-2">
              <Label>Geburtsjahr</Label>
              <Input
                type="number"
                placeholder="z.B. 1990"
                value={birthYear}
                onChange={(e) => setBirthYear(e.target.value)}
                min={1900}
                max={new Date().getFullYear()}
              />
              <p className="text-xs text-muted-foreground">Optional – für die Berechnung des Alters</p>
            </div>
          )}

          {eventType !== "birthday" && (
            <div className="space-y-2">
              <Label>Wiederholung</Label>
              <Select
                value={recurrence}
                onValueChange={(v) => setRecurrence(v as RecurrenceType)}
              >
                <SelectTrigger>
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
          )}

          <div className="space-y-3">
            {eventType !== "birthday" && (
              <div className="flex items-center space-x-2">
                <Switch
                  id="all-day-edit"
                  checked={isAllDay}
                  onCheckedChange={setIsAllDay}
                />
                <Label htmlFor="all-day-edit">Ganztägig</Label>
              </div>
            )}

            {/* Start date */}
            <div className="flex items-center gap-2 flex-wrap">
              <Label className="w-16 shrink-0">Start:</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" size="sm" className={cn("w-[140px] justify-start text-left font-normal")}>
                    <CalendarDays className="mr-2 h-4 w-4" />
                    {format(startDate, "dd.MM.yyyy", { locale: de })}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={startDate}
                    onSelect={(d) => d && setStartDate(d)}
                    defaultMonth={startDate}
                    locale={de}
                  />
                </PopoverContent>
              </Popover>
              {!isAllDay && (
                <Input
                  type="time"
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                  className="w-[110px]"
                />
              )}
            </div>

            {/* End date */}
            <div className="flex items-center gap-2 flex-wrap">
              <Label className="w-16 shrink-0">Ende:</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" size="sm" className={cn("w-[140px] justify-start text-left font-normal")}>
                    <CalendarDays className="mr-2 h-4 w-4" />
                    {endDate ? format(endDate, "dd.MM.yyyy", { locale: de }) : format(startDate, "dd.MM.yyyy", { locale: de })}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={endDate || startDate}
                    onSelect={(d) => d && setEndDate(d)}
                    defaultMonth={endDate || startDate}
                    locale={de}
                  />
                </PopoverContent>
              </Popover>
              {!isAllDay && (
                <Input
                  type="time"
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  className="w-[110px]"
                />
              )}
            </div>
          </div>

          {/* Location */}
          {eventType !== "birthday" && (
            <div className="space-y-2">
              <Label>Ort (optional)</Label>
              <div className="flex gap-2 items-center">
                <LocationAutocomplete
                  className="flex-1"
                  value={location}
                  onChange={(val, result?: LocationResult) => {
                    setLocation(val);
                    if (result) {
                      setLocationLat(result.lat);
                      setLocationLng(result.lng);
                    } else {
                      setLocationLat(undefined);
                      setLocationLng(undefined);
                    }
                  }}
                />
                {location && (
                  <a
                    href={getMapsUrl(location, locationLat, locationLng)}
                    target="_blank"
                    rel="noopener noreferrer"
                    title="Navigation starten"
                    className="shrink-0 flex items-center justify-center h-9 w-9 rounded-md border bg-muted hover:bg-primary/10 hover:text-primary transition-colors"
                  >
                    <Navigation className="h-4 w-4" />
                  </a>
                )}
              </div>
            </div>
          )}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Abbrechen
          </Button>
          <Button onClick={handleSave} disabled={!title.trim()}>
            Speichern
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
