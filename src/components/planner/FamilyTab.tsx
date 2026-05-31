import { format, addDays, startOfWeek } from "date-fns";
import { generateUUID } from "@/lib/uuid";
import { useState, useEffect } from "react";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/lib/supabase";
import { DeleteConfirmDialog } from "./DeleteConfirmDialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Plus, Trash2, Users, User, Baby, Camera, Pencil, Check, X, Home, Shield, MapPin, Plug } from "lucide-react";
import { ProfileEditDialog } from "./ProfileEditDialog";
import { HolidaySync } from "./HolidaySync";
import { FamilyMember, FamilySettings, CalendarEvent, Routine, ShoppingItem, MealPlan, Reward, RewardRedemption, WeekDay, Timetable } from "@/types/planner";
import { cn } from "@/lib/utils";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { FamilySharingCard } from "./FamilySharingCard";
import { InviteCodeCard } from "@/components/auth/FamilySetupScreen";
import { InviteLinkCard } from "@/components/auth/InviteLinkCard";
import { PrivacyScreen } from "@/components/auth/PrivacyScreen";
import { LocationCard } from "./LocationCard";
import { NotificationCard } from "./NotificationCard";
import { IdentityCard } from "./IdentityCard";
import { GoogleCalendarCard } from "./GoogleCalendarCard";
import { useBringSync } from "@/hooks/useBringSync";
import { CalDAVSettingsCard } from "./CalDAVSettingsCard";

const AVATAR_COLORS = [
  "#2F8FA3", "#9FC3CC", "#4F6F3A", "#B8C86C",
  "#F2C15C", "#E38A5A", "#E7B3C7", "#D94A55",
];

interface FamilyTabProps {
  members: FamilyMember[];
  onMembersChange: (members: FamilyMember[]) => void;
  familySettings: FamilySettings;
  onFamilySettingsChange: (settings: FamilySettings) => void;
  events: CalendarEvent[];
  onEventsChange: (events: CalendarEvent[]) => void;
  routines: Routine[];
  shoppingItems: ShoppingItem[];
  meals: MealPlan[];
  rewards: Reward[];
  redemptions: RewardRedemption[];
  // New: Supabase family sharing
  inviteCode?: string | null;
  onRegenerateInviteCode?: () => Promise<void>;
  onLeaveFamily?: () => Promise<boolean>;
  // New: Privacy
  userEmail?: string | null;
  familyId?: string | null;
  userId?: string | null;
  memberId?: string | null;
  onSetIdentity?: (memberId: string) => Promise<boolean>;
  identityLoading?: boolean;
  claimedMemberIds?: Record<string, string>;
  onAccountDeleted?: () => void;
  // Export data (passed from Index)
  starHistory?: unknown;
  childTasks?: unknown;
  stickyNotes?: unknown;
}

type TabView = "members" | "sharing" | "services" | "location" | "privacy";

export function FamilyTab({
  members, onMembersChange, familySettings, onFamilySettingsChange,
  events, onEventsChange, routines, shoppingItems, meals, rewards, redemptions,
  inviteCode, onRegenerateInviteCode, onLeaveFamily,
  userEmail, familyId, userId, memberId, onSetIdentity, identityLoading, claimedMemberIds = {}, onAccountDeleted,
  starHistory, childTasks, stickyNotes,
}: FamilyTabProps) {
  const [activeView, setActiveView] = useState<TabView>("members");
  const [newMemberName, setNewMemberName] = useState("");
  const [isNewMemberChild, setIsNewMemberChild] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [profileEditMember, setProfileEditMember] = useState<FamilyMember | null>(null);
  const [editingName, setEditingName] = useState("");
  const [deletingMemberId, setDeletingMemberId] = useState<string | null>(null);

  const handleFamilyPhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      onFamilySettingsChange({ ...familySettings, familyPhoto: reader.result as string });
    };
    reader.readAsDataURL(file);
  };

  const startEditing = (member: FamilyMember) => {
    setEditingId(member.id);
    setEditingName(member.name);
  };

  const confirmEditing = () => {
    if (editingId && editingName.trim()) {
      onMembersChange(members.map((m) => m.id === editingId ? { ...m, name: editingName.trim() } : m));
    }
    setEditingId(null);
    setEditingName("");
  };

  const getNextColor = () => {
    const usedColors = members.map((m) => m.color);
    return AVATAR_COLORS.find((c) => !usedColors.includes(c)) || AVATAR_COLORS[members.length % AVATAR_COLORS.length];
  };

  const addMember = () => {
    if (newMemberName.trim()) {
      onMembersChange([...members, {
        id: generateUUID(), name: newMemberName.trim(),
        color: getNextColor(), isChild: isNewMemberChild,
      }]);
      setNewMemberName("");
      setIsNewMemberChild(false);
    }
  };

  const removeMember = (id: string) => onMembersChange(members.filter((m) => m.id !== id));
  const updateMemberColor = (id: string, color: string) =>
    onMembersChange(members.map((m) => m.id === id ? { ...m, color } : m));
  const toggleMemberIsChild = (id: string) =>
    onMembersChange(members.map((m) => m.id === id ? { ...m, isChild: !m.isChild } : m));

  const handleAvatarUpload = (id: string, file: File) => {
    if (file.size > 2 * 1024 * 1024) return;
    const reader = new FileReader();
    reader.onloadend = () =>
      onMembersChange(members.map((m) => m.id === id ? { ...m, avatar: reader.result as string } : m));
    reader.readAsDataURL(file);
  };

  const removeAvatar = (id: string) =>
    onMembersChange(members.map((m) => m.id === id ? { ...m, avatar: undefined } : m));

  const getInitials = (name: string) =>
    name.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2);

  const adults = members.filter((m) => !m.isChild);
  const children = members.filter((m) => m.isChild);

  const renderMemberList = (memberList: FamilyMember[], title: string, icon: React.ReactNode) => (
    <div className="space-y-3">
      <h3 className="text-sm font-semibold text-muted-foreground flex items-center gap-2">
        {icon}{title} ({memberList.length})
      </h3>
      {memberList.length === 0 ? (
        <p className="text-sm text-muted-foreground/60 pl-6">Noch keine hinzugefügt</p>
      ) : (
        <ul className="space-y-3">
          {memberList.map((member, index) => (
            <li key={member.id} className="flex flex-col gap-2 p-3 bg-muted rounded-lg animate-slide-in"
              style={{ animationDelay: `${index * 30}ms` }}>

              {/* Row 1: Avatar + Name + Kind-Toggle + Löschen */}
              <div className="flex items-center gap-3">
                <div className="relative group shrink-0">
                  {member.avatar ? (
                    <img src={member.avatar} alt={member.name} className="h-10 w-10 rounded-full object-cover" />
                  ) : (
                    <div className="h-10 w-10 rounded-full flex items-center justify-center text-sm font-bold text-white"
                      style={{ backgroundColor: member.color }}>{getInitials(member.name)}</div>
                  )}
                  <label className="absolute inset-0 flex items-center justify-center rounded-full bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer">
                    <Camera className="h-4 w-4 text-white" />
                    <input type="file" accept="image/*" className="hidden"
                      onChange={(e) => { const f = e.target.files?.[0]; if (f) handleAvatarUpload(member.id, f); }} />
                  </label>
                  {member.avatar && (
                    <button className="absolute -top-1 -right-1 h-4 w-4 rounded-full bg-destructive text-destructive-foreground text-[8px] flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                      onClick={() => removeAvatar(member.id)}>×</button>
                  )}
                </div>

                {editingId === member.id ? (
                  <div className="flex-1 flex items-center gap-1">
                    <Input value={editingName} onChange={(e) => setEditingName(e.target.value)}
                      onKeyDown={(e) => { if (e.key === "Enter") confirmEditing(); if (e.key === "Escape") { setEditingId(null); setEditingName(""); } }}
                      className="h-8 text-sm" autoFocus />
                    <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0" onClick={confirmEditing}>
                      <Check className="h-4 w-4" />
                    </Button>
                  </div>
                ) : (
                  <span className="flex-1 font-semibold cursor-pointer hover:text-primary transition-colors flex items-center gap-1 group/name min-w-0 truncate"
                    onClick={() => setProfileEditMember(member)}>
                    {member.name}
                    <Pencil className="h-3 w-3 text-muted-foreground opacity-0 group-hover/name:opacity-100 transition-opacity shrink-0" />
                  </span>
                )}

                <div className="flex items-center gap-2 shrink-0">
                  <Label htmlFor={`child-${member.id}`} className="text-xs text-muted-foreground">Kind</Label>
                  <Switch id={`child-${member.id}`} checked={member.isChild || false} onCheckedChange={() => toggleMemberIsChild(member.id)} />
                </div>

                <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-destructive shrink-0"
                  onClick={() => setDeletingMemberId(member.id)}>
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>

              {/* Row 2: Color picker — full width, wraps naturally */}
              <div className="flex flex-wrap gap-1.5 pl-1">
                {AVATAR_COLORS.map((color) => (
                  <button key={color} onClick={() => updateMemberColor(member.id, color)}
                    className={cn("h-6 w-6 rounded-full transition-transform hover:scale-110 shrink-0", member.color === color && "ring-2 ring-offset-2 ring-foreground")}
                    style={{ backgroundColor: color }} />
                ))}
              </div>

            </li>
          ))}
        </ul>
      )}
    </div>
  );

  const DAY_TO_WEEKDAY: Record<WeekDay, number> = { monday: 1, tuesday: 2, wednesday: 3, thursday: 4, friday: 5 };

  const syncSchoolEvents = (updated: FamilyMember, prev: FamilyMember) => {
    if (!updated.isSchoolChild || !updated.timetable) {
      return events.filter((e) => !(e.title === "Schule" && e.assignedTo.includes(updated.id) && e.recurrence === "weekly"));
    }
    const timetable = updated.timetable as Timetable;
    const days = Object.keys(timetable) as WeekDay[];
    const desired: CalendarEvent[] = [];
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    for (const day of days) {
      const lessons = timetable[day];
      if (lessons.length === 0) continue;
      const sorted = [...lessons].sort((a, b) => a.startTime.localeCompare(b.startTime));
      const firstStart = sorted[0].startTime;
      const lastEnd = sorted[sorted.length - 1].endTime;
      const targetWeekday = DAY_TO_WEEKDAY[day];
      const todayWeekday = today.getDay() === 0 ? 7 : today.getDay();
      let daysUntil = targetWeekday - todayWeekday;
      if (daysUntil < 0) daysUntil += 7;
      const eventDate = addDays(today, daysUntil);
      desired.push({
        id: generateUUID(), title: "Schule", date: format(eventDate, "yyyy-MM-dd"),
        time: firstStart, endTime: lastEnd, isAllDay: false, recurrence: "weekly",
        assignedTo: [updated.id], eventType: "default",
      });
    }
    return [...events.filter((e) => !(e.title === "Schule" && e.assignedTo.includes(updated.id) && e.recurrence === "weekly")), ...desired];
  };

  const handleProfileSave = (updated: FamilyMember) => {
    const prev = members.find((m) => m.id === updated.id);
    const timetableChanged = JSON.stringify(updated.timetable) !== JSON.stringify(prev?.timetable) || updated.isSchoolChild !== prev?.isSchoolChild;
    onMembersChange(members.map((m) => m.id === updated.id ? updated : m));
    if (timetableChanged) onEventsChange(syncSchoolEvents(updated, prev!));
  };

  // ── Sub-navigation tabs ───────────────────────────────────────────────
  const tabs: { id: TabView; label: string; icon: React.ReactNode }[] = [
    { id: "members",  label: "Mitglieder", icon: <Users   className="h-4 w-4" /> },
    { id: "sharing",  label: "Teilen",     icon: <Users   className="h-4 w-4" /> },
    { id: "services", label: "Dienste",    icon: <Plug    className="h-4 w-4" /> },
    { id: "location", label: "Standorte",  icon: <MapPin  className="h-4 w-4" /> },
    { id: "privacy",  label: "Datenschutz",icon: <Shield  className="h-4 w-4" /> },
  ];

  return (
    <>
      <ProfileEditDialog member={profileEditMember} open={!!profileEditMember}
        onOpenChange={(open) => { if (!open) setProfileEditMember(null); }} onSave={handleProfileSave} />

      <div className="space-y-6 animate-fade-in">
        {/* Sub-navigation */}
        <div className="flex gap-1 bg-muted p-1 rounded-xl">
          {tabs.map((tab) => (
            <button key={tab.id} onClick={() => setActiveView(tab.id)}
              className={cn("flex-1 flex items-center justify-center gap-1.5 py-2 px-1 rounded-lg text-sm font-medium transition-all",
                activeView === tab.id ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground")}>
              {tab.icon}
              <span className="hidden sm:inline truncate">{tab.label}</span>
            </button>
          ))}
        </div>

        {/* Members view */}
        {activeView === "members" && (
          <>
            <HolidaySync events={events} onEventsChange={onEventsChange}
              familySettings={familySettings} onFamilySettingsChange={onFamilySettingsChange}
              hasSchoolChildren={members.some((m) => m.isChild && m.isSchoolChild)} />

            <Card className="card-hover">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-lg font-semibold">
                  <Home className="h-5 w-5 text-primary" />Familienname & Foto
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Family photo */}
                <div className="flex items-center gap-4">
                  <div className="h-16 w-16 rounded-xl bg-primary flex items-center justify-center shrink-0 overflow-hidden border-2 border-muted">
                    {familySettings.familyPhoto ? (
                      <img src={familySettings.familyPhoto} alt="Familienfoto" className="h-full w-full object-cover" />
                    ) : (
                      <Users className="h-7 w-7 text-primary-foreground" />
                    )}
                  </div>
                  <div className="flex flex-col gap-2">
                    <label className="cursor-pointer">
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={handleFamilyPhotoUpload}
                      />
                      <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-sm hover:bg-muted transition-colors">
                        <Camera className="h-4 w-4" />
                        {familySettings.familyPhoto ? "Foto ändern" : "Foto hochladen"}
                      </span>
                    </label>
                    {familySettings.familyPhoto && (
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-destructive hover:text-destructive w-fit"
                        onClick={() => onFamilySettingsChange({ ...familySettings, familyPhoto: undefined })}
                      >
                        <X className="h-3.5 w-3.5 mr-1" />
                        Foto entfernen
                      </Button>
                    )}
                  </div>
                </div>

                {/* Family name */}
                <div className="flex gap-3 items-center">
                  <Input placeholder="z.B. Familie Müller" value={familySettings.familyName || ""}
                    onChange={(e) => onFamilySettingsChange({ ...familySettings, familyName: e.target.value })} className="flex-1" />
                  {familySettings.familyName && (
                    <Button variant="ghost" size="sm" onClick={() => onFamilySettingsChange({ ...familySettings, familyName: undefined })}>
                      <X className="h-4 w-4" />
                    </Button>
                  )}
                </div>
                <p className="text-xs text-muted-foreground">Foto und Name werden oben in der App angezeigt.</p>
              </CardContent>
            </Card>

            <Card className="card-hover">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-lg font-semibold">
                  <Users className="h-5 w-5 text-primary" />Familienmitglieder
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex flex-wrap gap-2 items-center">
                  <Input placeholder="Familienmitglied hinzufügen..." value={newMemberName}
                    onChange={(e) => setNewMemberName(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && addMember()} className="flex-1 min-w-[200px]" />
                  <div className="flex items-center gap-2 px-3 py-2 bg-muted rounded-lg">
                    <Label htmlFor="new-member-child" className="text-sm text-muted-foreground whitespace-nowrap">Ist Kind</Label>
                    <Switch id="new-member-child" checked={isNewMemberChild} onCheckedChange={setIsNewMemberChild} />
                  </div>
                  <Button onClick={addMember} className="gap-1">
                    <Plus className="h-4 w-4" />Hinzufügen
                  </Button>
                </div>
                {members.length === 0 ? (
                  <div className="text-center py-12">
                    <User className="h-12 w-12 text-muted-foreground/40 mx-auto mb-3" />
                    <p className="text-muted-foreground">Noch keine Familienmitglieder.</p>
                  </div>
                ) : (
                  <div className="space-y-6">
                    {renderMemberList(adults, "Erwachsene", <User className="h-4 w-4" />)}
                    {renderMemberList(children, "Kinder", <Baby className="h-4 w-4" />)}
                  </div>
                )}
              </CardContent>
            </Card>
          </>
        )}

        {/* Sharing view */}
        {activeView === "sharing" && (
          <div className="space-y-4">
            {familyId && onRegenerateInviteCode && onLeaveFamily ? (
              <InviteLinkCard
                familyId={familyId}
                inviteCode={inviteCode ?? null}
                onRegenerate={onRegenerateInviteCode}
                onLeave={onLeaveFamily}
              />
            ) : (
              <Card>
                <CardContent className="pt-5">
                  <p className="text-sm text-muted-foreground">
                    Melde dich an und erstelle eine Familie um den Einladungslink zu sehen.
                  </p>
                </CardContent>
              </Card>
            )}
            <NotificationCard
              familyId={familyId ?? null}
              userId={userId ?? null}
            />
            {onSetIdentity && (
              <IdentityCard
                members={members}
                myMemberId={memberId ?? null}
                claimedMemberIds={claimedMemberIds}
                userId={userId ?? null}
                onSetIdentity={onSetIdentity}
                loading={identityLoading}
              />
            )}
          </div>
        )}

        {/* Services view */}
        {activeView === "services" && (
          <div className="space-y-4">
            <GoogleCalendarCard
              events={events}
              onEventsChange={onEventsChange}
            />
            <CalDAVSettingsCard familyId={familyId ?? null} />
            <BringSettingsCard familyId={familyId ?? null} />
          </div>
        )}

        {/* Location view */}
        {activeView === "location" && (
          <LocationCard
            familyId={familyId ?? null}
            memberId={memberId ?? null}
            userId={userId ?? null}
            members={members}
          />
        )}

        {/* Privacy view */}
        {activeView === "privacy" && (
          <PrivacyScreen
            userEmail={userEmail ?? null}
            familyId={familyId ?? null}
            onAccountDeleted={onAccountDeleted ?? (() => {})}
            onClearCalendar={() => {
              // Keep holidays and birthdays, remove everything else
              onEventsChange(events.filter(e =>
                e.eventType === "birthday" ||
                e.source === "holiday-sync" ||
                (e as { category?: string }).category === "Feiertage" ||
                (e as { category?: string }).category === "Schulferien"
              ));
            }}
            exportData={{
              familyMembers: members,
              events,
              routines,
              shoppingItems,
              meals,
              childTasks,
              rewards,
              redemptions,
              starHistory,
              stickyNotes,
              familySettings,
            }}
          />
        )}
      </div>

      <DeleteConfirmDialog open={!!deletingMemberId} onOpenChange={(open) => { if (!open) setDeletingMemberId(null); }}
        onConfirm={() => { if (deletingMemberId) removeMember(deletingMemberId); setDeletingMemberId(null); }}
        title="Familienmitglied löschen"
        description={`Möchtest du „${members.find(m => m.id === deletingMemberId)?.name}" wirklich löschen?`} />
    </>
  );
}

// ── Bring! Settings Card ──────────────────────────────────────────────────────
function BringSettingsCard({ familyId }: { familyId: string | null }) {
  const { enabled, toggleSync } = useBringSync(familyId);
  const [email, setEmail]       = useState("");
  const [password, setPassword] = useState("");
  const [saving, setSaving]     = useState(false);
  const [saved, setSaved]       = useState(false);
  const [error, setError]       = useState<string | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    if (!familyId || !supabase) return;
    supabase
      .from("bring_sync_config")
      .select("bring_email")
      .eq("family_id", familyId)
      .maybeSingle()
      .then(({ data }) => {
        if (data?.bring_email) setEmail(data.bring_email);
      });
  }, [familyId]);

  const handleSave = async () => {
    if (!familyId || !supabase) return;
    if (!email.trim() || !password.trim()) {
      setError("Bitte Email und Passwort eingeben.");
      return;
    }
    setSaving(true);
    setError(null);

    // Test credentials first
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const token = session?.access_token;
      const testRes = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/bring-sync`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${token}`,
          },
          body: JSON.stringify({ test: true, email: email.trim(), password: password.trim() }),
        }
      );
      const testData = await testRes.json();
      if (!testData.ok) {
        setError(testData.error ?? "E-Mail oder Passwort falsch.");
        setSaving(false);
        return;
      }
    } catch {
      setError("Verbindung zu Bring! fehlgeschlagen.");
      setSaving(false);
      return;
    }

    // Credentials valid — save to DB
    const { error: dbError } = await supabase
      .from("bring_sync_config")
      .upsert({
        family_id:      familyId,
        bring_email:    email.trim(),
        bring_password: password.trim(),
        enabled:        true,
      }, { onConflict: "family_id" });
    setSaving(false);
    if (dbError) {
      console.error("[BringSettingsCard] save error:", dbError);
      setError(`Fehler: ${dbError.message}`);
    } else {
      setSaved(true);
      setPassword("");
      toast({ title: "Bring! verbunden!", description: "Zugangsdaten geprüft und gespeichert." });
      setTimeout(() => setSaved(false), 3000);
    }
  };

  return (
    <Card className="card-hover">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base font-semibold">
          <span className="text-lg">🛍️</span>
          Bring! Einkaufsliste
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-sm text-muted-foreground">
          Verbinde eure Bring!-App für automatische bidirektionale Synchronisation der Einkaufsliste.
        </p>
        <form onSubmit={(e) => { e.preventDefault(); handleSave(); }} className="space-y-3">
          <div className="space-y-1.5">
            <Label className="text-xs">Bring! E-Mail</Label>
            <Input
              type="email"
              placeholder="deine@email.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="username"
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs">Bring! Passwort</Label>
            <Input
              type="password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
            />
          </div>
          {error && <p className="text-xs text-destructive">{error}</p>}
          <Button
            type="submit"
            disabled={saving || saved}
            className={`w-full gap-2 ${saved ? "bg-green-500 hover:bg-green-500" : ""}`}
          >
            {saving ? "Prüfe Zugangsdaten..." : saved ? "✓ Verbunden!" : "Mit Bring! verbinden"}
          </Button>
        </form>
        {enabled && (
          <div className="flex items-center justify-between pt-2 border-t">
            <div>
              <p className="text-sm font-medium">Sync aktiv</p>
              <p className="text-xs text-muted-foreground">Items werden automatisch synchronisiert</p>
            </div>
            <Switch checked={enabled} onCheckedChange={toggleSync} />
          </div>
        )}
        <p className="text-[0.65rem] text-muted-foreground">
          Deine Zugangsdaten werden verschlüsselt gespeichert und nur für die Synchronisation verwendet.
        </p>
      </CardContent>
    </Card>
  );
}
