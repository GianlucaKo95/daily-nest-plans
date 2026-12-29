import { useState } from "react";
import { addDays, startOfWeek } from "date-fns";
import { Camera, ChevronRight, Plus } from "lucide-react";
import type { CalendarEvent, FamilyMember, FamilySettings, ShoppingItem, Updater, WeekDay } from "@/types/planner";
import { photoToDataUrl } from "@/lib/image";
import { generateUUID } from "@/lib/uuid";
import type { BringSync } from "@/hooks/useBringSync";
import type { useConnections } from "@/hooks/useConnections";
import type { EventActions } from "@/hooks/useEventActions";
import { toast } from "@/hooks/use-toast";
import { InviteCard } from "@/components/auth/InviteCard";
import { AccountView, type AccountViewProps } from "@/components/auth/AccountView";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/alert-dialog";
import { Input } from "@/components/ui/input";
import { AiCard } from "./AiCard";
import { AppleCard } from "./AppleCard";
import { BringCard } from "./BringCard";
import { CalDAVSettingsCard } from "./CalDAVSettingsCard";
import { GoogleCalendarCard } from "./GoogleCalendarCard";
import { HolidaySync } from "./HolidaySync";
import { IdentityCard } from "./IdentityCard";
import { LocationCard } from "./LocationCard";
import { MemberDialog } from "./MemberDialog";
import { NotificationCard } from "./NotificationCard";
import { Empty, Field, Section, Segmented } from "./parts";
import { ageOf, Avatar, nextPenColor } from "./people";
import { WallCard } from "./WallCard";
import { Mark, PageHeader } from "./Shell";

type View = "members" | "sharing" | "services" | "location" | "account";

const VIEWS: { value: View; label: string }[] = [
  { value: "members", label: "Mitglieder" }, { value: "sharing", label: "Teilen" }, { value: "services", label: "Dienste" },
  { value: "location", label: "Standorte" }, { value: "account", label: "Konto" },
];
const WEEK: WeekDay[] = ["monday", "tuesday", "wednesday", "thursday", "friday"];

interface FamilyTabProps {
  members: FamilyMember[]; setMembers: Updater<FamilyMember[]>;
  settings: FamilySettings; setSettings: Updater<FamilySettings>;
  events: CalendarEvent[]; setEvents: Updater<CalendarEvent[]>;
  shopping: ShoppingItem[]; setShopping: Updater<ShoppingItem[]>; connections: ReturnType<typeof useConnections>;
  bring: BringSync; google: EventActions["google"]; apple: EventActions["apple"];
  familyId: string | null; userId: string | null; inviteCode: string | null;
  onRegenerateInviteCode: () => Promise<void>; onLeaveFamily: () => Promise<boolean>;
  myMemberId: string | null; claimedMemberIds: Record<string, string>; identityLoading: boolean;
  onSetIdentity: (memberId: string) => Promise<boolean>;
  account: Omit<AccountViewProps, "onClearCalendar">;
}

/** School hours of a child as weekly events, built from the timetable. */
function withSchoolHours(events: CalendarEvent[], child: FamilyMember): CalendarEvent[] {
  const others = events.filter((e) => !(e.title === "Schule" && e.recurrence === "weekly" && e.assignedTo.includes(child.id)));
  if (!child.isSchoolChild || !child.timetable) return others;
  const monday = startOfWeek(new Date(), { weekStartsOn: 1 });
  return [...others, ...WEEK.flatMap((day, i): CalendarEvent[] => {
    const lessons = child.timetable![day];
    if (lessons.length === 0) return [];
    return [{
      id: generateUUID(), title: "Schule", date: addDays(monday, i), isAllDay: false, recurrence: "weekly", eventType: "default",
      time: lessons.map((l) => l.startTime).sort()[0], endTime: lessons.map((l) => l.endTime).sort().at(-1),
      assignedTo: [child.id],
    }];
  })];
}

export function FamilyTab(p: FamilyTabProps) {
  const { members, setMembers, settings, setSettings, setEvents, familyId, userId } = p;
  const [view, setView] = useState<View>("members");
  const [target, setTarget] = useState<FamilyMember | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [cleared, setCleared] = useState(0); // reloads the cards of subscriptions that were switched off
  const [deleting, setDeleting] = useState<FamilyMember | null>(null);

  const saveMember = (member: FamilyMember) => {
    const before = members.find((m) => m.id === member.id);
    setMembers((prev) => (before ? prev.map((m) => (m.id === member.id ? member : m)) : [...prev, member]));
    const school = (m?: FamilyMember) => JSON.stringify([!!m?.isSchoolChild, m?.timetable]);
    if (school(before) !== school(member)) setEvents((prev) => withSchoolHours(prev, member));
  };

  const pickPhoto = async (file?: File) => {
    if (!file) return;
    try {
      const familyPhoto = await photoToDataUrl(file, 320);
      setSettings((s) => ({ ...s, familyPhoto }));
    } catch {
      toast({ title: "Das Bild lässt sich nicht öffnen", variant: "destructive" });
    }
  };

  return (
    <>
      <PageHeader title="Familie">
        <Segmented label="Bereich" value={view} onChange={setView} options={VIEWS} className="w-full lg:w-auto" />
      </PageHeader>

      <div key={view} className="grid animate-rise gap-4 lg:grid-cols-2 lg:items-start">
        {view === "members" && (
          <>
            <Section
              title="Mitglieder" flush
              action={
                <Button variant="ghost" size="sm" onClick={() => {
                  setIsNew(true);
                  setTarget({ id: generateUUID(), name: "", color: nextPenColor(members), isChild: false });
                }}><Plus />Hinzufügen</Button>
              }
            >
              {members.length === 0 && <Empty className="px-4 pb-4">Noch niemand angelegt</Empty>}
              <ul className="pb-2">
                {members.map((m) => (
                  <li key={m.id}>
                    <button type="button" onClick={() => { setIsNew(false); setTarget(m); }} className="flex min-h-14 w-full items-center gap-3 px-4 text-left transition-colors hover:bg-line/[0.03]">
                      <Avatar member={m} size="lg" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate">{m.name}</span>
                        <span className="block text-sm text-muted-foreground">
                          {m.isChild ? ["Kind", ageOf(m) !== null && `${ageOf(m)} Jahre`, m.isSchoolChild && "Schulkind"].filter(Boolean).join(", ") : "Erwachsen"}
                        </span>
                      </span>
                      <ChevronRight className="!size-4 text-muted-foreground" />
                    </button>
                  </li>
                ))}
              </ul>
            </Section>

            <div className="space-y-4">
              <Section title="Eure Familie">
                <div className="flex items-end gap-4">
                  <label className="relative size-16 shrink-0 cursor-pointer rounded-xl focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-primary">
                    {settings.familyPhoto
                      ? <img src={settings.familyPhoto} alt="Familienfoto" className="size-16 rounded-xl object-cover" />
                      : <Mark className="size-16" />}
                    <span className="absolute -bottom-1 -right-1 flex size-7 items-center justify-center rounded-full border bg-card"><Camera aria-hidden className="!size-4" /></span>
                    <input type="file" accept="image/*" aria-label="Familienfoto wählen" className="sr-only" onChange={(e) => pickPhoto(e.target.files?.[0])} />
                  </label>
                  <Field label="Name" className="flex-1">
                    {(id) => (
                      <Input id={id} placeholder="Familie Sommer" value={settings.familyName ?? ""} maxLength={40}
                        onChange={(e) => { const familyName = e.target.value || undefined; setSettings((s) => ({ ...s, familyName })); }} />
                    )}
                  </Field>
                </div>
                {settings.familyPhoto && (
                  <Button variant="ghost" size="sm" className="-ml-3 mt-2" onClick={() => setSettings((s) => ({ ...s, familyPhoto: undefined }))}>Foto entfernen</Button>
                )}
              </Section>
              <HolidaySync
                events={p.events} setEvents={setEvents} settings={settings} setSettings={setSettings}
                hasSchoolChildren={members.some((m) => m.isChild && m.isSchoolChild)}
              />
            </div>
          </>
        )}

        {view === "sharing" && (familyId ? (
          <>
            <InviteCard familyId={familyId} inviteCode={p.inviteCode} onRegenerate={p.onRegenerateInviteCode} onLeave={p.onLeaveFamily} />
            <div className="space-y-4">
              <IdentityCard
                members={members} myMemberId={p.myMemberId} claimedMemberIds={p.claimedMemberIds} userId={userId}
                onSetIdentity={p.onSetIdentity} loading={p.identityLoading}
              />
              <NotificationCard familyId={familyId} userId={userId} />
            </div>
          </>
        ) : <NeedsAccount what="die Familie zu teilen" />)}

        {view === "services" && (familyId ? (
          <>
            <AppleCard
              familyId={familyId} user={p.connections.apple?.user ?? null} apple={p.apple} members={members}
              events={p.events} setEvents={setEvents} onChange={p.connections.refresh} onCleared={() => setCleared((n) => n + 1)}
            />
            <div className="space-y-4">
              <BringCard
                familyId={familyId} connection={p.connections.bring} bring={p.bring}
                items={p.shopping} setItems={p.setShopping} onChange={p.connections.refresh}
              />
              <AiCard ready={p.connections.ai} />
              <CalDAVSettingsCard key={`caldav-${cleared}`} familyId={familyId} />
              <GoogleCalendarCard key={`google-${cleared}`} google={p.google} setEvents={setEvents} />
            </div>
          </>
        ) : <GoogleCalendarCard google={p.google} setEvents={setEvents} />)}

        {view === "location" && (familyId
          ? <LocationCard familyId={familyId} memberId={p.myMemberId} userId={userId} members={members} />
          : <NeedsAccount what="Standorte zu teilen" />)}

        {view === "account" && (
          <>
            <WallCard />
            <AccountView
              {...p.account}
              onClearCalendar={() => setEvents((prev) => prev.filter((e) =>
                e.eventType === "birthday" || e.source === "holiday-sync" || e.category === "Feiertage" || e.category === "Schulferien"
              ))}
            />
          </>
        )}
      </div>

      <MemberDialog
        member={target} isNew={isNew} onSave={saveMember} onClose={() => setTarget(null)}
        onDelete={() => { setDeleting(target); setTarget(null); }}
      />
      <ConfirmDialog
        open={!!deleting} onOpenChange={(o) => !o && setDeleting(null)}
        title={`${deleting?.name ?? ""} löschen?`}
        description="Termine und Aufgaben bleiben erhalten, sind dann aber niemandem mehr zugeordnet."
        onConfirm={() => deleting && setMembers((prev) => prev.filter((m) => m.id !== deleting.id))}
      />
    </>
  );
}

const NeedsAccount = ({ what }: { what: string }) => (
  <Section><Empty>Melde dich unter Konto an, um {what}</Empty></Section>
);
