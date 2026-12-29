import { useState } from "react";
import { addDays, addYears, format, isBefore, isSameDay, startOfDay } from "date-fns";
import type { AppleCalendarInfo, AppleEvent, AppleStatus } from "@/types/apple";
import type { CalendarEvent, FamilyMember, Updater } from "@/types/planner";
import type { AppleCalendar } from "@/hooks/useAppleCalendar";
import { toast } from "@/hooks/use-toast";
import { api, messageOf } from "@/lib/api";
import { birthdayCalendar, fromApple, toApple } from "@/lib/appleEvents";
import { samePerson } from "@/lib/birthdays";
import { isHolidayEvent, toLocalDate } from "@/lib/eventUtils";
import { supabase } from "@/lib/supabase";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/alert-dialog";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Field, Section } from "./parts";
import { PeoplePicker } from "./people";

/** Own events that would be better off in the Apple calendar: upcoming ones and series. */
export const transferable = (events: CalendarEvent[], birthdays: boolean) => events.filter((e) =>
  (!e.source || e.source === "manual") && (birthdays || e.eventType !== "birthday") && !isHolidayEvent(e) &&
  !(e.title === "Schule" && e.recurrence === "weekly") && // belongs to the timetable
  (e.recurrence !== "none" || !isBefore(toLocalDate(e.endDate ?? e.date), startOfDay(new Date())))
);

export function AppleCard({ familyId, user, apple, members, events, setEvents, onChange }: {
  familyId: string; user: string | null; apple: AppleCalendar; members: FamilyMember[];
  events: CalendarEvent[]; setEvents: Updater<CalendarEvent[]>; onChange: () => Promise<void>;
}) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [leaving, setLeaving] = useState(false);
  const [moving, setMoving] = useState(false);

  /** An older subscription to iCloud would show every event a second time. */
  const dropOldCopies = async () => {
    const { data } = await supabase!.from("caldav_config").select("server_url").eq("family_id", familyId).maybeSingle();
    if (!/icloud\.com/i.test(data?.server_url ?? "")) return;
    await supabase!.from("caldav_config").update({ enabled: false }).eq("family_id", familyId);
    setEvents((prev) => prev.filter((e) => e.source !== "caldav"));
  };

  const connect = async () => {
    setBusy("Wird verbunden");
    setError(null);
    try {
      await api(familyId, "POST", "/apple/connect", { user: email, password });
      setPassword("");
      await dropOldCopies();
      await onChange();
    } catch (e) {
      setError(messageOf(e));
    }
    setBusy(null);
  };

  if (!user) {
    return (
      <Section title="Apple-Kalender">
        <form onSubmit={(e) => { e.preventDefault(); connect(); }} className="space-y-4">
          <p className="text-soft">Zeigt die Termine aus iCloud und trägt neue dort ein. Auf dem iPhone sind sie dann sofort im normalen Kalender.</p>
          <Field label="Apple-ID">{(id) => <Input id={id} type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} />}</Field>
          <Field label="App-spezifisches Passwort">
            {(id) => <Input id={id} type="password" autoComplete="off" placeholder="xxxx-xxxx-xxxx-xxxx" value={password} onChange={(e) => setPassword(e.target.value)} />}
          </Field>
          <p className="text-sm text-muted-foreground">
            Das normale Passwort geht hier nicht. Unter{" "}
            <a href="https://account.apple.com" target="_blank" rel="noopener noreferrer" className="text-primary underline underline-offset-2">account.apple.com</a>
            {" "}legst du bei „Anmeldung und Sicherheit“ eines nur für den Familienplaner an. Es bleibt auf eurem Server.
          </p>
          {error && <p className="text-destructive">{error}</p>}
          <Button type="submit" disabled={!!busy || !email.trim() || !password.trim()}>{busy ?? "Verbinden"}</Button>
        </form>
      </Section>
    );
  }

  const status = apple.status;
  const save = async (calendars: AppleCalendarInfo[], target = status?.target) => {
    setError(null);
    try {
      await api<AppleStatus>(familyId, "PUT", "/apple", {
        target, calendars: Object.fromEntries(calendars.map((c) => [c.url, { people: c.people, hidden: c.hidden, birthdays: c.birthdays }])),
      });
    } catch (e) {
      setError(messageOf(e));
    }
    await apple.load();
  };
  const change = (url: string, patch: Partial<AppleCalendarInfo>) =>
    status && save(status.calendars.map((c) => (c.url === url ? { ...c, ...patch } : c)));

  const forBirthdays = birthdayCalendar(status);
  const open = transferable(events, !!forBirthdays);
  const move = async () => {
    if (!status) return;
    // A whole year, so that every birthday and series turns up once
    const today = startOfDay(new Date());
    const from = open.reduce((min, e) => (e.recurrence === "none" && isBefore(toLocalDate(e.date), min) ? toLocalDate(e.date) : min), today);
    let there: CalendarEvent[];
    setBusy("Wird verglichen");
    try {
      const query = `from=${format(from, "yyyy-MM-dd")}&to=${format(addDays(addYears(today, 1), 1), "yyyy-MM-dd")}`;
      const { events: found } = await api<{ events: AppleEvent[] }>(familyId, "GET", `/apple/events?${query}`);
      there = found.map((e) => fromApple(e, status.calendars));
    } catch (e) {
      setBusy(null);
      return setError(messageOf(e));
    }
    const isThere = (e: CalendarEvent) => there.some((a) =>
      a.eventType !== "birthday" && a.title === e.title && (a.time ?? "") === (e.isAllDay ? "" : e.time ?? "") &&
      (e.recurrence !== "none" ? a.apple?.series : isSameDay(a.date, toLocalDate(e.date))));
    const sameBirthday = (e: CalendarEvent) => there.find((a) =>
      a.eventType === "birthday" && format(a.date, "MM-dd") === format(toLocalDate(e.date), "MM-dd") && samePerson(a.title, e.title));
    let done = 0;
    for (const e of open) {
      setBusy(`${done + 1} von ${open.length}`);
      try {
        if (e.eventType === "birthday") {
          const known = sameBirthday(e);
          if (!known) {
            await api(familyId, "POST", "/apple/events", { ...toApple(e), calendar: forBirthdays!.url });
          } else if ((e.birthYear && !known.birthYear) || (e.assignedTo.length && !known.assignedTo.length)) {
            await api(familyId, "PATCH", "/apple/events", {
              ref: known.apple!.ref, ...(e.birthYear && !known.birthYear && { birthYear: e.birthYear }),
              ...(e.assignedTo.length && !known.assignedTo.length && { people: e.assignedTo }),
            });
          }
        } else if (!isThere(e)) await api(familyId, "POST", "/apple/events", toApple(e));
        setEvents((prev) => prev.filter((x) => x.id !== e.id)); // only once it is safe in iCloud
        done++;
      } catch (err) {
        setError(`${messageOf(err)}. ${open.length - done} Termine sind noch hier.`);
        break;
      }
    }
    setBusy(null);
    await apple.load();
    if (done) toast({ title: done === 1 ? "1 Termin ist jetzt im Apple-Kalender" : `${done} Termine sind jetzt im Apple-Kalender` });
  };

  return (
    <Section title="Apple-Kalender" action={<Button variant="ghost" size="sm" onClick={() => setLeaving(true)}>Trennen</Button>}>
      <div className="space-y-5">
        <p className="-mt-1 truncate text-soft">{user}</p>
        {(error ?? apple.error) && <p className="text-destructive">{error ?? apple.error}</p>}
        {status && (
          <>
            <Field label="Neue Termine kommen in">
              {(id) => (
                <Select id={id} value={status.target} onValueChange={(target) => save(status.calendars, target)}
                  options={status.calendars.map((c) => ({ value: c.url, label: c.name }))} />
              )}
            </Field>
            <ul className="divide-y border-t">
              {status.calendars.map((c) => (
                <li key={c.url} className="space-y-3 py-4 last:pb-0">
                  <label className="flex cursor-pointer items-center gap-3">
                    <span className="size-3 rounded-full" style={{ backgroundColor: c.color ?? "rgb(var(--muted-foreground))" }} />
                    <span className="min-w-0 flex-1 truncate">{c.name}</span>
                    <Switch aria-label={`${c.name} anzeigen`} checked={!c.hidden} onCheckedChange={(v) => change(c.url, { hidden: !v })} />
                  </label>
                  {!c.hidden && (
                    <label className="flex cursor-pointer items-center gap-3">
                      <span className="flex-1 text-soft">Enthält Geburtstage</span>
                      <Switch aria-label={`${c.name} enthält Geburtstage`} checked={c.birthdays} onCheckedChange={(birthdays) => change(c.url, { birthdays })} />
                    </label>
                  )}
                  {!c.hidden && (
                    <div className="space-y-1.5">
                      <p className="text-sm text-muted-foreground">Gehört zu, wenn im Termin nichts anderes steht</p>
                      <PeoplePicker members={members} value={c.people} onChange={(people) => change(c.url, { people })} />
                    </div>
                  )}
                </li>
              ))}
            </ul>
            {open.length > 0 && (
              <div className="space-y-3 border-t pt-4">
                <p className="text-soft">{open.length === 1 ? "1 kommender Termin steht" : `${open.length} kommende Termine und Serien stehen`} bisher nur im Familienplaner.</p>
                <Button variant="outline" disabled={!!busy} onClick={() => setMoving(true)}>{busy ?? "Nach Apple übertragen"}</Button>
              </div>
            )}
          </>
        )}
      </div>

      <ConfirmDialog
        open={moving} onOpenChange={setMoving} title="Termine übertragen?" action="Übertragen" harmless
        description={`${open.length === 1 ? "Der Termin wird" : `${open.length} Einträge werden`} in „${status?.calendars.find((c) => c.url === status.target)?.name}“ angelegt und danach hier entfernt. ${forBirthdays ? `Geburtstage kommen in „${forBirthdays.name}“, soweit sie dort noch fehlen. Stundenpläne bleiben` : "Geburtstage und Stundenpläne bleiben"} im Familienplaner.`}
        onConfirm={move}
      />
      <ConfirmDialog
        open={leaving} onOpenChange={setLeaving} title="Apple-Kalender trennen?" action="Trennen"
        description="Die Termine bleiben in iCloud, sind hier aber für die ganze Familie nicht mehr zu sehen."
        onConfirm={async () => {
          try { await api(familyId, "DELETE", "/apple"); } catch (e) { setError(messageOf(e)); }
          await onChange();
        }}
      />
    </Section>
  );
}
