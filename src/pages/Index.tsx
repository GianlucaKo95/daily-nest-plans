import { useState, useEffect } from "react";
import { TabNavigation, TabType } from "@/components/planner/TabNavigation";
import { DashboardTab } from "@/components/planner/DashboardTab";
import { CalendarTab } from "@/components/planner/CalendarTab";
import { RoutinesTab } from "@/components/planner/RoutinesTab";
import { RewardsTab } from "@/components/planner/RewardsTab";
import { ShoppingTab } from "@/components/planner/ShoppingTab";
import { MealsTab } from "@/components/planner/MealsTab";
import { FamilyTab } from "@/components/planner/FamilyTab";
import { FamilyMember, CalendarEvent, Routine, ShoppingItem, MealPlan, StarHistory, ChildTask, Reward, RewardRedemption } from "@/types/planner";
import { Users, Moon, Sun } from "lucide-react";
import { useLocalStorage } from "@/hooks/useLocalStorage";
import { useDarkMode } from "@/hooks/useDarkMode";
import { format, startOfDay } from "date-fns";

const Index = () => {
  const [isDark, setIsDark] = useDarkMode();
  const [activeTab, setActiveTab] = useState<TabType>("dashboard");
  const [familyMembers, setFamilyMembers] = useLocalStorage<FamilyMember[]>("family-planner-members", []);
  const [events, setEvents] = useLocalStorage<CalendarEvent[]>("family-planner-events", []);
  const [routines, setRoutines] = useLocalStorage<Routine[]>("family-planner-tasks", []);
  const [shoppingItems, setShoppingItems] = useLocalStorage<ShoppingItem[]>("family-planner-shopping", []);
  const [meals, setMeals] = useLocalStorage<MealPlan[]>("family-planner-meals", []);
  const [lastResetDate, setLastResetDate] = useLocalStorage<string>("family-planner-routine-reset", "");
  const [starHistory, setStarHistory] = useLocalStorage<StarHistory[]>("family-planner-star-history", []);
  const [childTasks, setChildTasks] = useLocalStorage<ChildTask[]>("family-planner-child-tasks", []);
  const [rewards, setRewards] = useLocalStorage<Reward[]>("family-planner-rewards", []);
  const [redemptions, setRedemptions] = useLocalStorage<RewardRedemption[]>("family-planner-redemptions", []);

  // Reset routines daily and save star history
  useEffect(() => {
    const todayStr = format(startOfDay(new Date()), "yyyy-MM-dd");
    if (lastResetDate !== todayStr) {
      // Save yesterday's stars before resetting
      if (lastResetDate && routines.length > 0) {
        const childMembers = familyMembers.filter(m => m.isChild);
        const newHistory: StarHistory[] = childMembers.map(child => {
          const childMorning = routines.filter(r => r.routineTime === "morning" && r.assignedTo === child.id);
          const childEvening = routines.filter(r => r.routineTime === "evening" && r.assignedTo === child.id);
          return {
            date: lastResetDate,
            childId: child.id,
            morningTotal: childMorning.length,
            morningCompleted: childMorning.filter(r => r.completed).length,
            eveningTotal: childEvening.length,
            eveningCompleted: childEvening.filter(r => r.completed).length,
          };
        }).filter(h => h.morningTotal > 0 || h.eveningTotal > 0);
        
        if (newHistory.length > 0) {
          setStarHistory(prev => [...prev.filter(h => h.date !== lastResetDate), ...newHistory]);
        }
      }
      setRoutines((prev) => prev.map((r) => ({ ...r, completed: false })));
      setLastResetDate(todayStr);
    }
  }, [lastResetDate, setLastResetDate, setRoutines, familyMembers, routines, setStarHistory]);

  const renderActiveTab = () => {
    switch (activeTab) {
      case "dashboard":
        return (
          <DashboardTab
            members={familyMembers}
            events={events}
            routines={routines}
            shoppingItems={shoppingItems}
            meals={meals}
            onEventsChange={setEvents}
            onRoutinesChange={setRoutines}
            starHistory={starHistory}
            childTasks={childTasks}
            onChildTasksChange={setChildTasks}
          />
        );
      case "calendar":
        return (
          <CalendarTab
            members={familyMembers}
            events={events}
            onEventsChange={setEvents}
          />
        );
      case "routines":
        return (
          <RoutinesTab
            members={familyMembers}
            routines={routines}
            onRoutinesChange={setRoutines}
            childTasks={childTasks}
            onChildTasksChange={setChildTasks}
          />
        );
      case "rewards":
        return (
          <RewardsTab
            members={familyMembers}
            starHistory={starHistory}
            rewards={rewards}
            onRewardsChange={setRewards}
            redemptions={redemptions}
            onRedemptionsChange={setRedemptions}
          />
        );
      case "shopping":
        return (
          <ShoppingTab
            members={familyMembers}
            items={shoppingItems}
            onItemsChange={setShoppingItems}
          />
        );
      case "meals":
        return (
          <MealsTab
            members={familyMembers}
            meals={meals}
            onMealsChange={setMeals}
            onAddShoppingItems={(items) => setShoppingItems([...shoppingItems, ...items])}
          />
        );
      case "family":
        return <FamilyTab members={familyMembers} onMembersChange={setFamilyMembers} />;
      default:
        return (
          <DashboardTab
            members={familyMembers}
            events={events}
            routines={routines}
            shoppingItems={shoppingItems}
            meals={meals}
            onEventsChange={setEvents}
            onRoutinesChange={setRoutines}
            starHistory={starHistory}
            childTasks={childTasks}
            onChildTasksChange={setChildTasks}
          />
        );
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card/80 backdrop-blur-sm sticky top-0 z-10">
        <div className="container mx-auto px-4 py-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-primary flex items-center justify-center">
                <Users className="h-5 w-5 text-primary-foreground" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-foreground">
                  Familienplaner
                </h1>
                <p className="text-sm text-muted-foreground">
                  Organisiert euer Familienleben gemeinsam
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <TabNavigation activeTab={activeTab} onTabChange={setActiveTab} />
              <button
                onClick={() => setIsDark(!isDark)}
                className="p-2.5 rounded-lg bg-card border text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
                aria-label="Toggle dark mode"
              >
                {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-6">
        {renderActiveTab()}
      </main>
    </div>
  );
};

export default Index;
