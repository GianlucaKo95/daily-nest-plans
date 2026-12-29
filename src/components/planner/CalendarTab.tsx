import { useEffect, useState } from "react";
import { addDays, addMonths, addWeeks, format, isSameDay, startOfWeek } from "date-fns";
import { de } from "date-fns/locale";
import { Bell, ChevronLeft, ChevronRight, Plus } from "lucide-react";
import type { CalendarEvent, FamilyMember, Updater } from "@/types/planner";
import { useWall } from "@/lib/wall";
import { Button } from "@/components/ui/button";
import { Dialog, DialogBody, DialogContent } from "@/components/ui/dialog";
import type { EventActions } from "@/hooks/useEventActions";
import { useToday } from "@/hooks/useToday";
import { eventOccursOnDate, sortEvents } from "@/lib/eventUtils";
import { CalendarExportImport } from "./CalendarExportImport";
import { MonthView, WeekView } from "./CalendarViews";
import { DayPlan } from "./DayPlan";
import type { EventTarget } from "./EventDialog";
import { Empty, Segmented } from "./parts";
import { PageHeader } from "./Shell";

type ViewMode = "day" | "week" | "month";

const STEP = { day: addDays, week: addWeeks, month: addMonths };

function titleFor(view: ViewMode, date: Date) {
  if (view === "day") return format(date, "EEEE, d. MMMM", { locale: de });
  if (view === "month") return format(date, "MMMM yyyy", { locale: de });
  const from = startOfWeek(date, { weekStartsOn: 1 });
  const to = addDays(from, 6);
  return `${format(from, from.getMonth() === to.getMonth() ? "d." : "d. MMM", { locale: de })} – ${format(to, "d. MMM", { locale: de })}`;
}

export function CalendarTab({ members, events, ownEvents, setEvents, actions, onOpen, showChanges }: {
  members: FamilyMember[]; events: CalendarEvent[]; ownEvents: CalendarEvent[]; setEvents: Updater<CalendarEvent[]>;
  actions: EventActions; onOpen: (target: EventTarget) => void; showChanges: boolean;
}) {
  const today = useToday();
  const [date, setDate] = useState(today);
  const [view, setView] = useState<ViewMode>("day");
  const [changesOpen, setChangesOpen] = useState(false);
  const wall = useWall();
  const { show } = actions.apple;
  useEffect(() => { show(date); }, [show, date]);
  const { changelog, unreadCount, markAllRead, formatEntry } = actions.changelog;

  const shared = {
    members, events, date, onOpen, onUpdate: actions.update,
    onSelectDay: (day: Date) => { setDate(day); setView("day"); },
    onCreate: (day: Date, time?: string) => onOpen({ date: day, time }),
  };

  return (
    <>
      <PageHeader
        title={titleFor(view, date)}
        meta={!isSameDay(date, today) && <button type="button" className="-my-2 py-2 text-sm font-medium text-primary" onClick={() => setDate(today)}>Zurück zu heute</button>}
        aside={
          <>
            {showChanges && (
              <Button variant="ghost" size="icon" className="relative" onClick={() => setChangesOpen(true)}
                aria-label={unreadCount ? `${unreadCount} neue Änderungen` : "Letzte Änderungen"}>
                <Bell />
                {unreadCount > 0 && <span className="absolute right-2 top-2 size-2 rounded-full bg-primary" />}
              </Button>
            )}
            {!wall && <CalendarExportImport events={ownEvents} members={members} onImport={(list) => setEvents((prev) => [...prev, ...list])} />}
          </>
        }
      >
        <div className="flex">
          <Button variant="ghost" size="icon" aria-label="Zurück" className="-ml-2" onClick={() => setDate(STEP[view](date, -1))}><ChevronLeft /></Button>
          <Button variant="ghost" size="icon" aria-label="Weiter" onClick={() => setDate(STEP[view](date, 1))}><ChevronRight /></Button>
        </div>
        <Segmented
          label="Ansicht" value={view} onChange={setView}
          options={[{ value: "day", label: "Tag" }, { value: "week", label: "Woche" }, { value: "month", label: "Monat" }]}
        />
        <Button size="icon" aria-label="Neuer Termin" className="ml-auto lg:ml-0 lg:w-auto lg:px-4" onClick={() => onOpen({ date })}>
          <Plus /><span className="hidden lg:inline">Termin</span>
        </Button>
      </PageHeader>

      <div key={view} className="animate-rise rounded-xl border bg-card p-3 shadow-card lg:p-5">
        {view === "day" && (members.length === 0
          ? <Empty className="p-2">Lege unter Familie zuerst eure Familienmitglieder an</Empty>
          : (
            <DayPlan
              members={members} day={date}
              events={sortEvents(events.filter((e) => eventOccursOnDate(e, date)))}
              onOpen={onOpen} onUpdate={actions.update}
              onCreate={(assignedTo, time) => onOpen({ date, assignedTo, time })}
            />
          ))}
        {view === "week" && <WeekView {...shared} />}
        {view === "month" && <MonthView {...shared} />}
      </div>

      <Dialog open={changesOpen} onOpenChange={(open) => { setChangesOpen(open); if (!open) markAllRead(); }}>
        <DialogContent title="Letzte Änderungen">
          <DialogBody className="divide-y !space-y-0">
            {changelog.length === 0 && <Empty className="pb-4">Seit deinem letzten Besuch hat niemand etwas geändert</Empty>}
            {changelog.map((entry) => {
              const { text, sub } = formatEntry(entry);
              return (
                <div key={entry.id} className="py-3">
                  <p>{text}</p>
                  <p className="text-sm text-muted-foreground">{sub}</p>
                </div>
              );
            })}
          </DialogBody>
        </DialogContent>
      </Dialog>
    </>
  );
}
