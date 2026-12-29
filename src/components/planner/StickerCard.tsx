import { addDays, format, isAfter, isSameDay, startOfWeek } from "date-fns";
import { de } from "date-fns/locale";
import { Moon, Sun } from "lucide-react";
import type { ChildTask, FamilyMember, Reward, RewardRedemption, Routine, StarHistory } from "@/types/planner";
import { cn } from "@/lib/utils";
import { dayFromRoutines, nextReward, starBalance } from "@/lib/stars";
import { ageOf, Avatar, PenUnderline } from "./people";
import { StarSticker } from "./StarSticker";

export interface StarData {
  history: StarHistory[]; routines: Routine[]; tasks: ChildTask[]; redemptions: RewardRedemption[]; rewards: Reward[];
}

const key = (d: Date) => format(d, "yyyy-MM-dd");

/** The week of one child as a card to collect stickers on. */
export function StickerCard({ child, today, data, className }: {
  child: FamilyMember; today: Date; data: StarData; className?: string;
}) {
  const monday = startOfWeek(today, { weekStartsOn: 1 });
  const days = Array.from({ length: 7 }, (_, i) => addDays(monday, i));
  const balance = starBalance(child.id, key(today), data);
  const goal = nextReward(data.rewards, balance.available);

  const entries = days.map((d) =>
    isSameDay(d, today)
      ? dayFromRoutines(key(d), child.id, data.routines)
      : data.history.find((h) => h.date === key(d) && h.childId === child.id)
  );

  return (
    <section className={cn("rounded-xl border bg-card p-4 shadow-card", className)}>
      <div className="flex items-center gap-3">
        <Avatar member={child} size="lg" />
        <div className="min-w-0 flex-1">
          <h2 className="inline-block max-w-full text-lg leading-tight">
            <span className="block truncate">{child.name}</span>
            <PenUnderline color={child.color} />
          </h2>
          {ageOf(child) !== null && <p className="text-sm text-muted-foreground">{ageOf(child)} Jahre</p>}
        </div>
        <div className="flex items-center gap-1.5">
          <span className="text-[2rem] font-medium leading-none tabular-nums">{balance.available}</span>
          <StarSticker earned tilt={-8} />
        </div>
      </div>

      <div className="mt-4 grid grid-cols-[24px_repeat(7,minmax(0,1fr))] items-center gap-y-1.5 text-center">
        <span />
        {days.map((d) => (
          <span key={key(d)} className={cn("text-sm", isSameDay(d, today) ? "font-medium text-foreground" : "text-muted-foreground")}>
            {format(d, "EEEEEE", { locale: de })}
          </span>
        ))}
        {(["morning", "evening"] as const).map((time) => {
          const Icon = time === "morning" ? Sun : Moon;
          return [
            <Icon key={time} aria-label={time === "morning" ? "Morgens" : "Abends"} className="text-muted-foreground" />,
            ...days.map((d, i) => {
              const total = entries[i]?.[`${time}Total`] ?? 0;
              const done = entries[i]?.[`${time}Completed`] ?? 0;
              const label = `${format(d, "EEEE", { locale: de })} ${time === "morning" ? "morgens" : "abends"}: ${done} von ${total}`;
              return (
                <span key={`${time}-${i}`} title={total ? label : undefined} className="relative flex h-9 items-center justify-center">
                  <span className="sr-only">{label}</span>
                  {done > 0 && done < total ? (
                    <span aria-hidden className="text-sm font-medium tabular-nums text-soft">{done}/{total}</span>
                  ) : (
                    <StarSticker
                      earned={total > 0 && done === total}
                      tilt={((i * 37 + (time === "morning" ? 0 : 19)) % 17) - 8}
                      className={cn("size-9", isAfter(d, today) && "opacity-45")}
                    />
                  )}
                </span>
              );
            }),
          ];
        })}
      </div>

      {goal && (
        <div className="mt-4 space-y-2 border-t pt-3">
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span className="truncate">{goal.title}</span>
            <span className="shrink-0 text-muted-foreground">noch {goal.starCost - balance.available} Sterne</span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-muted">
            <div className="h-full rounded-full" style={{
              width: `${Math.max(2, (Math.max(0, balance.available) / goal.starCost) * 100)}%`, backgroundColor: child.color,
            }} />
          </div>
        </div>
      )}
    </section>
  );
}
