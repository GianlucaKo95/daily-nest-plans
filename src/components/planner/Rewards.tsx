import { useState } from "react";
import { addDays, format, startOfWeek } from "date-fns";
import { de } from "date-fns/locale";
import { Pencil, Plus } from "lucide-react";
import type { FamilyMember, Reward, RewardRedemption, Updater } from "@/types/planner";
import { cn } from "@/lib/utils";
import { generateUUID } from "@/lib/uuid";
import { starBalance } from "@/lib/stars";
import { toLocalDate } from "@/lib/eventUtils";
import { useToday } from "@/hooks/useToday";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/alert-dialog";
import { Dialog, DialogBody, DialogContent, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Empty, Field, Section } from "./parts";
import { Avatar } from "./people";
import { StarSticker } from "./StarSticker";
import { StickerCard, type StarData } from "./StickerCard";

const PICTURES = ["🎮", "🍦", "🎬", "📚", "🎨", "⚽", "🎵", "🧸", "🎁", "🌟", "🎪", "🚲"];

const Cost = ({ value }: { value: number }) => (
  <span className="inline-flex shrink-0 items-center gap-0.5 font-medium tabular-nums">
    {value}<StarSticker earned className="size-5 animate-none" />
  </span>
);

export function Rewards({ kids, data, setRewards, setRedemptions }: {
  kids: FamilyMember[]; data: StarData; setRewards: Updater<Reward[]>; setRedemptions: Updater<RewardRedemption[]>;
}) {
  const today = useToday();
  const todayKey = format(today, "yyyy-MM-dd");
  const [draft, setDraft] = useState<Reward | null>(null);
  const [open, setOpen] = useState(false);
  const [redeem, setRedeem] = useState<{ reward: Reward; child: FamilyMember } | null>(null);

  const available = (id: string) => starBalance(id, todayKey, data).available;
  const edit = (reward?: Reward) => { setDraft(reward ?? { id: "", title: "", starCost: 10, emoji: "🎁" }); setOpen(true); };
  const save = () => {
    if (!draft?.title.trim()) return;
    const reward = { ...draft, title: draft.title.trim(), description: draft.description?.trim() || undefined, starCost: Math.max(1, draft.starCost) };
    setRewards((prev) => (reward.id ? prev.map((r) => (r.id === reward.id ? reward : r)) : [...prev, { ...reward, id: generateUUID() }]));
    setOpen(false);
  };

  const rewards = [...data.rewards].sort((a, b) => a.starCost - b.starCost);
  const redeemed = [...data.redemptions].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 20);

  return (
    <div className="space-y-4">
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {kids.map((child) => (
          <div key={child.id} className="space-y-2">
            <StickerCard child={child} today={today} data={data} />
            <PastWeeks childId={child.id} data={data} today={today} />
          </div>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2 lg:items-start">
        <Section title="Belohnungen" action={<Button variant="ghost" size="sm" onClick={() => edit()}><Plus />Belohnung</Button>}>
          {rewards.length === 0 ? <Empty>Lege fest, wofür Sterne eingelöst werden können</Empty> : (
            <ul className="divide-y">
              {rewards.map((r) => (
                <li key={r.id} className="py-3 first:pt-0 last:pb-0">
                  <div className="flex items-center gap-3">
                    <span aria-hidden className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-muted text-2xl">{r.emoji || "🎁"}</span>
                    <div className="min-w-0 flex-1">
                      <p className="leading-snug">{r.title}</p>
                      {r.description && <p className="text-sm text-muted-foreground">{r.description}</p>}
                    </div>
                    <Cost value={r.starCost} />
                    <button type="button" aria-label={`${r.title} bearbeiten`} onClick={() => edit(r)} className="-mr-2 flex size-10 items-center justify-center rounded-lg text-muted-foreground hover:bg-line/5 hover:text-foreground">
                      <Pencil className="!size-4" />
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-2 pl-14 pt-2">
                    {kids.map((c) => {
                      const missing = r.starCost - available(c.id);
                      return missing <= 0 ? (
                        <Button key={c.id} variant="outline" size="sm" onClick={() => setRedeem({ reward: r, child: c })}>
                          Für {c.name} einlösen
                        </Button>
                      ) : (
                        <span key={c.id} className="flex h-9 items-center text-sm text-muted-foreground">{c.name} fehlen {missing}</span>
                      );
                    })}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Section>

        {redeemed.length > 0 && (
          <Section title="Eingelöst">
            <ul className="space-y-3">
              {redeemed.map((r) => {
                const child = kids.find((c) => c.id === r.childId);
                return child && (
                  <li key={r.id} className="flex items-center gap-3">
                    <Avatar member={child} size="sm" />
                    <span className="min-w-0 flex-1 truncate">{data.rewards.find((x) => x.id === r.rewardId)?.title ?? "Gelöschte Belohnung"}</span>
                    <span className="text-sm text-muted-foreground">{format(toLocalDate(r.date), "d. MMM", { locale: de })}</span>
                    <Cost value={r.starCost} />
                  </li>
                );
              })}
            </ul>
          </Section>
        )}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent title={draft?.id ? "Belohnung bearbeiten" : "Neue Belohnung"} className="sm:max-w-md">
          {draft && (
            <>
              <DialogBody>
                <Field label="Was gibt es?">{(id) => <Input id={id} placeholder="Kinoabend aussuchen" value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} />}</Field>
                <Field label="Beschreibung">{(id) => <Input id={id} placeholder="Freiwillig" value={draft.description ?? ""} onChange={(e) => setDraft({ ...draft, description: e.target.value })} />}</Field>
                <Field label="Kostet so viele Sterne">
                  {(id) => <Input id={id} inputMode="numeric" className="w-24" value={draft.starCost || ""} onChange={(e) => setDraft({ ...draft, starCost: parseInt(e.target.value.replace(/\D/g, "")) || 0 })} />}
                </Field>
                <div className="space-y-1.5">
                  <Label>Bild</Label>
                  <div className="grid grid-cols-6 gap-2" role="radiogroup" aria-label="Bild">
                    {PICTURES.map((e) => (
                      <button
                        key={e} type="button" role="radio" aria-checked={draft.emoji === e} onClick={() => setDraft({ ...draft, emoji: e })}
                        className={cn("flex h-12 items-center justify-center rounded-lg bg-muted text-2xl", draft.emoji === e && "outline outline-2 outline-primary")}
                      >
                        {e}
                      </button>
                    ))}
                  </div>
                </div>
              </DialogBody>
              <DialogFooter>
                {draft.id && <Button variant="danger" className="-ml-3 mr-auto" onClick={() => { setRewards((p) => p.filter((r) => r.id !== draft.id)); setOpen(false); }}>Löschen</Button>}
                <Button variant="outline" onClick={() => setOpen(false)}>Abbrechen</Button>
                <Button onClick={save} disabled={!draft.title.trim() || draft.starCost < 1}>{draft.id ? "Speichern" : "Anlegen"}</Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={!!redeem} onOpenChange={(o) => !o && setRedeem(null)} title={`${redeem?.reward.title ?? ""} einlösen?`} action="Einlösen" harmless
        description={redeem ? `${redeem.child.name} gibt ${redeem.reward.starCost} Sterne aus und hat danach noch ${available(redeem.child.id) - redeem.reward.starCost}.` : ""}
        onConfirm={() => redeem && setRedemptions((prev) => [...prev, {
          id: generateUUID(), rewardId: redeem.reward.id, childId: redeem.child.id, date: todayKey, starCost: redeem.reward.starCost,
        }])}
      />
    </div>
  );
}

function PastWeeks({ childId, data, today }: { childId: string; data: StarData; today: Date }) {
  const thisWeek = format(startOfWeek(today, { weekStartsOn: 1 }), "yyyy-MM-dd");
  const weeks = new Map<string, { stars: number; total: number }>();
  for (const h of data.history.filter((x) => x.childId === childId)) {
    const week = format(startOfWeek(toLocalDate(h.date), { weekStartsOn: 1 }), "yyyy-MM-dd");
    if (week === thisWeek) continue;
    const w = weeks.get(week) ?? { stars: 0, total: 0 };
    weeks.set(week, {
      stars: w.stars + h.morningCompleted + h.eveningCompleted + (h.bonus ?? 0),
      total: w.total + h.morningTotal + h.eveningTotal + (h.bonus ?? 0),
    });
  }
  const list = [...weeks].sort(([a], [b]) => b.localeCompare(a)).slice(0, 8);
  if (list.length === 0) return null;
  return (
    <details className="group px-1">
      <summary className="flex h-9 cursor-pointer list-none items-center text-sm text-muted-foreground hover:text-foreground [&::-webkit-details-marker]:hidden">
        Frühere Wochen
      </summary>
      <ul className="space-y-2 pb-2">
        {list.map(([week, w]) => {
          const from = toLocalDate(week);
          return (
            <li key={week} className="flex items-baseline justify-between text-sm">
              <span className="text-soft">{format(from, "d. MMM", { locale: de })} – {format(addDays(from, 6), "d. MMM", { locale: de })}</span>
              <span className="tabular-nums">{w.stars} von {w.total}</span>
            </li>
          );
        })}
      </ul>
    </details>
  );
}
