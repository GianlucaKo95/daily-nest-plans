import { useEffect, useState } from "react";
import { addDays, addMinutes, differenceInCalendarDays, format, isBefore, isValid, startOfDay } from "date-fns";
import { de } from "date-fns/locale";
import { Navigation } from "lucide-react";
import type { CalendarEvent, FamilyMember, RecurrenceType, ReminderOffset } from "@/types/planner";
import { useWall } from "@/lib/wall";
import { Button } from "@/components/ui/button";
import { Dialog, DialogBody, DialogContent, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { ConfirmDialog } from "@/components/ui/alert-dialog";
import { isHolidayEvent, toLocalDate } from "@/lib/eventUtils";
import { getMapsUrl } from "@/lib/getMapsUrl";
import { generateUUID } from "@/lib/uuid";
import type { EventActions } from "@/hooks/useEventActions";
import { LocationAutocomplete } from "./LocationAutocomplete";
import { Field, Segmented, SwitchRow } from "./parts";
import { PeoplePicker } from "./people";

/** An existing event, or the values a new one starts with. */
export type EventTarget = CalendarEvent | (Partial<CalendarEvent> & { id?: undefined });

const RECURRENCE: { value: RecurrenceType; label: string }[] = [
  { value: "none", label: "Einmalig" }, { value: "daily", label: "Täglich" }, { value: "weekly", label: "Wöchentlich" },
  { value: "monthly", label: "Monatlich" }, { value: "yearly", label: "Jährlich" },
];
const REMINDERS: { value: ReminderOffset; label: string }[] = [
  { value: "none", label: "Keine" }, { value: "5min", label: "5 Minuten vorher" }, { value: "15min", label: "15 Minuten vorher" },
  { value: "30min", label: "30 Minuten vorher" }, { value: "1h", label: "1 Stunde vorher" }, { value: "2h", label: "2 Stunden vorher" },
  { value: "1d", label: "1 Tag vorher" },
];

const isoDay = (d: Date) => format(d, "yyyy-MM-dd");
const longDay = (d: Date) => format(d, "EEEE, d. MMMM yyyy", { locale: de });
const addToTime = (time: string, minutes: number) => {
  const [h, m] = time.split(":").map(Number);
  return format(addMinutes(new Date(2000, 0, 1, h, m), minutes), "HH:mm");
};
const minutesBetween = (a: string, b: string) => {
  const [ah, am] = a.split(":").map(Number);
  const [bh, bm] = b.split(":").map(Number);
  return ((bh * 60 + bm - ah * 60 - am) + 1440) % 1440 || 60;
};
const nextQuarter = () => {
  const now = new Date();
  return format(addMinutes(now, 15 - (now.getMinutes() % 15)), "HH:mm");
};

interface Draft {
  title: string; birthday: boolean; birthYear: string; people: string[]; allDay: boolean;
  start: Date; end: Date; time: string; endTime: string; recurrence: RecurrenceType; reminder: ReminderOffset;
  location: string; lat?: number; lng?: number; isPrivate: boolean; calendar?: string;
}

function toDraft(e: EventTarget): Draft {
  const start = startOfDay(e.date ? toLocalDate(e.date) : new Date());
  const time = e.time ?? nextQuarter();
  const endTime = e.endTime ?? addToTime(time, 60);
  const overnight = !e.isAllDay && !!e.endTime && e.endTime < time;
  return {
    title: e.title ?? "", birthday: e.eventType === "birthday", birthYear: e.birthYear ? String(e.birthYear) : "",
    people: e.assignedTo ?? [], allDay: e.isAllDay ?? false, start,
    end: e.endDate ? startOfDay(toLocalDate(e.endDate)) : overnight ? addDays(start, 1) : start,
    time, endTime, recurrence: e.recurrence ?? "none", reminder: e.reminder ?? "none",
    location: e.location ?? "", lat: e.locationLat, lng: e.locationLng, isPrivate: e.isPrivate ?? false, calendar: e.apple?.calendar,
  };
}

function toEvent(d: Draft, original: EventTarget): CalendarEvent {
  const base = { ...original, id: original.id ?? generateUUID(), title: d.title.trim(), date: d.start } as CalendarEvent;
  if (d.birthday) {
    const year = parseInt(d.birthYear);
    const birthYear = year >= 1900 ? year : undefined;
    // Keeps everything Apple knows besides
    if (original.apple) return { ...base, birthYear, assignedTo: d.people };
    return {
      ...base, eventType: "birthday", birthYear, recurrence: "yearly", isAllDay: true,
      assignedTo: d.people, endDate: undefined, time: undefined, endTime: undefined, reminder: undefined, location: undefined, isPrivate: undefined,
    };
  }
  let end = isBefore(d.end, d.start) ? d.start : d.end;
  if (!d.allDay && end.getTime() === d.start.getTime() && d.endTime <= d.time) end = addDays(end, 1);
  return {
    ...base, eventType: "default", birthYear: undefined, assignedTo: d.people, isAllDay: d.allDay,
    endDate: end.getTime() === d.start.getTime() ? undefined : end,
    time: d.allDay ? undefined : d.time, endTime: d.allDay ? undefined : d.endTime,
    recurrence: d.recurrence, reminder: d.allDay || d.reminder === "none" ? undefined : d.reminder,
    location: d.location.trim() || undefined, locationLat: d.lat, locationLng: d.lng, isPrivate: d.isPrivate || undefined,
    apple: original.apple ?? (d.calendar ? { ref: "", calendar: d.calendar } : undefined),
  };
}

export function EventDialog({ target, members, myMemberId, actions, onClose }: {
  target: EventTarget | null; members: FamilyMember[]; myMemberId: string | null; actions: EventActions; onClose: () => void;
}) {
  // Keeps the content while the dialog fades out
  const [shown, setShown] = useState(target);
  const [draft, setDraft] = useState<Draft>(() => toDraft({}));
  const [confirming, setConfirming] = useState(false);

  useEffect(() => {
    if (!target) return;
    setShown(target);
    setDraft(toDraft(target));
  }, [target]);

  const set = (patch: Partial<Draft>) => setDraft((d) => ({ ...d, ...patch }));
  const existing = shown?.id ? (shown as CalendarEvent) : null;
  const { apple } = actions;
  const wall = useWall(); // a kiosk would not find its way back from the map
  const inApple = existing ? existing.source === "apple" : apple.enabled;
  const isSeries = !!existing?.apple?.series;
  const calendars = apple.status?.calendars.filter((c) => !c.hidden) ?? [];

  if (existing && isHolidayEvent(existing)) {
    const start = toLocalDate(existing.date);
    return (
      <Dialog open={!!target} onOpenChange={(o) => !o && onClose()}>
        <DialogContent title={existing.title} className="sm:max-w-sm">
          <DialogBody className="space-y-2 pb-[max(20px,env(safe-area-inset-bottom))]">
            <p>
              {longDay(start)}
              {existing.endDate && <> bis {longDay(toLocalDate(existing.endDate))}</>}
            </p>
            <p className="text-sm text-muted-foreground">
              Kommt aus Feiertage und Ferien und lässt sich dort unter Familie ein- und ausschalten.
            </p>
          </DialogBody>
        </DialogContent>
      </Dialog>
    );
  }

  const save = () => {
    if (!draft.title.trim() || !shown) return;
    const event = toEvent(draft, shown);
    if (existing) actions.update(event);
    else actions.create(event);
    onClose();
  };

  const pickStart = (value: string) => {
    const start = toLocalDate(value);
    if (!isValid(start)) return;
    set({ start, end: addDays(start, Math.max(0, differenceInCalendarDays(draft.end, draft.start))) });
  };
  const pickEnd = (value: string) => {
    const end = toLocalDate(value);
    if (isValid(end)) set({ end });
  };

  const canLeaveInTime = !!draft.location.trim() && localStorage.getItem("family-planner-location-enabled") === "true";

  return (
    <>
      <Dialog open={!!target} onOpenChange={(o) => !o && onClose()}>
        <DialogContent title={!existing ? "Neuer Termin" : draft.birthday ? "Geburtstag bearbeiten" : "Termin bearbeiten"}>
          <form className="contents" onSubmit={(e) => { e.preventDefault(); save(); }}>
            <DialogBody>
              {!(existing && inApple) && <Segmented
                label="Art"
                value={draft.birthday ? "birthday" : "default"}
                onChange={(v) => set({ birthday: v === "birthday" })}
                options={[{ value: "default", label: "Termin" }, { value: "birthday", label: "Geburtstag" }]}
              />}
              <Field label={draft.birthday ? "Wer hat Geburtstag?" : "Was steht an?"}>
                {(id) => (
                  <Input id={id} value={draft.title} autoFocus={!existing} enterKeyHint="done"
                    placeholder={draft.birthday ? "Oma Inge" : "Zahnarzt"} onChange={(e) => set({ title: e.target.value })} />
                )}
              </Field>

              <div className="space-y-1.5">
                <Label>Für wen?</Label>
                <PeoplePicker members={members} value={draft.people} onChange={(people) => set({ people })} />
              </div>

              {draft.birthday ? (
                <div className="grid grid-cols-2 gap-3">
                  {isSeries ? <p className="self-end pb-2.5 text-soft">{format(draft.start, "d. MMMM", { locale: de })}</p> : <Field label="Datum">
                    {(id) => <Input id={id} type="date" value={isoDay(draft.start)} onChange={(e) => pickStart(e.target.value)} />}
                  </Field>}
                  <Field label="Geburtsjahr">
                    {(id) => (
                      <Input id={id} inputMode="numeric" maxLength={4} placeholder="Für das Alter" value={draft.birthYear}
                        onChange={(e) => set({ birthYear: e.target.value.replace(/\D/g, "") })} />
                    )}
                  </Field>
                </div>
              ) : (
                <>
                  {isSeries && (
                    <p className="text-soft">
                      {[longDay(draft.start), draft.allDay ? null : `${draft.time} bis ${draft.endTime}`].filter(Boolean).join(", ")}. Dieser Termin
                      wiederholt sich. Personen und Änderungen gelten für die ganze Serie, Tag und Uhrzeit änderst du in der Kalender-App.
                    </p>
                  )}
                  {!isSeries && <SwitchRow label="Ganztägig" checked={draft.allDay} onChange={(allDay) => set({ allDay })} />}
                  {!isSeries && <div className="space-y-3">
                    <div className="grid grid-cols-[1fr_112px] items-end gap-2">
                      <Field label="Beginn" className={draft.allDay ? "col-span-2" : undefined}>
                        {(id) => <Input id={id} type="date" value={isoDay(draft.start)} onChange={(e) => pickStart(e.target.value)} />}
                      </Field>
                      {!draft.allDay && (
                        <Input type="time" aria-label="Uhrzeit Beginn" required value={draft.time}
                          onChange={(e) => e.target.value && set({
                            time: e.target.value,
                            endTime: addToTime(e.target.value, minutesBetween(draft.time, draft.endTime)),
                          })} />
                      )}
                    </div>
                    <div className="grid grid-cols-[1fr_112px] items-end gap-2">
                      <Field label="Ende" className={draft.allDay ? "col-span-2" : undefined}>
                        {(id) => (
                          <Input id={id} type="date" min={isoDay(draft.start)} value={isoDay(draft.end)} onChange={(e) => pickEnd(e.target.value)} />
                        )}
                      </Field>
                      {!draft.allDay && (
                        <Input type="time" aria-label="Uhrzeit Ende" required value={draft.endTime}
                          onChange={(e) => e.target.value && set({ endTime: e.target.value })} />
                      )}
                    </div>
                  </div>}

                  <div className="grid grid-cols-2 gap-3 empty:hidden">
                    {!(existing && inApple) && <Field label="Wiederholung" className={draft.allDay ? "col-span-2" : undefined}>
                      {(id) => <Select id={id} value={draft.recurrence} onValueChange={(recurrence) => set({ recurrence })} options={RECURRENCE} />}
                    </Field>}
                    {!draft.allDay && (
                      <Field label="Erinnerung" className={existing && inApple ? "col-span-2" : undefined}>
                        {(id) => (
                          <Select id={id} value={draft.reminder} onValueChange={(reminder) => set({ reminder })}
                            options={(canLeaveInTime && !inApple) || draft.reminder === "departure"
                              ? [...REMINDERS, { value: "departure", label: "Wenn es Zeit ist loszufahren" }] : REMINDERS} />
                        )}
                      </Field>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <Label>Ort</Label>
                    <div className="flex gap-2">
                      <LocationAutocomplete
                        className="flex-1"
                        value={draft.location}
                        onChange={(location, place) => set({ location, lat: place?.lat, lng: place?.lng })}
                      />
                      {draft.location.trim() && !wall && (
                        <Button asChild variant="outline" size="icon">
                          <a href={getMapsUrl(draft.location, draft.lat, draft.lng)} target="_blank" rel="noopener noreferrer" aria-label="Route öffnen">
                            <Navigation />
                          </a>
                        </Button>
                      )}
                    </div>
                  </div>

                  {!existing && inApple && calendars.length > 1 && (
                    <Field label="Kalender">
                      {(id) => (
                        <Select id={id} value={draft.calendar ?? apple.status?.target} onValueChange={(calendar) => set({ calendar })}
                          options={calendars.map((c) => ({ value: c.url, label: c.name }))} />
                      )}
                    </Field>
                  )}
                  <SwitchRow
                    label="Privat"
                    hint={myMemberId ? (inApple ? "Im Familienplaner sehen ihn nur die ausgewählten Personen" : "Nur die ausgewählten Personen sehen den Termin") : "Geht, sobald du unter Familie, Teilen ausgewählt hast, wer du bist"}
                    checked={draft.isPrivate} disabled={!myMemberId}
                    // Without yourself among the people the event would vanish for you too
                    onChange={(isPrivate) => set({ isPrivate, people: isPrivate ? [...new Set([...draft.people, myMemberId!])] : draft.people })}
                  />
                </>
              )}
            </DialogBody>
            <DialogFooter>
              {existing && (
                <Button variant="danger" className="-ml-3 mr-auto" onClick={() => setConfirming(true)}>Löschen</Button>
              )}
              <Button variant="outline" onClick={onClose}>Abbrechen</Button>
              <Button type="submit" disabled={!draft.title.trim()}>{existing ? "Speichern" : "Eintragen"}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title={draft.birthday ? "Geburtstag löschen?" : "Termin löschen?"}
        action={isSeries ? "Ganze Serie" : undefined}
        alternative={isSeries && existing?.apple?.occurrence
          ? { label: "Nur dieser Tag", onSelect: () => { actions.remove(existing.id, true); onClose(); } } : undefined}
        description={isSeries ? `„${existing?.title}“ wiederholt sich im Apple-Kalender.` : existing && existing.recurrence !== "none"
          ? `„${existing.title}“ wird mit allen Wiederholungen gelöscht.`
          : `„${existing?.title}“ wird für die ganze Familie gelöscht.`}
        onConfirm={() => { if (existing) actions.remove(existing.id); onClose(); }}
      />
    </>
  );
}
