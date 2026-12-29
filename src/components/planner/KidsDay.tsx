import { useEffect, useRef, useState } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { addDays } from "date-fns";
import { Check, Moon, Square, Sun, Volume2, X } from "lucide-react";
import type { CalendarEvent, FamilyMember, MealPlan, Routine, Updater } from "@/types/planner";
import { cn } from "@/lib/utils";
import { kidsDay, pictureFor, story, wordsOf, type KidsItem } from "@/lib/kidsDay";
import { useSpeech } from "@/hooks/useSpeech";
import { useNow, useToday } from "@/hooks/useToday";
import { Avatar, wash } from "./people";
import { StarSticker } from "./StarSticker";

interface KidsDayProps {
  members: FamilyMember[]; events: CalendarEvent[]; meals: MealPlan[];
  routines: Routine[]; setRoutines: Updater<Routine[]>;
}

/** The faces of the children. Whoever cannot read yet touches their own and hears what is on today. */
export function KidsButtons(props: KidsDayProps) {
  const [child, setChild] = useState<FamilyMember | null>(null);
  const children = props.members.filter((m) => m.isChild);
  if (children.length === 0) return null;
  return (
    <>
      <div className="mt-3 flex gap-3">
        {children.map((c) => (
          <button key={c.id} type="button" aria-label={`Der Tag von ${c.name}`} onClick={() => setChild(c)} className="relative rounded-full transition-transform active:scale-95">
            <Avatar member={c} className="size-14 text-xl" />
            <span className="absolute -bottom-0.5 -right-1 flex size-7 items-center justify-center rounded-full border bg-card shadow-card"><Volume2 className="!size-4 text-primary" /></span>
          </button>
        ))}
      </div>
      <DialogPrimitive.Root open={!!child} onOpenChange={(o) => !o && setChild(null)}>
        <DialogPrimitive.Portal>
          <DialogPrimitive.Content aria-describedby={undefined} className="fixed inset-0 z-50 overflow-y-auto bg-background outline-none">
            {child && <KidsDay {...props} child={child} />}
          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>
    </>
  );
}

function KidsDay({ child, members, events, meals, routines, setRoutines }: KidsDayProps & { child: FamilyMember }) {
  const now = useNow();
  const today = useToday();
  const [tomorrow, setTomorrow] = useState(false);
  const { can, known, at, say, stop } = useSpeech();

  const itemsOn = (next: boolean) => kidsDay(child, next ? addDays(today, 1) : today, events, meals, members);
  const read = (next: boolean) => say(story(child, next ? addDays(today, 1) : today, itemsOn(next), next ? null : new Date()));
  const items = itemsOn(tomorrow);

  // The touch on the face already asked for it. The list of voices may come a moment later
  const begin = useRef(() => read(false));
  begin.current = () => read(false);
  const begun = useRef(false);
  useEffect(() => {
    if (!can || begun.current) return;
    begun.current = true;
    begin.current();
  }, [can]);

  const hour = now.getHours() + now.getMinutes() / 60;
  const next = tomorrow ? undefined : items.find((i) => i.to !== undefined && i.to > hour);
  const time = now.getHours() < 14 ? "morning" : "evening";
  const todo = tomorrow ? [] : routines.filter((r) => r.assignedTo === child.id && r.routineTime === time);
  const toggle = (r: Routine) => {
    setRoutines((prev) => prev.map((x) => (x.id === r.id ? { ...x, completed: !x.completed } : x)));
    say([{ text: r.completed ? `${wordsOf(r.title)}.` : `${wordsOf(r.title)}. Super gemacht!` }]);
  };

  return (
    <div className="mx-auto flex min-h-full max-w-[60rem] flex-col gap-6 px-5 pb-8 pt-6">
      <header className="flex items-center gap-5">
        <Avatar member={child} className="size-28 text-4xl" />
        <DialogPrimitive.Title className="min-w-0 flex-1 truncate text-[2.75rem] leading-tight">{child.name}</DialogPrimitive.Title>
        {can && (
          <button
            type="button" aria-label={at ? "Stopp" : "Vorlesen"} onClick={() => (at ? stop() : read(tomorrow))}
            className="flex size-20 items-center justify-center rounded-full bg-primary text-primary-foreground transition-transform active:scale-95"
          >
            {at ? <Square className="!size-8 fill-current" /> : <Volume2 className="!size-10" />}
          </button>
        )}
        <DialogPrimitive.Close aria-label="Schließen" className="flex size-20 items-center justify-center rounded-full border bg-card transition-transform active:scale-95">
          <X className="!size-10" />
        </DialogPrimitive.Close>
      </header>

      <div role="radiogroup" aria-label="Tag" className="grid grid-cols-2 gap-4">
        {[{ value: false, label: "Heute", Icon: Sun }, { value: true, label: "Morgen", Icon: Moon }].map(({ value, label, Icon }) => (
          <button
            key={label} type="button" role="radio" aria-checked={tomorrow === value}
            onClick={() => { setTomorrow(value); read(value); }}
            className={cn("flex h-20 items-center justify-center gap-4 rounded-2xl border-2 bg-card text-2xl", tomorrow === value ? "!border-primary font-medium" : "text-soft")}
          >
            <Icon className={cn("!size-9", tomorrow === value && "text-primary")} />{label}
          </button>
        ))}
      </div>

      {items.length === 0 ? (
        <button type="button" onClick={() => read(tomorrow)} className="flex flex-1 flex-col items-center justify-center gap-4 text-2xl text-soft">
          <span aria-hidden className="text-[7rem] leading-none">🧸</span>Zeit zum Spielen
        </button>
      ) : (
        <ol className="space-y-3">
          {items.map((i) => (
            <Card
              key={i.id} item={i} child={child} members={members}
              over={!tomorrow && i.to !== undefined && i.to <= hour} next={i === next} speaking={at?.itemId === i.id}
              onClick={() => say([{ text: i.spoken, itemId: i.id }])}
            />
          ))}
        </ol>
      )}

      {todo.length > 0 && (
        <div className="mt-auto grid grid-cols-[repeat(auto-fit,minmax(11rem,1fr))] gap-3">
          {todo.map((r) => (
            <button
              key={r.id} type="button" role="checkbox" aria-checked={r.completed} onClick={() => toggle(r)}
              className={cn("flex flex-col items-center gap-2 rounded-2xl border bg-card p-4 text-center shadow-card transition-transform active:scale-95", r.completed && "opacity-70")}
            >
              <span className="flex items-center gap-3">
                <span aria-hidden className="text-[3.5rem] leading-none">{pictureFor(r.title, "routine")}</span>
                <StarSticker earned={r.completed} className="size-14" />
              </span>
              <span className="text-lg leading-tight">{wordsOf(r.title)}</span>
            </button>
          ))}
        </div>
      )}
      {known && !can && <p className="text-center text-sm text-muted-foreground">Vorlesen geht hier nicht, dem Gerät fehlt eine deutsche Stimme</p>}
    </div>
  );
}

function Card({ item, child, members, over, next, speaking, onClick }: {
  item: KidsItem; child: FamilyMember; members: FamilyMember[]; over: boolean; next: boolean; speaking: boolean; onClick: () => void;
}) {
  const card = useRef<HTMLLIElement>(null);
  useEffect(() => { if (speaking) card.current?.scrollIntoView({ block: "nearest", behavior: "smooth" }); }, [speaking]);
  return (
    <li ref={card}>
      <button
        type="button" onClick={onClick} aria-current={next || undefined}
        className={cn("flex w-full items-center gap-5 rounded-2xl border-2 bg-card p-4 text-left shadow-card transition-[transform,opacity]", over && "opacity-45", speaking && "scale-[1.02]")}
        style={next || speaking ? { borderColor: child.color, backgroundColor: wash(child.color, speaking ? 22 : 10) } : undefined}
      >
        <span aria-hidden className={cn("w-24 text-center leading-none", item.meal ? "text-[3.5rem]" : "text-[4.5rem]")}>{item.picture}</span>
        <span className="min-w-0 flex-1">
          <span className="line-clamp-2 text-[1.75rem] font-medium leading-tight">{item.title}</span>
          {item.others.length > 0 && (
            <span className="mt-2 flex gap-2">
              {item.others.map((id) => members.find((m) => m.id === id)).map((m) => m && <Avatar key={m.id} member={m} size="lg" className="size-12" />)}
            </span>
          )}
        </span>
        {over ? <Check className="!size-14 text-success" strokeWidth={2.5} /> : item.from !== undefined && !item.meal && <ClockFace hour={item.from} />}
      </button>
    </li>
  );
}

/** A clock with hands, to compare with the one on the wall. */
function ClockFace({ hour }: { hour: number }) {
  const minutes = Math.round((hour % 1) * 60);
  return (
    <span className="flex shrink-0 flex-col items-center gap-1">
      <svg viewBox="0 0 40 40" aria-hidden className="size-[4.5rem]" fill="none" stroke="currentColor" strokeLinecap="round">
        <circle cx="20" cy="20" r="18" strokeWidth="2" fill="rgb(var(--card))" />
        {[0, 3, 6, 9].map((h) => <path key={h} d="M20 4.5v2.5" strokeWidth="2" transform={`rotate(${h * 30} 20 20)`} />)}
        <path d="M20 20v-8.5" strokeWidth="3" transform={`rotate(${(hour % 12) * 30} 20 20)`} />
        <path d="M20 20V7.5" strokeWidth="2" transform={`rotate(${minutes * 6} 20 20)`} />
      </svg>
      <span className="text-lg tabular-nums text-soft">{Math.floor(hour)}:{String(minutes).padStart(2, "0")}</span>
    </span>
  );
}
