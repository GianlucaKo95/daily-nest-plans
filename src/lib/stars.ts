import type { ChildTask, FamilyMember, Reward, RewardRedemption, Routine, StarHistory } from "@/types/planner";

const emptyDay = (date: string, childId: string): StarHistory => ({
  date, childId, morningTotal: 0, morningCompleted: 0, eveningTotal: 0, eveningCompleted: 0,
});

const earns = (task: ChildTask) => task.completed && task.earnsStar === true && !!task.assignedTo;

/** The routines of one child on the running day, in the shape of a history entry. */
export function dayFromRoutines(date: string, childId: string, routines: Routine[]): StarHistory {
  const own = routines.filter((r) => r.assignedTo === childId);
  const count = (time: Routine["routineTime"], done: boolean) =>
    own.filter((r) => r.routineTime === time && (!done || r.completed)).length;
  return {
    date, childId,
    morningTotal: count("morning", false), morningCompleted: count("morning", true),
    eveningTotal: count("evening", false), eveningCompleted: count("evening", true),
  };
}

/** Writes the finished day into the history. Stars banked that day stay. */
export function closeDay(
  history: StarHistory[], date: string, children: FamilyMember[], routines: Routine[]
): StarHistory[] {
  const closed = children
    .map((c) => {
      const bonus = history.find((h) => h.date === date && h.childId === c.id)?.bonus;
      return { ...dayFromRoutines(date, c.id, routines), ...(bonus ? { bonus } : {}) };
    })
    .filter((d) => d.morningTotal > 0 || d.eveningTotal > 0 || d.bonus);
  const ids = new Set(closed.map((d) => d.childId));
  return [...history.filter((h) => h.date !== date || !ids.has(h.childId)), ...closed];
}

/** Keeps the stars of finished tasks before the tasks are removed from the list. */
export function bankTaskStars(history: StarHistory[], date: string, tasks: ChildTask[]): StarHistory[] {
  let next = history;
  for (const task of tasks.filter(earns)) {
    const childId = task.assignedTo!;
    const day = next.find((h) => h.date === date && h.childId === childId) ?? emptyDay(date, childId);
    next = [
      ...next.filter((h) => h !== day),
      { ...day, bonus: (day.bonus ?? 0) + 1 },
    ];
  }
  return next;
}

export interface StarBalance { earned: number; spent: number; available: number }

export function starBalance(
  childId: string, today: string,
  data: { history: StarHistory[]; routines: Routine[]; tasks: ChildTask[]; redemptions: RewardRedemption[] }
): StarBalance {
  const own = data.history.filter((h) => h.childId === childId);
  const past = own
    .filter((h) => h.date !== today) // today is counted live from the routines
    .reduce((sum, h) => sum + h.morningCompleted + h.eveningCompleted, 0);
  const bonus = own.reduce((sum, h) => sum + (h.bonus ?? 0), 0);
  const live =
    data.routines.filter((r) => r.assignedTo === childId && r.completed).length +
    data.tasks.filter((t) => t.assignedTo === childId && earns(t)).length;
  const earned = past + bonus + live;
  const spent = data.redemptions
    .filter((r) => r.childId === childId)
    .reduce((sum, r) => sum + r.starCost, 0);
  return { earned, spent, available: earned - spent };
}

/** The cheapest reward the child cannot afford yet. */
export const nextReward = (rewards: Reward[], available: number) =>
  [...rewards].sort((a, b) => a.starCost - b.starCost).find((r) => r.starCost > available) ?? null;
