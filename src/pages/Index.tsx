import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { format } from "date-fns";
import { Loader2 } from "lucide-react";
import type {
  CalendarEvent, ChildTask, FamilyMember, FamilySettings, MealPlan, Reward, RewardRedemption, Routine, ShoppingItem, StarHistory, StickyNote,
} from "@/types/planner";
import { AuthScreen } from "@/components/auth/AuthScreen";
import { FamilySetupScreen } from "@/components/auth/FamilySetupScreen";
import { CalendarTab } from "@/components/planner/CalendarTab";
import { EventDialog, type EventTarget } from "@/components/planner/EventDialog";
import { FamilyTab } from "@/components/planner/FamilyTab";
import { MealsTab } from "@/components/planner/MealsTab";
import { NightScreen } from "@/components/planner/NightScreen";
import { OnboardingScreen } from "@/components/planner/OnboardingScreen";
import { isCurrentNote } from "@/components/planner/PinBoard";
import { PinDialog } from "@/components/planner/PinDialog";
import { PushPermissionDialog } from "@/components/planner/PushPermissionDialog";
import { RoutinesTab } from "@/components/planner/RoutinesTab";
import { Shell, type TabType } from "@/components/planner/Shell";
import { ShoppingTab } from "@/components/planner/ShoppingTab";
import type { StarData } from "@/components/planner/StickerCard";
import { TodayTab } from "@/components/planner/TodayTab";
import { WallToday } from "@/components/planner/WallToday";
import { useToast } from "@/hooks/use-toast";
import { useAppleCalendar } from "@/hooks/useAppleCalendar";
import { useAuth } from "@/hooks/useAuth";
import { useBringSync } from "@/hooks/useBringSync";
import { useConnections } from "@/hooks/useConnections";
import { useEventActions } from "@/hooks/useEventActions";
import { useFamily } from "@/hooks/useFamily";
import { useIdle } from "@/hooks/useIdle";
import { useLocalStorage } from "@/hooks/useLocalStorage";
import { useMyIdentity } from "@/hooks/useMyIdentity";
import { useNightlyRestart } from "@/hooks/useNightlyRestart";
import { usePushNotifications } from "@/hooks/usePushNotifications";
import { useShoppingActions } from "@/hooks/useShoppingActions";
import { useShoppingHistory } from "@/hooks/useShoppingHistory";
import { useSupabaseSync } from "@/hooks/useSupabaseSync";
import { useNow, useToday } from "@/hooks/useToday";
import { useWakeLock } from "@/hooks/useWakeLock";
import { getOrCreateDeviceId, parseInviteLink } from "@/lib/familySharing";
import { isNight, useWall } from "@/lib/wall";
import { closeDay } from "@/lib/stars";
import { isSupabaseAvailable } from "@/lib/supabase";

const BACK_TO_TODAY = 2 * 60_000;
const PENDING_JOIN = "family-planner-pending-join";

const Index = () => {
  useWakeLock();
  const { toast } = useToast();
  const today = useToday();
  const [searchParams, setSearchParams] = useSearchParams();
  const [activeTab, setActiveTab] = useState<TabType>("dashboard");
  const [eventTarget, setEventTarget] = useState<EventTarget | null>(null);

  // ── Display on the wall ───────────────────────────────────────────────
  const wall = useWall();
  const now = useNow();
  const [askPin, setAskPin] = useState(false);
  const [round, setRound] = useState(0); // a new round closes whatever dialog was left open
  const idle = useIdle(BACK_TO_TODAY, !!wall, () => {
    setActiveTab("dashboard");
    setEventTarget(null);
    setAskPin(false);
    setRound((r) => r + 1);
    window.scrollTo(0, 0);
  });
  // Stays dark until the touch is over, otherwise it would hit what lies underneath
  const [dark, setDark] = useState(false);
  const night = !!wall && isNight(wall, now);
  useEffect(() => { setDark(idle && night ? true : (d) => d && night); }, [idle, night]);
  useNightlyRestart(!!wall && idle);

  // ── Account and family ────────────────────────────────────────────────
  const { authState, signIn, signUp, signOut, resetPassword } = useAuth();
  const user = authState.status === "authenticated" ? authState.user : null;
  const userId = user?.id ?? null;
  const [offlineMode, setOfflineMode] = useLocalStorage("family-planner-offline-mode", false);
  const [hasCompletedOnboarding, setHasCompletedOnboarding] = useLocalStorage("family-planner-onboarded", false);

  const {
    familyState, familyId, inviteCode, createNewFamily, joinFamily, joinFamilyByLink, leaveCurrentFamily, refreshInviteCode,
  } = useFamily(userId);
  const { myMemberId, claimedMemberIds, setIdentity, loading: identityLoading } = useMyIdentity(userId, familyId);
  const { subscribe } = usePushNotifications(familyId, userId);

  // ── Data ──────────────────────────────────────────────────────────────
  const [members, setMembers, membersReady] = useSupabaseSync<FamilyMember[]>("family_members", "family-planner-members", familyId, []);
  const [settings, setSettings] = useSupabaseSync<FamilySettings>("family_settings", "family-planner-settings", familyId, {});
  const [events, setEvents, eventsReady] = useSupabaseSync<CalendarEvent[]>("events", "family-planner-events", familyId, []);
  const [routines, setRoutines, routinesReady] = useSupabaseSync<Routine[]>("routines", "family-planner-tasks", familyId, []);
  const [lastResetDate, setLastResetDate, resetReady] = useSupabaseSync<string>("routine_reset", "family-planner-routine-reset", familyId, "");
  const [starHistory, setStarHistory, starsReady] = useSupabaseSync<StarHistory[]>("star_history", "family-planner-star-history", familyId, []);
  const [childTasks, setChildTasks] = useSupabaseSync<ChildTask[]>("child_tasks", "family-planner-child-tasks", familyId, []);
  const [rewards, setRewards] = useSupabaseSync<Reward[]>("rewards", "family-planner-rewards", familyId, []);
  const [redemptions, setRedemptions] = useSupabaseSync<RewardRedemption[]>("redemptions", "family-planner-redemptions", familyId, []);
  const [shoppingItems, setShoppingItems, shoppingReady] = useSupabaseSync<ShoppingItem[]>("shopping_items", "family-planner-shopping", familyId, []);
  const [meals, setMeals] = useSupabaseSync<MealPlan[]>("meals", "family-planner-meals", familyId, []);
  const [stickyNotes, setStickyNotes, notesReady] = useSupabaseSync<StickyNote[]>("sticky_notes", "family-planner-sticky-notes", familyId, []);

  const connections = useConnections(familyId);
  const apple = useAppleCalendar(familyId, !!connections.apple, connections.refresh);
  const { recordPurchase } = useShoppingHistory(familyId);
  const bring = useBringSync({ familyId, connected: !!connections.bring, ready: shoppingReady, items: shoppingItems, setItems: setShoppingItems, onBought: recordPurchase });
  const shopping = useShoppingActions(shoppingItems, setShoppingItems, bring);
  const eventActions = useEventActions({ events, setEvents, ready: eventsReady, members, familyId, myMemberId, apple });

  // Private events are for the people they are assigned to, never for a screen everybody sees.
  // Without an account there is only this device
  const visibleEvents = useMemo(
    () => [...events, ...apple.events].filter((e) => !e.isPrivate || (!wall && (!familyId || (myMemberId !== null && e.assignedTo.includes(myMemberId))))),
    [events, apple.events, familyId, myMemberId, wall]
  );
  const stars: StarData = { history: starHistory, routines, tasks: childTasks, redemptions, rewards };

  useEffect(() => { getOrCreateDeviceId(); }, []);

  // ── Invitations ───────────────────────────────────────────────────────
  useEffect(() => {
    if (!userId) return;
    const fromLink = searchParams.get("join_family");
    const target = fromLink ?? localStorage.getItem(PENDING_JOIN); // kept while signing up
    if (!target) return;
    localStorage.removeItem(PENDING_JOIN);
    if (fromLink) setSearchParams({}, { replace: true });
    joinFamilyByLink(target).then((error) =>
      toast(error
        ? { title: "Beitreten hat nicht geklappt", description: error, variant: "destructive" }
        : { title: "Du bist jetzt in der Familie dabei" })
    );
  }, [searchParams, userId, joinFamilyByLink, setSearchParams, toast]);

  // Links from before there were accounts carry the data themselves
  useEffect(() => {
    const param = searchParams.get("join");
    if (!param) return;
    setSearchParams({}, { replace: true });
    const data = parseInviteLink(param);
    if (!Array.isArray(data?.members) || data.members.length === 0) return;
    setMembers(data.members as FamilyMember[]);
    if (data.events) setEvents(data.events as CalendarEvent[]);
    if (data.routines) setRoutines(data.routines as Routine[]);
    if (data.shoppingItems) setShoppingItems(data.shoppingItems as ShoppingItem[]);
    if (data.meals) setMeals(data.meals as MealPlan[]);
    if (data.rewards) setRewards(data.rewards as Reward[]);
    if (data.redemptions) setRedemptions(data.redemptions as RewardRedemption[]);
    setHasCompletedOnboarding(true);
  }, [searchParams, setSearchParams, setMembers, setEvents, setRoutines, setShoppingItems, setMeals, setRewards, setRedemptions, setHasCompletedOnboarding]);

  // ── New day: keep the stars, clear the ticks ──────────────────────────
  // Only with the server's values at hand, otherwise yesterday's copy on this
  // device would clear what somebody ticked off today on another one
  const dayReady = membersReady && routinesReady && resetReady && starsReady;
  const todayKey = format(today, "yyyy-MM-dd");
  useEffect(() => {
    if (!dayReady || lastResetDate === todayKey) return;
    if (lastResetDate) {
      setStarHistory((prev) => closeDay(prev, lastResetDate, members.filter((m) => m.isChild), routines));
      setRoutines((prev) => (prev.some((r) => r.completed) ? prev.map((r) => ({ ...r, completed: false })) : prev));
    }
    setLastResetDate(todayKey);
  }, [dayReady, lastResetDate, todayKey, members, routines, setStarHistory, setRoutines, setLastResetDate]);

  useEffect(() => {
    if (notesReady) setStickyNotes((prev) => (prev.every((n) => isCurrentNote(n)) ? prev : prev.filter((n) => isCurrentNote(n))));
  }, [notesReady, todayKey, setStickyNotes]);

  // ── Screens before the app ────────────────────────────────────────────
  if (isSupabaseAvailable && authState.status === "unauthenticated" && !offlineMode) {
    return <AuthScreen onSignIn={signIn} onSignUp={signUp} onResetPassword={resetPassword} onContinueOffline={() => setOfflineMode(true)} />;
  }

  const leaveAccount = async () => {
    await signOut();
    setOfflineMode(false);
  };

  if (authState.status === "loading" || (isSupabaseAvailable && userId && familyState.status === "loading")) {
    return (
      <div role="status" aria-label="Wird geladen" className="flex min-h-dvh items-center justify-center">
        <Loader2 className="animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (isSupabaseAvailable && userId && familyState.status === "no_family") {
    return (
      <FamilySetupScreen
        onCreateFamily={async (name) => {
          const ok = await createNewFamily(name);
          if (ok) setSettings((s) => ({ ...s, familyName: name }));
          return ok;
        }}
        onJoinFamily={joinFamily}
        onSignOut={leaveAccount}
      />
    );
  }

  if (!hasCompletedOnboarding && members.length === 0) {
    return <OnboardingScreen onComplete={(list) => { setMembers(list); setHasCompletedOnboarding(true); }} />;
  }

  const navigate = (tab: TabType) => {
    if (wall && tab === "family" && activeTab !== "family") return setAskPin(true);
    setActiveTab(tab);
    window.scrollTo(0, 0);
  };

  const Overview = wall ? WallToday : TodayTab;

  return (
    <Shell
      active={activeTab} onNavigate={navigate} offline={!familyId}
      familyName={settings.familyName || "Familienplaner"} familyPhoto={settings.familyPhoto}
    >
      {activeTab === "dashboard" && (
        <Overview
          key={round}
          members={members} events={visibleEvents} actions={eventActions} stars={stars} setRoutines={setRoutines} setTasks={setChildTasks}
          shopping={shoppingItems} meals={meals} notes={stickyNotes} setNotes={setStickyNotes} onNavigate={navigate} onOpen={setEventTarget}
        />
      )}
      {activeTab === "calendar" && (
        <CalendarTab members={members} events={visibleEvents} ownEvents={events} setEvents={setEvents} actions={eventActions} onOpen={setEventTarget} showChanges={!!myMemberId} />
      )}
      {activeTab === "routines" && (
        <RoutinesTab
          members={members} stars={stars} setRoutines={setRoutines} setTasks={setChildTasks}
          setHistory={setStarHistory} setRewards={setRewards} setRedemptions={setRedemptions}
        />
      )}
      {activeTab === "shopping" && (
        <ShoppingTab members={members} items={shoppingItems} actions={shopping} bring={bring} familyId={familyId} meals={meals} events={visibleEvents} />
      )}
      {activeTab === "meals" && <MealsTab members={members} meals={meals} setMeals={setMeals} shopping={shopping} familyId={familyId} />}
      {activeTab === "family" && (
        <FamilyTab
          members={members} setMembers={setMembers} settings={settings} setSettings={setSettings} events={events} setEvents={setEvents}
          shopping={shoppingItems} setShopping={setShoppingItems} connections={connections}
          bring={bring} google={eventActions.google} apple={apple} familyId={familyId} userId={userId}
          inviteCode={inviteCode} onRegenerateInviteCode={refreshInviteCode} onLeaveFamily={leaveCurrentFamily}
          myMemberId={myMemberId} claimedMemberIds={claimedMemberIds} identityLoading={identityLoading} onSetIdentity={setIdentity}
          account={{
            userEmail: user?.email ?? null, familyId, onSignOut: leaveAccount, onSignIn: () => setOfflineMode(false), onAccountDeleted: leaveAccount,
            exportData: {
              familyMembers: members, events, routines, shoppingItems, meals, childTasks, rewards, redemptions, starHistory, stickyNotes, familySettings: settings,
            },
          }}
        />
      )}

      <EventDialog target={eventTarget} members={members} myMemberId={myMemberId} actions={eventActions} onClose={() => setEventTarget(null)} />
      {familyId && !wall && <PushPermissionDialog onAccept={subscribe} />}
      {wall && (
        <PinDialog
          open={askPin} pin={wall.pin} onClose={() => setAskPin(false)}
          onCorrect={() => { setAskPin(false); setActiveTab("family"); window.scrollTo(0, 0); }}
        />
      )}
      {dark && <NightScreen onWake={() => setDark(false)} />}
    </Shell>
  );
};

export default Index;
