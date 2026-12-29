import { useEffect, useState } from "react";
import { format, isValid } from "date-fns";
import { Plus, ShoppingBasket, X } from "lucide-react";
import type { FamilyMember, MealPlan } from "@/types/planner";
import { toLocalDate } from "@/lib/eventUtils";
import { generateUUID } from "@/lib/uuid";
import type { NewItem } from "@/hooks/useShoppingActions";
import { Button } from "@/components/ui/button";
import { Dialog, DialogBody, DialogContent, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { MEAL_TYPES } from "./mealTypes";
import { Field } from "./parts";
import { PersonSelect } from "./people";
import { Nutrition, RecipeFinder } from "./RecipeFinder";

export function MealDialog({ target, isNew, members, onSave, onDelete, onAddShopping, onClose }: {
  target: MealPlan | null; isNew: boolean; members: FamilyMember[];
  onSave: (meal: MealPlan) => void; onDelete: (id: string) => void;
  onAddShopping: (items: NewItem[]) => void; onClose: () => void;
}) {
  const [draft, setDraft] = useState<MealPlan | null>(target);
  const [ingredient, setIngredient] = useState({ name: "", quantity: "" });

  useEffect(() => {
    if (!target) return;
    setDraft(target);
    setIngredient({ name: "", quantity: "" });
  }, [target]);

  const set = (patch: Partial<MealPlan>) => setDraft((d) => d && { ...d, ...patch });
  const withPending = (d: MealPlan) => [
    ...(d.ingredients ?? []),
    ...(ingredient.name.trim() ? [{ id: generateUUID(), name: ingredient.name.trim(), quantity: ingredient.quantity.trim() || undefined }] : []),
  ];
  const addIngredient = () => {
    if (!draft || !ingredient.name.trim()) return;
    set({ ingredients: withPending(draft) });
    setIngredient({ name: "", quantity: "" });
  };
  const finished = (d: MealPlan): MealPlan => {
    const ingredients = withPending(d);
    return { ...d, title: d.title.trim(), notes: d.notes?.trim() || undefined, ingredients: ingredients.length ? ingredients : undefined };
  };

  /** The entries point to the meal, so it has to be saved with them. */
  const toShopping = () => {
    if (!draft?.title.trim()) return;
    const meal = finished(draft);
    onSave(meal);
    onAddShopping((meal.ingredients ?? []).map((i) => ({
      name: i.quantity && !/^\d+$/.test(i.quantity) ? `${i.name} (${i.quantity})` : i.name,
      quantity: i.quantity && /^\d+$/.test(i.quantity) ? parseInt(i.quantity) : undefined,
      source: "meal" as const, sourceMealId: meal.id, sourceMealDate: format(new Date(meal.date), "yyyy-MM-dd"),
    })));
    onClose();
  };

  return (
    <Dialog open={!!target} onOpenChange={(o) => !o && onClose()}>
      <DialogContent title={isNew ? "Essen planen" : "Mahlzeit bearbeiten"}>
        {draft && (
          <>
            <DialogBody>
              <Field label="Was gibt es?">
                {(id) => <Input id={id} autoFocus={isNew} placeholder="Kartoffelsuppe" value={draft.title} onChange={(e) => set({ title: e.target.value })} />}
              </Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Tag">
                  {(id) => (
                    <Input id={id} type="date" value={format(new Date(draft.date), "yyyy-MM-dd")} onChange={(e) => {
                      const date = toLocalDate(e.target.value);
                      if (isValid(date)) set({ date });
                    }} />
                  )}
                </Field>
                <Field label="Mahlzeit">
                  {(id) => <Select id={id} value={draft.mealType} onValueChange={(mealType) => set({ mealType })} options={MEAL_TYPES} />}
                </Field>
              </div>
              <Field label="Wer kocht?">
                {(id) => <PersonSelect id={id} members={members} value={draft.assignedTo} onChange={(assignedTo) => set({ assignedTo })} placeholder="Noch offen" />}
              </Field>

              <RecipeFinder onAddShopping={onAddShopping} onApply={(r) => set(r)} />

              <div className="space-y-2">
                <Label>Zutaten</Label>
                {!!draft.ingredients?.length && (
                  <ul className="divide-y">
                    {draft.ingredients.map((i) => (
                      <li key={i.id} className="flex min-h-10 items-center gap-3">
                        <span className="flex-1">{i.name}</span>
                        <span className="text-muted-foreground">{i.quantity}</span>
                        <button type="button" aria-label={`${i.name} entfernen`} onClick={() => set({ ingredients: draft.ingredients?.filter((x) => x.id !== i.id) })}
                          className="-mr-2 flex size-10 items-center justify-center rounded-lg text-muted-foreground hover:text-foreground">
                          <X className="!size-4" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
                <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); addIngredient(); }}>
                  <Input aria-label="Zutat" placeholder="Zutat" value={ingredient.name} onChange={(e) => setIngredient({ ...ingredient, name: e.target.value })} />
                  <Input aria-label="Menge" placeholder="Menge" className="w-24 shrink-0" value={ingredient.quantity} onChange={(e) => setIngredient({ ...ingredient, quantity: e.target.value })} />
                  <Button type="submit" variant="outline" size="icon" aria-label="Zutat hinzufügen"><Plus /></Button>
                </form>
                {!!draft.ingredients?.length && (
                  <Button variant="ghost" size="sm" className="-ml-3" disabled={!draft.title.trim()} onClick={toShopping}><ShoppingBasket />Auf die Einkaufsliste</Button>
                )}
              </div>

              {draft.nutrition && <Nutrition value={draft.nutrition} />}

              <Field label="Rezept und Notizen">
                {(id) => <Textarea id={id} rows={draft.notes && draft.notes.length > 120 ? 8 : 3} value={draft.notes ?? ""} onChange={(e) => set({ notes: e.target.value })} />}
              </Field>
            </DialogBody>
            <DialogFooter>
              {!isNew && <Button variant="danger" className="-ml-3 mr-auto" onClick={() => { onDelete(draft.id); onClose(); }}>Löschen</Button>}
              <Button variant="outline" onClick={onClose}>Abbrechen</Button>
              <Button disabled={!draft.title.trim()} onClick={() => { onSave(finished(draft)); onClose(); }}>{isNew ? "Eintragen" : "Speichern"}</Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
