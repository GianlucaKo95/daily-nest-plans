import { generateUUID } from "@/lib/uuid";
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Star, Trophy, Gift, Plus, Pencil, Trash2 } from "lucide-react";
import { FamilyMember, StarHistory, Reward, RewardRedemption, Routine, ChildTask } from "@/types/planner";
import { MemberAvatar } from "./MemberSelect";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import { format, startOfWeek, addDays } from "date-fns";
import { de } from "date-fns/locale";

interface RewardsTabProps {
  members: FamilyMember[];
  starHistory: StarHistory[];
  routines: Routine[]; // live routines for today's real-time star count
  childTasks: ChildTask[]; // live tasks for today's real-time star count (children only)
  rewards: Reward[];
  onRewardsChange: (rewards: Reward[]) => void;
  redemptions: RewardRedemption[];
  onRedemptionsChange: (redemptions: RewardRedemption[]) => void;
}

const EMOJI_OPTIONS = ["🎮", "🍦", "🎬", "📚", "🎨", "⚽", "🎵", "🧸", "🎁", "🌟", "🎪", "🚲"];

export function RewardsTab({
  members,
  starHistory,
  routines,
  childTasks,
  rewards,
  onRewardsChange,
  redemptions,
  onRedemptionsChange,
}: RewardsTabProps) {
  const [editingReward, setEditingReward] = useState<Reward | null>(null);
  const [showAddReward, setShowAddReward] = useState(false);
  const [rewardTitle, setRewardTitle] = useState("");
  const [rewardCost, setRewardCost] = useState(10);
  const [rewardDescription, setRewardDescription] = useState("");
  const [rewardEmoji, setRewardEmoji] = useState("🎁");
  const [confirmRedeem, setConfirmRedeem] = useState<{ reward: Reward; childId: string } | null>(null);

  const childMembers = members.filter((m) => m.isChild);

  const todayStr = format(new Date(), "yyyy-MM-dd");

  // Calculate today's stars live from routines + child tasks (not yet in starHistory)
  const getTodayLiveStars = (childId: string): number => {
    const routineStars = routines
      .filter((r) => r.assignedTo === childId && r.completed)
      .length;
    const taskStars = childTasks
      .filter((t) => t.assignedTo === childId && t.completed && t.earnsStar === true)
      .length;
    return routineStars + taskStars;
  };

  const getChildTotalStars = (childId: string): number => {
    const historical = starHistory
      .filter((h) => h.childId === childId && h.date !== todayStr)
      .reduce((sum, h) => sum + h.morningCompleted + h.eveningCompleted, 0);
    return historical + getTodayLiveStars(childId);
  };

  const getChildSpentStars = (childId: string): number => {
    return redemptions
      .filter((r) => r.childId === childId)
      .reduce((sum, r) => sum + r.starCost, 0);
  };

  const getChildAvailableStars = (childId: string): number => {
    return getChildTotalStars(childId) - getChildSpentStars(childId);
  };

  // Weekly breakdown for a child
  const getWeeklyBreakdown = (childId: string) => {
    const weeks: { label: string; stars: number; total: number }[] = [];
    const allDates = starHistory
      .filter((h) => h.childId === childId)
      .map((h) => h.date)
      .sort();

    if (allDates.length === 0) return weeks;

    // Group by week
    const weekMap = new Map<string, { stars: number; total: number }>();
    starHistory
      .filter((h) => h.childId === childId)
      .forEach((h) => {
        const d = new Date(h.date);
        const ws = startOfWeek(d, { weekStartsOn: 1 });
        const key = format(ws, "yyyy-MM-dd");
        const existing = weekMap.get(key) || { stars: 0, total: 0 };
        existing.stars += h.morningCompleted + h.eveningCompleted;
        existing.total += h.morningTotal + h.eveningTotal;
        weekMap.set(key, existing);
      });

    Array.from(weekMap.entries())
      .sort(([a], [b]) => b.localeCompare(a))
      .slice(0, 8)
      .forEach(([key, val]) => {
        const ws = new Date(key);
        const we = addDays(ws, 6);
        weeks.push({
          label: `${format(ws, "d. MMM", { locale: de })} – ${format(we, "d. MMM", { locale: de })}`,
          stars: val.stars,
          total: val.total,
        });
      });

    return weeks;
  };

  const openEditReward = (reward: Reward) => {
    setEditingReward(reward);
    setRewardTitle(reward.title);
    setRewardCost(reward.starCost);
    setRewardDescription(reward.description || "");
    setRewardEmoji(reward.emoji || "🎁");
  };

  const openAddReward = () => {
    setEditingReward(null);
    setRewardTitle("");
    setRewardCost(10);
    setRewardDescription("");
    setRewardEmoji("🎁");
    setShowAddReward(true);
  };

  const saveReward = () => {
    if (!rewardTitle.trim()) return;
    if (editingReward) {
      onRewardsChange(
        rewards.map((r) =>
          r.id === editingReward.id
            ? { ...r, title: rewardTitle.trim(), starCost: rewardCost, description: rewardDescription.trim() || undefined, emoji: rewardEmoji }
            : r
        )
      );
      setEditingReward(null);
    } else {
      onRewardsChange([
        ...rewards,
        {
          id: generateUUID(),
          title: rewardTitle.trim(),
          starCost: rewardCost,
          description: rewardDescription.trim() || undefined,
          emoji: rewardEmoji,
        },
      ]);
      setShowAddReward(false);
    }
  };

  const deleteReward = (id: string) => {
    onRewardsChange(rewards.filter((r) => r.id !== id));
  };

  const redeemReward = (reward: Reward, childId: string) => {
    if (getChildAvailableStars(childId) < reward.starCost) return;
    onRedemptionsChange([
      ...redemptions,
      {
        id: generateUUID(),
        rewardId: reward.id,
        childId,
        date: format(new Date(), "yyyy-MM-dd"),
        starCost: reward.starCost,
      },
    ]);
  };

  const isDialogOpen = showAddReward || !!editingReward;

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Children Star Overview */}
      <Card className="card-hover">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-lg font-semibold">
            <Trophy className="h-5 w-5 text-yellow-500" />
            Sterne-Übersicht
          </CardTitle>
        </CardHeader>
        <CardContent>
          {childMembers.length === 0 ? (
            <p className="text-center text-muted-foreground py-8">
              Noch keine Kinder hinzugefügt.
            </p>
          ) : (
            <div className="space-y-6">
              {childMembers.map((child) => {
                const available = getChildAvailableStars(child.id);
                const total = getChildTotalStars(child.id);
                const spent = getChildSpentStars(child.id);
                const weeklyData = getWeeklyBreakdown(child.id);

                return (
                  <div key={child.id} className="space-y-3">
                    <div className="flex items-center gap-3">
                      <MemberAvatar member={child} size="md" />
                      <div className="flex-1">
                        <h3 className="font-semibold text-base">{child.name}</h3>
                        <p className="text-sm text-muted-foreground">
                          {total} verdient · {spent} eingelöst
                        </p>
                      </div>
                      <div className="text-right">
                        <div className="text-2xl font-bold flex items-center gap-1">
                          {available} <Star className="h-6 w-6 text-yellow-400 fill-yellow-400" />
                        </div>
                        <p className="text-xs text-muted-foreground">verfügbar</p>
                      </div>
                    </div>

                    {/* Weekly breakdown */}
                    {weeklyData.length > 0 && (
                      <div className="space-y-1.5 pl-12">
                        {weeklyData.map((week) => {
                          const pct = week.total > 0 ? Math.round((week.stars / week.total) * 100) : 0;
                          return (
                            <div key={week.label} className="flex items-center gap-2 text-sm">
                              <span className="text-muted-foreground w-32 shrink-0 text-xs">{week.label}</span>
                              <Progress value={pct} className="h-2 flex-1" />
                              <span className="text-xs font-medium w-16 text-right">{week.stars}/{week.total} ⭐</span>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Rewards Catalog */}
      <Card className="card-hover">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-lg font-semibold">
            <Gift className="h-5 w-5 text-primary" />
            Belohnungen
            <Button variant="outline" size="sm" className="ml-auto gap-1" onClick={openAddReward}>
              <Plus className="h-4 w-4" />
              Neue Belohnung
            </Button>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {rewards.length === 0 ? (
            <div className="text-center py-8">
              <Gift className="h-10 w-10 text-muted-foreground/40 mx-auto mb-3" />
              <p className="text-muted-foreground">Noch keine Belohnungen erstellt.</p>
              <p className="text-sm text-muted-foreground">Erstelle Belohnungen, die Kinder mit ihren Sternen einlösen können.</p>
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {rewards.map((reward) => (
                <div
                  key={reward.id}
                  className="border rounded-lg p-4 space-y-3 bg-muted/30 hover:bg-muted/50 transition-colors"
                >
                  <div className="flex items-start gap-3">
                    <span className="text-3xl">{reward.emoji || "🎁"}</span>
                    <div className="flex-1 min-w-0">
                      <h4 className="font-semibold truncate">{reward.title}</h4>
                      {reward.description && (
                        <p className="text-sm text-muted-foreground line-clamp-2">{reward.description}</p>
                      )}
                      <div className="flex items-center gap-1 mt-1 text-sm font-medium text-yellow-600 dark:text-yellow-400">
                        {reward.starCost} <Star className="h-3.5 w-3.5 fill-current" />
                      </div>
                    </div>
                    <div className="flex gap-1 shrink-0">
                      <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEditReward(reward)}>
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-destructive" onClick={() => deleteReward(reward.id)}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>

                  {/* Redeem buttons per child */}
                  {childMembers.length > 0 && (
                    <div className="flex flex-wrap gap-2 pt-1 border-t">
                      {childMembers.map((child) => {
                        const canRedeem = getChildAvailableStars(child.id) >= reward.starCost;
                        return (
                          <Button
                            key={child.id}
                            variant={canRedeem ? "default" : "outline"}
                            size="sm"
                            className={cn("gap-1.5 text-xs", !canRedeem && "opacity-50")}
                            disabled={!canRedeem}
                            onClick={() => setConfirmRedeem({ reward, childId: child.id })}
                          >
                            <MemberAvatar member={child} size="xs" />
                            Einlösen
                          </Button>
                        );
                      })}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Recent Redemptions */}
      {redemptions.length > 0 && (
        <Card className="card-hover">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-lg font-semibold">
              <Star className="h-5 w-5 text-yellow-500" />
              Eingelöste Belohnungen
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2">
              {[...redemptions]
                .sort((a, b) => b.date.localeCompare(a.date))
                .slice(0, 20)
                .map((r) => {
                  const child = members.find((m) => m.id === r.childId);
                  const reward = rewards.find((rw) => rw.id === r.rewardId);
                  if (!child) return null;
                  return (
                    <li key={r.id} className="flex items-center gap-3 p-2 rounded-lg bg-muted/30 text-sm">
                      <MemberAvatar member={child} size="sm" />
                      <span className="font-medium flex-1">
                        {reward?.emoji || "🎁"} {reward?.title || "Gelöschte Belohnung"}
                      </span>
                      <span className="text-muted-foreground text-xs">{r.date}</span>
                      <span className="text-xs font-medium text-yellow-600 dark:text-yellow-400">
                        -{r.starCost} ⭐
                      </span>
                    </li>
                  );
                })}
            </ul>
          </CardContent>
        </Card>
      )}

      {/* Add/Edit Reward Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={(open) => { if (!open) { setShowAddReward(false); setEditingReward(null); } }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingReward ? "Belohnung bearbeiten" : "Neue Belohnung"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div>
              <label className="text-sm font-medium mb-1.5 block">Emoji</label>
              <div className="flex flex-wrap gap-2">
                {EMOJI_OPTIONS.map((emoji) => (
                  <button
                    key={emoji}
                    className={cn(
                      "text-2xl w-10 h-10 rounded-lg border-2 flex items-center justify-center transition-colors",
                      rewardEmoji === emoji ? "border-primary bg-primary/10" : "border-transparent hover:border-muted-foreground/30"
                    )}
                    onClick={() => setRewardEmoji(emoji)}
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="text-sm font-medium mb-1.5 block">Titel</label>
              <Input
                placeholder="z.B. 30 Min. Bildschirmzeit"
                value={rewardTitle}
                onChange={(e) => setRewardTitle(e.target.value)}
              />
            </div>
            <div>
              <label className="text-sm font-medium mb-1.5 block">Beschreibung (optional)</label>
              <Input
                placeholder="Zusätzliche Details..."
                value={rewardDescription}
                onChange={(e) => setRewardDescription(e.target.value)}
              />
            </div>
            <div>
              <label className="text-sm font-medium mb-1.5 block">Kosten (Sterne)</label>
              <Input
                type="number"
                min={1}
                value={rewardCost}
                onChange={(e) => setRewardCost(Math.max(1, parseInt(e.target.value) || 1))}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => { setShowAddReward(false); setEditingReward(null); }}>
              Abbrechen
            </Button>
            <Button onClick={saveReward} disabled={!rewardTitle.trim()}>
              {editingReward ? "Speichern" : "Erstellen"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Confirm Redeem Dialog */}
      <Dialog open={!!confirmRedeem} onOpenChange={(open) => { if (!open) setConfirmRedeem(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Belohnung einlösen?</DialogTitle>
          </DialogHeader>
          {confirmRedeem && (() => {
            const child = members.find(m => m.id === confirmRedeem.childId);
            const available = getChildAvailableStars(confirmRedeem.childId);
            return (
              <div className="py-4 space-y-3 text-center">
                <span className="text-5xl block">{confirmRedeem.reward.emoji || "🎁"}</span>
                <p className="font-semibold text-lg">{confirmRedeem.reward.title}</p>
                <p className="text-muted-foreground text-sm">
                  {child?.name} möchte <span className="font-bold text-yellow-600 dark:text-yellow-400">{confirmRedeem.reward.starCost} ⭐</span> ausgeben.
                </p>
                <p className="text-sm text-muted-foreground">
                  Verbleibend: {available - confirmRedeem.reward.starCost} ⭐
                </p>
              </div>
            );
          })()}
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmRedeem(null)}>
              Abbrechen
            </Button>
            <Button onClick={() => {
              if (confirmRedeem) {
                redeemReward(confirmRedeem.reward, confirmRedeem.childId);
                setConfirmRedeem(null);
              }
            }}>
              Ja, einlösen
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
