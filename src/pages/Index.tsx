import { useState, useEffect } from "react";
import { TabNavigation, MobileTabBar, TabType } from "@/components/planner/TabNavigation";
import { PushPermissionDialog } from "@/components/planner/PushPermissionDialog";
import { DashboardTab } from "@/components/planner/DashboardTab";
import { CalendarTab } from "@/components/planner/CalendarTab";
import { RoutinesTab } from "@/components/planner/RoutinesTab";
import { RewardsTab } from "@/components/planner/RewardsTab";
import { ShoppingTab } from "@/components/planner/ShoppingTab";
import { MealsTab } from "@/components/planner/MealsTab";
import { FamilyTab } from "@/components/planner/FamilyTab";
import { OnboardingScreen } from "@/components/planner/OnboardingScreen";
import { AuthScreen } from "@/components/auth/AuthScreen";
import { FamilySetupScreen } from "@/components/auth/FamilySetupScreen";
import {
  FamilyMember, FamilySettings, CalendarEvent, Routine,
  ShoppingItem, MealPlan, StarHistory, ChildTask, Reward,
  RewardRedemption, StickyNote,
} from "@/types/planner";
import { Users, Moon, Sun, LogOut, CloudOff, Cloud } from "lucide-react";
import { useLocalStorage } from "@/hooks/useLocalStorage";
import { useSupabaseSync } from "@/hooks/useSupabaseSync";
import { useAuth } from "@/hooks/useAuth";
import { useFamily } from "@/hooks/useFamily";
import { useMyIdentity } from "@/hooks/useMyIdentity";
import { usePushNotifications } from "@/hooks/usePushNotifications";
import { useDarkMode } from "@/hooks/useDarkMode";
import { useWakeLock } from "@/hooks/useWakeLock";
import { format, startOfDay } from "date-fns";
import { parseInviteLink, getOrCreateDeviceId } from "@/lib/familySharing";
import { useSearchParams } from "react-router-dom";
import { useToast } from "@/hooks/use-toast";
import { isSupabaseAvailable } from "@/lib/supabase";
import {
  Tooltip, TooltipContent, TooltipProvider, TooltipTrigger,
} from "@/components/ui/tooltip";

const Index = () => {
  useWakeLock();
  const [isDark, setIsDark] = useDarkMode();
  const [activeTab, setActiveTab] = useState<TabType>("dashboard");
  const [searchParams, setSearchParams] = useSearchParams();
  const { toast } = useToast();

  // ── Auth ──────────────────────────────────────────────────────────────
  const { authState, signIn, signUp, signOut, resetPassword } = useAuth();
  const userId = authState.status === "authenticated" ? authState.user.id : null;
  const userEmail = authState.status === "authenticated" ? authState.user.email : null;

  // ── Family ────────────────────────────────────────────────────────────
  const {
    familyState,
    familyId,
    inviteCode,
    createNewFamily,
    joinFamily,
    joinFamilyByLink,
    leaveCurrentFamily,
    refreshInviteCode,
  } = useFamily(userId);

  // Offline mode
  const [offlineMode, setOfflineMode] = useLocalStorage<boolean>(
    "family-planner-offline-mode", false
  );

  // ── Identity ──────────────────────────────────────────────────────────────
  const { myMemberId, claimedMemberIds, setIdentity, loading: identityLoading } = useMyIdentity(userId, familyId);

  // ── Push notifications ──────────────────────────────────────────────────
  const { subscribe } = usePushNotifications(familyId, userId);
  const [familyMembers, setFamilyMembers] = useSupabaseSync<FamilyMember[]>(
    "family_members", "family-planner-members", familyId, []
  );
  const [hasCompletedOnboarding, setHasCompletedOnboarding] =
    useLocalStorage<boolean>("family-planner-onboarded", false);
  const [events, setEvents] = useSupabaseSync<CalendarEvent[]>(
    "events", "family-planner-events", familyId, []
  );
  const [routines, setRoutines] = useSupabaseSync<Routine[]>(
    "routines", "family-planner-tasks", familyId, []
  );
  const [shoppingItems, setShoppingItems] = useSupabaseSync<ShoppingItem[]>(
    "shopping_items", "family-planner-shopping", familyId, []
  );
  const [meals, setMeals] = useSupabaseSync<MealPlan[]>(
    "meals", "family-planner-meals", familyId, []
  );
  const [lastResetDate, setLastResetDate] = useSupabaseSync<string>(
    "routine_reset", "family-planner-routine-reset", familyId, ""
  );
  const [starHistory, setStarHistory] = useSupabaseSync<StarHistory[]>(
    "star_history", "family-planner-star-history", familyId, []
  );
  const [childTasks, setChildTasks] = useSupabaseSync<ChildTask[]>(
    "child_tasks", "family-planner-child-tasks", familyId, []
  );
  const [rewards, setRewards] = useSupabaseSync<Reward[]>(
    "rewards", "family-planner-rewards", familyId, []
  );
  const [redemptions, setRedemptions] = useSupabaseSync<RewardRedemption[]>(
    "redemptions", "family-planner-redemptions", familyId, []
  );
  const [familySettings, setFamilySettings] = useSupabaseSync<FamilySettings>(
    "family_settings", "family-planner-settings", familyId, {}
  );
  const [stickyNotes, setStickyNotes] = useSupabaseSync<StickyNote[]>(
    "sticky_notes", "family-planner-sticky-notes", familyId, []
  );

  useEffect(() => { getOrCreateDeviceId(); }, []);

  // ── Handle pending join_family after login/registration ─────────────
  useEffect(() => {
    if (!userId) return;
    const pending = localStorage.getItem("family-planner-pending-join");
    if (!pending) return;
    localStorage.removeItem("family-planner-pending-join");
    joinFamilyByLink(pending).then((error) => {
      if (!error) {
        toast({ title: "Familie beigetreten! 🎉", description: "Du hast dich erfolgreich der Familie angeschlossen." });
      }
    });
  }, [userId, joinFamilyByLink, toast]);

  // ── Handle ?join_family=FAMILY_ID (direct invite link) ───────────────
  useEffect(() => {
    const joinFamilyParam = searchParams.get("join_family");
    if (!joinFamilyParam || !userId) return;

    // Clear the URL param immediately
    setSearchParams({}, { replace: true });

    // Join the family directly
    joinFamilyByLink(joinFamilyParam).then((error) => {
      if (error) {
        toast({ title: "Fehler beim Beitreten", description: error, variant: "destructive" });
      } else {
        toast({ title: "Familie beigetreten! 🎉", description: "Du hast dich erfolgreich der Familie angeschlossen." });
      }
    });
  }, [searchParams, userId, joinFamilyByLink, setSearchParams, toast]);

  // ── Handle legacy invite link (?join=...) ────────────────────────────
  useEffect(() => {
    const joinParam = searchParams.get("join");
    if (joinParam) {
      const data = parseInviteLink(joinParam);
      if (data?.members && Array.isArray(data.members) && data.members.length > 0) {
        setFamilyMembers(data.members as FamilyMember[]);
        if (data.events) setEvents(data.events as CalendarEvent[]);
        if (data.routines) setRoutines(data.routines as Routine[]);
        if (data.shoppingItems) setShoppingItems(data.shoppingItems as ShoppingItem[]);
        if (data.meals) setMeals(data.meals as MealPlan[]);
        if (data.rewards) setRewards(data.rewards as Reward[]);
        if (data.redemptions) setRedemptions(data.redemptions as RewardRedemption[]);
        setHasCompletedOnboarding(true);
        toast({ title: "Familie beigetreten! 🎉", description: `${(data.members as FamilyMember[]).length} Familienmitglieder synchronisiert.` });
      }
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams, setFamilyMembers, setHasCompletedOnboarding, toast, setEvents, setRoutines, setShoppingItems, setMeals, setRewards, setRedemptions]);

  // ── Daily routine reset ───────────────────────────────────────────────
  useEffect(() => {
    const todayStr = format(startOfDay(new Date()), "yyyy-MM-dd");
    if (lastResetDate !== todayStr) {
      if (lastResetDate && routines.length > 0) {
        const childMembers = familyMembers.filter((m) => m.isChild);
        const newHistory: StarHistory[] = childMembers
          .map((child) => {
            const childMorning = routines.filter((r) => r.routineTime === "morning" && r.assignedTo === child.id);
            const childEvening = routines.filter((r) => r.routineTime === "evening" && r.assignedTo === child.id);
            return {
              date: lastResetDate, childId: child.id,
              morningTotal: childMorning.length, morningCompleted: childMorning.filter((r) => r.completed).length,
              eveningTotal: childEvening.length, eveningCompleted: childEvening.filter((r) => r.completed).length,
            };
          })
          .filter((h) => h.morningTotal > 0 || h.eveningTotal > 0);
        if (newHistory.length > 0) {
          setStarHistory((prev) => [...prev.filter((h) => h.date !== lastResetDate), ...newHistory]);
        }
      }
      setRoutines((prev) => prev.map((r) => ({ ...r, completed: false })));
      setLastResetDate(todayStr);
    }
  }, [lastResetDate, setLastResetDate, setRoutines, familyMembers, routines, setStarHistory]);

  // ── Auth gate ─────────────────────────────────────────────────────────
  if (isSupabaseAvailable && authState.status === "unauthenticated" && !offlineMode) {
    return (
      <AuthScreen
        onSignIn={signIn}
        onSignUp={signUp}
        onResetPassword={resetPassword}
        onContinueOffline={() => setOfflineMode(true)}
      />
    );
  }

  if (authState.status === "loading") {
    return (
      <div className="min-h-[100dvh] flex items-center justify-center bg-background">
        <div className="h-8 w-8 rounded-full border-4 border-primary border-t-transparent animate-spin" />
      </div>
    );
  }

  // ── Family setup gate ─────────────────────────────────────────────────
  if (isSupabaseAvailable && userId && (familyState.status === "loading" || familyState.status === "no_family")) {
    return (
      <FamilySetupScreen
        loading={familyState.status === "loading"}
        onCreateFamily={async (name?: string) => {
          const ok = await createNewFamily(name);
          if (ok && name) {
            setFamilySettings((s: FamilySettings) => ({ ...s, familyName: name }));
          }
          return ok;
        }}
        onJoinFamily={joinFamily}
        onSignOut={async () => { await signOut(); setOfflineMode(false); }}
      />
    );
  }

  // ── Onboarding ────────────────────────────────────────────────────────
  if (!hasCompletedOnboarding && familyMembers.length === 0) {
    return (
      <OnboardingScreen
        onComplete={(members) => {
          setFamilyMembers(members);
          setHasCompletedOnboarding(true);
        }}
      />
    );
  }

  const isAuthenticated = authState.status === "authenticated";

  // Derived: are there any children in the family?
  const hasChildren = familyMembers.some((m) => m.isChild);

  // If the active tab requires children but there are none, fall back to dashboard
  const safeActiveTab: TabType = (!hasChildren && activeTab === "rewards") ? "dashboard" : activeTab;

  const renderActiveTab = () => {
    switch (safeActiveTab) {
      case "dashboard":
        return (
          <DashboardTab
            members={familyMembers} events={events} routines={routines}
            shoppingItems={shoppingItems} meals={meals}
            onEventsChange={setEvents} onRoutinesChange={setRoutines}
            starHistory={starHistory} childTasks={childTasks}
            onChildTasksChange={setChildTasks} familySettings={familySettings}
            stickyNotes={stickyNotes} onStickyNotesChange={setStickyNotes}
            onTabChange={setActiveTab}
          />
        );
      case "calendar":
        return <CalendarTab members={familyMembers} events={events} onEventsChange={setEvents} myMemberId={myMemberId} familyId={familyId} />;
      case "routines":
        return (
          <RoutinesTab
            members={familyMembers} routines={routines} onRoutinesChange={setRoutines}
            childTasks={childTasks} onChildTasksChange={setChildTasks}
          />
        );
      case "rewards":
        return (
          <RewardsTab
            members={familyMembers} starHistory={starHistory} routines={routines}
            childTasks={childTasks} rewards={rewards} onRewardsChange={setRewards}
            redemptions={redemptions} onRedemptionsChange={setRedemptions}
          />
        );
      case "shopping":
        return <ShoppingTab members={familyMembers} items={shoppingItems} onItemsChange={setShoppingItems} familyId={familyId} meals={meals} events={events} />;
      case "meals":
        return (
          <MealsTab
            members={familyMembers} meals={meals} onMealsChange={setMeals}
            onAddShoppingItems={(items) => setShoppingItems([...shoppingItems, ...items])}
            onUpdateShoppingItems={(updater) => setShoppingItems((prev) => updater(prev))}
          />
        );
      case "family":
        return (
          <FamilyTab
            members={familyMembers} onMembersChange={setFamilyMembers}
            familySettings={familySettings} onFamilySettingsChange={setFamilySettings}
            events={events} onEventsChange={setEvents} routines={routines}
            shoppingItems={shoppingItems} meals={meals} rewards={rewards}
            redemptions={redemptions}
            inviteCode={inviteCode}
            onRegenerateInviteCode={refreshInviteCode}
            onLeaveFamily={leaveCurrentFamily}
            userEmail={userEmail}
            familyId={familyId}
            userId={userId}
            memberId={myMemberId}
            onSetIdentity={setIdentity}
            identityLoading={identityLoading}
            claimedMemberIds={claimedMemberIds}
            onAccountDeleted={async () => { await signOut(); setOfflineMode(false); }}
            starHistory={starHistory}
            childTasks={childTasks}
            stickyNotes={stickyNotes}
          />
        );
      default:
        return null;
    }
  };

  return (
    <div className="min-h-[100dvh] flex flex-col bg-background">
      <header className="border-b bg-card/80 backdrop-blur-sm sticky top-0 z-50 shrink-0"
        style={{ paddingTop: "env(safe-area-inset-top, 0px)" }}>
        <div className="container mx-auto px-3 py-2 md:px-4 md:py-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 md:gap-3 min-w-0">
              <div className="h-8 w-8 md:h-10 md:w-10 rounded-xl bg-primary flex items-center justify-center shrink-0 overflow-hidden">
                {familySettings.familyPhoto ? (
                  <img
                    src={familySettings.familyPhoto}
                    alt="Familienfoto"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <Users className="h-4 w-4 md:h-5 md:w-5 text-primary-foreground" />
                )}
              </div>
              <div className="min-w-0">
                <h1 className="font-bold text-foreground leading-tight truncate text-sm md:text-base lg:text-xl max-w-[140px] md:max-w-[200px] lg:max-w-none">
                  {familySettings.familyName || "Familienplaner"}
                </h1>
                {!familySettings.familyName && (
                  <p className="text-xs md:text-sm text-muted-foreground hidden sm:block">
                    Organisiert euer Familienleben gemeinsam
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2 md:gap-3 shrink-0">
              <div className="hidden lg:block">
                <TabNavigation activeTab={safeActiveTab} onTabChange={setActiveTab} hasChildren={hasChildren} />
              </div>

              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <div className="p-2 rounded-lg text-muted-foreground cursor-default">
                      {isAuthenticated && familyId ? <Cloud className="h-4 w-4 text-primary" /> : <CloudOff className="h-4 w-4" />}
                    </div>
                  </TooltipTrigger>
                  <TooltipContent>
                    {isAuthenticated && familyId ? `Synchronisiert als ${userEmail}` : "Nur lokal gespeichert"}
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>

              {isAuthenticated && (
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <button
                        onClick={async () => { await signOut(); setOfflineMode(false); }}
                        className="p-2 md:p-2.5 rounded-lg bg-card border text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
                        aria-label="Abmelden"
                      >
                        <LogOut className="h-4 w-4" />
                      </button>
                    </TooltipTrigger>
                    <TooltipContent>Abmelden</TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              )}

              <button
                onClick={() => setIsDark(!isDark)}
                className="p-2 md:p-2.5 rounded-lg bg-card border text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
                aria-label="Toggle dark mode"
              >
                {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-3 py-3 md:px-4 md:py-6 flex-1" style={{ paddingBottom: window.innerWidth < 1024 ? "calc(80px + env(safe-area-inset-bottom, 0px))" : undefined }}>
        {renderActiveTab()}
      </main>

      {/* Mobile bottom navigation — always rendered last, fixed position */}
      {/* Push permission dialog — shown once on first launch when authenticated */}
      {isAuthenticated && familyId && (
        <PushPermissionDialog
          onAccept={async () => { await subscribe(); }}
          onDecline={() => {}}
        />
      )}

      <MobileTabBar activeTab={safeActiveTab} onTabChange={setActiveTab} hasChildren={hasChildren} />
    </div>
  );
};

export default Index;
