import { useEffect, useState } from "react";
import { MoreHorizontal, Pencil } from "lucide-react";
import { toast } from "sonner";
import type { CalendarEvent, FamilyMember, MealPlan, ShoppingItem } from "@/types/planner";
import { cn } from "@/lib/utils";
import { CATEGORY_ORDER, detectCategory } from "@/lib/shoppingCategory";
import { getShoppingEmoji } from "@/lib/shoppingEmoji";
import { parseAmount, specOf } from "@/lib/bringMerge";
import { suggestProducts } from "@/lib/shoppingSuggestions";
import type { BringSync } from "@/hooks/useBringSync";
import type { ShoppingActions } from "@/hooks/useShoppingActions";
import { useShoppingHistory } from "@/hooks/useShoppingHistory";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/alert-dialog";
import { Dialog, DialogBody, DialogContent, DialogFooter } from "@/components/ui/dialog";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { AddRow, Empty, Field, Section, Tick } from "./parts";
import { Avatar, PersonSelect, wash } from "./people";
import { PersonChips } from "./RoutinesTab";
import { PageHeader } from "./Shell";
import { ShoppingAISuggestions } from "./ShoppingAISuggestions";

interface ShoppingTabProps {
  members: FamilyMember[]; items: ShoppingItem[]; actions: ShoppingActions; bring: BringSync;
  familyId: string | null; meals: MealPlan[]; events: CalendarEvent[];
}

const NOBODY = "nobody";

export function ShoppingTab({ members, items, actions, bring, familyId, meals, events }: ShoppingTabProps) {
  const [name, setName] = useState("");
  const [person, setPerson] = useState<string | undefined>();
  const [filter, setFilter] = useState<string | null>(null);
  const [draft, setDraft] = useState<ShoppingItem | null>(null);
  const [amount, setAmount] = useState("");
  const [editOpen, setEditOpen] = useState(false);
  const [clearing, setClearing] = useState(false);

  const { recordPurchase, loadHistory } = useShoppingHistory(familyId);
  const [history, setHistory] = useState<{ name: string; completed_at: string; day_of_week: number }[]>([]);
  useEffect(() => { loadHistory(90).then(setHistory); }, [loadHistory]);

  const add = (what: string) => {
    actions.add([{ name: what.trim(), assignedTo: person, source: "manual" }]);
    setName("");
  };

  const check = (item: ShoppingItem) => {
    if (item.checked) return actions.uncheck(item);
    actions.remove([item.id]);
    recordPurchase(item.name);
    setHistory((h) => [{ name: item.name, completed_at: new Date().toISOString(), day_of_week: new Date().getDay() }, ...h]);
    toast(`${item.name} abgehakt`, { action: { label: "Rückgängig", onClick: () => actions.restore(item) } });
  };

  const open = items.filter((i) => !i.checked);
  const done = items.filter((i) => i.checked);
  const people = members.filter((m) => open.some((i) => i.assignedTo === m.id));
  const shown = open.filter((i) => !filter || (filter === NOBODY ? !i.assignedTo : i.assignedTo === filter));
  const groups = CATEGORY_ORDER
    .map((category) => ({ category, list: shown.filter((i) => detectCategory(i.name) === category) }))
    .filter((g) => g.list.length > 0);
  const suggestions = suggestProducts(name, open.map((i) => i.name));

  const row = (item: ShoppingItem) => {
    const who = members.find((m) => m.id === item.assignedTo);
    const meal = item.source === "meal" && meals.find((m) => m.id === item.sourceMealId);
    return (
      <li key={item.id} className="flex items-center">
        <button type="button" role="checkbox" aria-checked={item.checked} onClick={() => check(item)} className="group flex min-h-12 min-w-0 flex-1 items-center gap-3 text-left">
          <Tick done={item.checked} className="group-hover:border-primary" />
          <span aria-hidden className={cn("w-7 text-center text-[1.375rem] leading-none", item.checked && "opacity-50")}>{getShoppingEmoji(item.name)}</span>
          <span className="min-w-0 flex-1">
            <span className={cn("block leading-snug", item.checked && "text-muted-foreground line-through")}>{item.name}</span>
            {meal && <span className="block truncate text-sm text-muted-foreground">für {meal.title}</span>}
          </span>
          {specOf(item) && <span className="max-w-[40%] truncate tabular-nums text-soft">{item.note ?? `${item.quantity} ×`}</span>}
          {who && <Avatar member={who} size="sm" />}
        </button>
        <button
          type="button" aria-label={`${item.name} bearbeiten`} onClick={() => { setDraft(item); setAmount(item.note ?? String(item.quantity ?? "")); setEditOpen(true); }}
          className="-mr-2 ml-1 flex size-10 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-line/5 hover:text-foreground"
        >
          <Pencil className="!size-4" />
        </button>
      </li>
    );
  };

  return (
    <>
      <PageHeader
        title="Einkauf"
        meta={[open.length === 1 ? "1 Artikel" : `${open.length} Artikel`, bring.enabled && !bring.error && "mit Bring! abgeglichen"].filter(Boolean).join(", ")}
      />

      <div className="animate-rise space-y-4">
        {bring.enabled && bring.error && <p role="status" className="text-sm text-muted-foreground">Bring! wird gerade nicht abgeglichen: {bring.error}</p>}
        <div className="flex gap-2">
          <div className="relative min-w-0 flex-1 lg:max-w-xl">
            <AddRow placeholder="Was fehlt?" value={name} onChange={setName} onAdd={() => add(name)} />
            {name.trim() && (
              <div className="pt-1">
                <PersonChips members={members} value={person} onChange={setPerson} />
                {suggestions.length > 0 && (
                  <ul className="mt-3 overflow-hidden rounded-xl border bg-card p-1">
                    {suggestions.map((s) => (
                      <li key={s}>
                        <button type="button" onClick={() => add(s)} className="flex min-h-11 w-full items-center gap-3 rounded-lg px-3 text-left hover:bg-line/5">
                          <span aria-hidden className="w-6 text-center text-xl leading-none">{getShoppingEmoji(s)}</span>{s}
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild><Button variant="ghost" size="icon" aria-label="Mehr"><MoreHorizontal /></Button></DropdownMenuTrigger>
            <DropdownMenuContent>
              {bring.enabled && <DropdownMenuItem onSelect={() => bring.sync()}>Jetzt mit Bring! abgleichen</DropdownMenuItem>}
              <DropdownMenuItem disabled={items.length === 0} onSelect={() => setClearing(true)} className="text-destructive">Liste leeren</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        {people.length > 0 && (
          <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4" role="radiogroup" aria-label="Nach Person filtern">
            {[{ id: null, name: "Alle" }, ...people, { id: NOBODY, name: "Ohne Person" }].map((p) => (
              <button
                key={p.name} type="button" role="radio" aria-checked={filter === p.id} onClick={() => setFilter(p.id)}
                className={cn("h-9 shrink-0 rounded-lg px-3 text-sm transition-colors", filter === p.id ? "font-medium" : "bg-muted text-soft")}
                style={filter === p.id ? {
                  backgroundColor: wash("color" in p ? p.color : "rgb(var(--primary))", 18),
                  boxShadow: `inset 0 0 0 1.5px ${"color" in p ? p.color : "rgb(var(--primary))"}`,
                } : undefined}
              >
                {p.name}
              </button>
            ))}
          </div>
        )}

        <ShoppingAISuggestions
          familyId={familyId} history={history} meals={meals} events={events} items={items}
          onAdd={(n) => actions.add([{ name: n }])}
        />

        {open.length === 0 && done.length === 0 && <Section><Empty>Die Liste ist leer</Empty></Section>}

        <div className="gap-4 md:columns-2 xl:columns-3">
          {groups.map((g) => (
            <Section key={g.category} title={g.category} className="mb-4 break-inside-avoid">
              <ul className="-mb-2 -mt-2">{g.list.map(row)}</ul>
            </Section>
          ))}
          {done.length > 0 && (
            <Section
              title="Im Wagen" meta={done.length} className="mb-4 break-inside-avoid"
              action={<Button variant="ghost" size="sm" onClick={() => actions.remove(done.map((i) => i.id))}>Aufräumen</Button>}
            >
              <ul className="-mb-2 -mt-2">{done.map(row)}</ul>
            </Section>
          )}
        </div>
      </div>

      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent title="Artikel bearbeiten" className="sm:max-w-md">
          {draft && (
            <>
              <DialogBody>
                <div className="grid grid-cols-[1fr_112px] gap-3">
                  <Field label="Artikel">{(id) => <Input id={id} value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />}</Field>
                  <Field label="Menge">
                    {(id) => <Input id={id} placeholder="500 g" value={amount} onChange={(e) => setAmount(e.target.value)} />}
                  </Field>
                </div>
                <Field label="Wer kauft es?">{(id) => <PersonSelect id={id} members={members} value={draft.assignedTo} onChange={(assignedTo) => setDraft({ ...draft, assignedTo })} placeholder="Egal" />}</Field>
              </DialogBody>
              <DialogFooter>
                <Button variant="danger" className="-ml-3 mr-auto" onClick={() => { actions.remove([draft.id]); setEditOpen(false); }}>Löschen</Button>
                <Button variant="outline" onClick={() => setEditOpen(false)}>Abbrechen</Button>
                <Button disabled={!draft.name.trim()} onClick={() => { actions.update({ ...draft, name: draft.name.trim(), ...parseAmount(amount.trim()) }); setEditOpen(false); }}>Speichern</Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={clearing} onOpenChange={setClearing} title="Liste leeren?" action="Leeren"
        description={`Alle ${items.length} Artikel werden gelöscht${bring.enabled ? ", auch in Bring!" : ""}.`}
        onConfirm={() => actions.remove(items.map((i) => i.id))}
      />
    </>
  );
}
