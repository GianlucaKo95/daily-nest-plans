import { useState } from "react";
import { format } from "date-fns";
import { Plus, X } from "lucide-react";
import type { ChildTask, FamilyMember, Reward, RewardRedemption, Routine, RoutineTime, StarHistory, Updater } from "@/types/planner";
import { cn } from "@/lib/utils";
import { generateUUID } from "@/lib/uuid";
import { bankTaskStars } from "@/lib/stars";
import { useToday } from "@/hooks/useToday";
import { Button } from "@/components/ui/button";
import { Dialog, DialogBody, DialogContent, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { AddRow, Empty, Field, Section, Segmented, Tick } from "./parts";
import { Avatar, PersonSelect, wash } from "./people";
import { Rewards } from "./Rewards";
import { RoutineChecklist } from "./RoutineChecklist";
import { PageHeader } from "./Shell";
import type { StarData } from "./StickerCard";

const TEMPLATES: Record<RoutineTime, string[]> = {
  morning: [
    "Zähne putzen", "Anziehen", "Frühstücken", "Schultasche packen", "Bett machen", "Haare kämmen",
    "Gesicht waschen", "Frühstück abräumen", "Jacke anziehen", "Schuhe anziehen", "Vitamintablette nehmen",
  ],
  evening: [
    "Zähne putzen", "Schlafanzug anziehen", "Schultasche für morgen packen", "Zimmer aufräumen", "Buch lesen",
    "Gute Nacht sagen", "Duschen", "Hausaufgaben erledigt?", "Trinkflasche befüllen", "Wecker stellen", "Handy weglegen",
  ],
};

type View = "routines" | "tasks" | "rewards";

interface RoutinesTabProps {
  members: FamilyMember[]; stars: StarData;
  setRoutines: Updater<Routine[]>; setTasks: Updater<ChildTask[]>; setHistory: Updater<StarHistory[]>;
  setRewards: Updater<Reward[]>; setRedemptions: Updater<RewardRedemption[]>;
}

export function RoutinesTab({ members, stars, setRoutines, setTasks, setHistory, setRewards, setRedemptions }: RoutinesTabProps) {
  const children = members.filter((m) => m.isChild);
  const [chosen, setView] = useState<View>("routines");
  const view: View = children.length > 0 ? chosen : "tasks";

  return (
    <>
      <PageHeader title="Aufgaben">
        {children.length > 0 && (
          <Segmented
            label="Bereich" value={view} onChange={setView} className="w-full lg:w-auto"
            options={[{ value: "routines", label: "Routinen" }, { value: "tasks", label: "Einmalig" }, { value: "rewards", label: "Belohnungen" }]}
          />
        )}
      </PageHeader>
      <div key={view} className="animate-rise">
        {view === "routines" && <Routines items={stars.routines} setRoutines={setRoutines} kids={children} />}
        {view === "tasks" && <Tasks members={members} tasks={stars.tasks} setTasks={setTasks} setHistory={setHistory} />}
        {view === "rewards" && <Rewards kids={children} data={stars} setRewards={setRewards} setRedemptions={setRedemptions} />}
      </div>
    </>
  );
}

function Routines({ items, setRoutines, kids }: { items: Routine[]; setRoutines: Updater<Routine[]>; kids: FamilyMember[] }) {
  const [time, setTime] = useState<RoutineTime>(() => (new Date().getHours() < 14 ? "morning" : "evening"));
  const [adding, setAdding] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [editing, setEditing] = useState<Routine | null>(null);
  const [open, setOpen] = useState(false);

  const list = items.filter((r) => r.routineTime === time);
  const orphans = list.filter((r) => !kids.some((c) => c.id === r.assignedTo));
  const toggle = (id: string) => setRoutines((prev) => prev.map((r) => (r.id === id ? { ...r, completed: !r.completed } : r)));
  const edit = (r: Routine) => { setEditing(r); setOpen(true); };
  const add = (name: string, childId: string) => {
    setRoutines((prev) => [...prev, {
      id: generateUUID(), title: name.trim(), completed: false, createdAt: new Date(), assignedTo: childId, routineTime: time,
    }]);
    setTitle("");
  };

  return (
    <div className="space-y-4">
      <Segmented
        label="Tageszeit" value={time} onChange={(t) => { setTime(t); setAdding(null); }} className="lg:w-60"
        options={[{ value: "morning", label: "Morgens" }, { value: "evening", label: "Abends" }]}
      />
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {kids.map((child) => {
          const own = list.filter((r) => r.assignedTo === child.id);
          const done = own.filter((r) => r.completed).length;
          const ideas = TEMPLATES[time].filter((t) => !own.some((r) => r.title.toLowerCase() === t.toLowerCase())).slice(0, 6);
          return (
            <Section
              key={child.id} title={child.name} meta={own.length ? `${done} von ${own.length}` : undefined}
              action={<span className="pr-2"><Avatar member={child} /></span>}
            >
              {own.length === 0 && adding !== child.id && <Empty className="pb-2">Noch keine Routine für {time === "morning" ? "den Morgen" : "den Abend"}</Empty>}
              <RoutineChecklist routines={own} onToggle={toggle} onEdit={edit} />
              {adding === child.id ? (
                <div className="space-y-3 pt-2">
                  <AddRow placeholder="Neue Routine" value={title} onChange={setTitle} onAdd={() => add(title, child.id)} />
                  <div className="flex flex-wrap gap-2">
                    {ideas.map((t) => (
                      <button key={t} type="button" onClick={() => add(t, child.id)} className="h-9 rounded-lg bg-muted px-3 text-sm text-soft transition-colors hover:text-foreground">
                        {t}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <Button variant="ghost" size="sm" className="-ml-3 mt-1" onClick={() => { setAdding(child.id); setTitle(""); }}>
                  <Plus />Hinzufügen
                </Button>
              )}
            </Section>
          );
        })}
        {orphans.length > 0 && (
          <Section title="Ohne Kind"><RoutineChecklist routines={orphans} onToggle={toggle} onEdit={edit} /></Section>
        )}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent title="Routine bearbeiten" className="sm:max-w-md">
          {editing && (
            <>
              <DialogBody>
                <Field label="Name">{(id) => <Input id={id} value={editing.title} onChange={(e) => setEditing({ ...editing, title: e.target.value })} />}</Field>
                <Field label="Kind">
                  {(id) => <PersonSelect id={id} members={kids} value={editing.assignedTo} onChange={(assignedTo) => setEditing({ ...editing, assignedTo })} />}
                </Field>
                <Segmented
                  label="Tageszeit" value={editing.routineTime} onChange={(routineTime) => setEditing({ ...editing, routineTime })}
                  options={[{ value: "morning", label: "Morgens" }, { value: "evening", label: "Abends" }]}
                />
              </DialogBody>
              <DialogFooter>
                <Button variant="danger" className="-ml-3 mr-auto" onClick={() => { setRoutines((p) => p.filter((r) => r.id !== editing.id)); setOpen(false); }}>Löschen</Button>
                <Button variant="outline" onClick={() => setOpen(false)}>Abbrechen</Button>
                <Button disabled={!editing.title.trim()} onClick={() => {
                  setRoutines((p) => p.map((r) => (r.id === editing.id ? { ...editing, completed: r.completed, title: editing.title.trim() } : r)));
                  setOpen(false);
                }}>Speichern</Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Tasks({ members, tasks, setTasks, setHistory }: {
  members: FamilyMember[]; tasks: ChildTask[]; setTasks: Updater<ChildTask[]>; setHistory: Updater<StarHistory[]>;
}) {
  const today = useToday();
  const [title, setTitle] = useState("");
  const [person, setPerson] = useState<string | undefined>();

  const add = () => {
    setTasks((prev) => [{
      id: generateUUID(), title: title.trim(), completed: false, createdAt: new Date(), assignedTo: person,
      earnsStar: members.find((m) => m.id === person)?.isChild ?? false,
    }, ...prev]);
    setTitle("");
  };
  /** Finished tasks may go, the stars they earned stay. */
  const remove = (gone: ChildTask[]) => {
    setHistory((prev) => bankTaskStars(prev, format(today, "yyyy-MM-dd"), gone));
    setTasks((prev) => prev.filter((t) => !gone.some((g) => g.id === t.id)));
  };
  const toggle = (id: string) => setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t)));

  const open = tasks.filter((t) => !t.completed);
  const done = tasks.filter((t) => t.completed);

  const row = (t: ChildTask) => {
    const who = members.find((m) => m.id === t.assignedTo);
    return (
      <li key={t.id} className="flex items-center">
        <button type="button" role="checkbox" aria-checked={t.completed} onClick={() => toggle(t.id)} className="flex min-h-12 min-w-0 flex-1 items-center gap-3 text-left">
          <Tick done={t.completed} />
          <span className={cn("min-w-0 flex-1", t.completed && "text-muted-foreground line-through")}>{t.title}</span>
          {who && <Avatar member={who} size="sm" />}
        </button>
        <button
          type="button" aria-label={`${t.title} löschen`} onClick={() => remove([t])}
          className="-mr-2 ml-1 flex size-10 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-line/5 hover:text-foreground"
        >
          <X className="!size-4" />
        </button>
      </li>
    );
  };

  return (
    <div className="grid gap-4 lg:grid-cols-2 lg:items-start">
      <Section>
        <AddRow placeholder="Neue Aufgabe" value={title} onChange={setTitle} onAdd={add} />
        {title.trim() && <PersonChips members={members} value={person} onChange={setPerson} />}
        {open.length === 0
          ? <Empty className="pt-4">Gerade ist nichts offen</Empty>
          : <ul className="-mb-2 pt-2">{open.map(row)}</ul>}
      </Section>
      {done.length > 0 && (
        <Section title="Erledigt" meta={done.length} action={<Button variant="ghost" size="sm" onClick={() => remove(done)}>Aufräumen</Button>}>
          <ul className="-mb-2">{done.map(row)}</ul>
        </Section>
      )}
    </div>
  );
}

/** Pick one person for a new entry, or nobody. */
export function PersonChips({ members, value, onChange }: {
  members: FamilyMember[]; value?: string; onChange: (id: string | undefined) => void;
}) {
  return (
    <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pt-3" role="group" aria-label="Für wen?">
      {members.map((m) => (
        <button
          key={m.id} type="button" aria-pressed={value === m.id} onClick={() => onChange(value === m.id ? undefined : m.id)}
          className={cn("flex h-9 shrink-0 items-center gap-2 rounded-lg border pl-1.5 pr-3 text-sm", value === m.id ? "border-transparent font-medium" : "border-line/15 text-soft")}
          style={value === m.id ? { backgroundColor: wash(m.color, 20), boxShadow: `inset 0 0 0 1.5px ${m.color}` } : undefined}
        >
          <Avatar member={m} size="sm" />{m.name}
        </button>
      ))}
    </div>
  );
}
