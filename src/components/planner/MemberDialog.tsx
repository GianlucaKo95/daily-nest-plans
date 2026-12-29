import { useEffect, useState } from "react";
import { Camera, Plus, X } from "lucide-react";
import type { FamilyMember, Timetable, TimetableLesson, WeekDay } from "@/types/planner";
import { cn } from "@/lib/utils";
import { photoToDataUrl } from "@/lib/image";
import { generateUUID } from "@/lib/uuid";
import { toast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Dialog, DialogBody, DialogContent, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Field, Segmented, SwitchRow } from "./parts";
import { Avatar, PEN_COLORS } from "./people";

const DAYS: { value: WeekDay; label: string }[] = [
  { value: "monday", label: "Mo" }, { value: "tuesday", label: "Di" }, { value: "wednesday", label: "Mi" },
  { value: "thursday", label: "Do" }, { value: "friday", label: "Fr" },
];
const emptyTimetable = (): Timetable => ({ monday: [], tuesday: [], wednesday: [], thursday: [], friday: [] });
const YEAR = new Date().getFullYear();

const plus45 = (time: string) => {
  const [h, m] = time.split(":").map(Number);
  const end = Math.min(h * 60 + m + 45, 23 * 60 + 59);
  return `${String(Math.floor(end / 60)).padStart(2, "0")}:${String(end % 60).padStart(2, "0")}`;
};

export function MemberDialog({ member, isNew, onSave, onDelete, onClose }: {
  member: FamilyMember | null; isNew: boolean;
  onSave: (member: FamilyMember) => void; onDelete: () => void; onClose: () => void;
}) {
  const [draft, setDraft] = useState<FamilyMember | null>(member);
  const [day, setDay] = useState<WeekDay>("monday");
  useEffect(() => { if (member) setDraft(member); }, [member]);

  if (!draft) return null;
  const set = (patch: Partial<FamilyMember>) => setDraft({ ...draft, ...patch });
  const age = draft.birthYear && draft.birthYear >= 1900 && draft.birthYear <= YEAR ? YEAR - draft.birthYear : null;
  const mayAttendSchool = draft.isChild && (age === null || age >= 5);
  const timetable = draft.timetable ?? emptyTimetable();
  const setLessons = (lessons: TimetableLesson[]) => set({ timetable: { ...timetable, [day]: lessons } });
  const updateLesson = (id: string, patch: Partial<TimetableLesson>) =>
    setLessons(timetable[day].map((l) => (l.id === id ? { ...l, ...patch } : l)));

  const pickPhoto = async (file?: File) => {
    if (!file) return;
    try {
      set({ avatar: await photoToDataUrl(file, 256) });
    } catch {
      toast({ title: "Das Bild lässt sich nicht öffnen", variant: "destructive" });
    }
  };

  const save = () => {
    if (!draft.name.trim()) return;
    const school = !!(mayAttendSchool && draft.isSchoolChild);
    const sorted = Object.fromEntries(
      DAYS.map(({ value }) => [value, [...timetable[value]].sort((a, b) => a.startTime.localeCompare(b.startTime))])
    ) as unknown as Timetable;
    onSave({
      ...draft, name: draft.name.trim(), birthYear: draft.isChild && age !== null ? draft.birthYear : undefined,
      isSchoolChild: school, timetable: school ? sorted : undefined,
    });
    onClose();
  };

  const colors = PEN_COLORS.includes(draft.color) ? PEN_COLORS : [draft.color, ...PEN_COLORS];

  return (
    <Dialog open={!!member} onOpenChange={(o) => !o && onClose()}>
      <DialogContent title={isNew ? "Neues Familienmitglied" : draft.name || "Profil"}>
        <DialogBody>
          <div className="flex items-center gap-4">
            <Avatar member={{ ...draft, name: draft.name || "?" }} size="xl" />
            <div className="flex flex-col items-start">
              <Button asChild variant="outline" size="sm">
                <label className="cursor-pointer">
                  <Camera />{draft.avatar ? "Foto ändern" : "Foto wählen"}
                  <input type="file" accept="image/*" className="sr-only" onChange={(e) => pickPhoto(e.target.files?.[0])} />
                </label>
              </Button>
              {draft.avatar && <Button variant="ghost" size="sm" onClick={() => set({ avatar: undefined })}>Foto entfernen</Button>}
            </div>
          </div>
          <Field label="Name">{(id) => <Input id={id} autoFocus={isNew} value={draft.name} onChange={(e) => set({ name: e.target.value })} />}</Field>

          <div className="space-y-2">
            <Label>Stiftfarbe</Label>
            <div className="flex flex-wrap gap-2.5" role="radiogroup" aria-label="Stiftfarbe">
              {colors.map((c, i) => (
                <button
                  key={c} type="button" role="radio" aria-checked={draft.color === c} aria-label={`Farbe ${i + 1}`} onClick={() => set({ color: c })}
                  className={cn("size-9 rounded-full", draft.color === c && "outline outline-2 outline-offset-2 outline-foreground")}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
          </div>

          <SwitchRow label="Kind" hint="Mit Routinen, Sternen und Belohnungen" checked={!!draft.isChild} onChange={(isChild) => set({ isChild })} />
          {draft.isChild && (
            <Field label="Geburtsjahr">
              {(id) => (
                <Input id={id} inputMode="numeric" maxLength={4} className="w-28" placeholder={String(YEAR - 8)} value={draft.birthYear ?? ""}
                  onChange={(e) => set({ birthYear: parseInt(e.target.value.replace(/\D/g, "")) || undefined })} />
              )}
            </Field>
          )}
          {mayAttendSchool && (
            <SwitchRow label="Geht zur Schule" hint="Schulzeiten stehen dann im Kalender" checked={!!draft.isSchoolChild} onChange={(isSchoolChild) => set({ isSchoolChild })} />
          )}

          {mayAttendSchool && draft.isSchoolChild && (
            <div className="space-y-3">
              <h3 className="text-base">Stundenplan</h3>
              <Segmented label="Wochentag" value={day} onChange={setDay} options={DAYS} />
              {timetable[day].map((l) => (
                <div key={l.id} className="grid grid-cols-[1fr_1fr_40px] gap-2 sm:grid-cols-[104px_104px_1fr_72px_40px]">
                  <Input type="time" aria-label="Beginn" value={l.startTime} onChange={(e) => updateLesson(l.id, { startTime: e.target.value })} />
                  <Input type="time" aria-label="Ende" value={l.endTime} onChange={(e) => updateLesson(l.id, { endTime: e.target.value })} />
                  <Button variant="ghost" size="icon" aria-label="Stunde entfernen" className="sm:order-last" onClick={() => setLessons(timetable[day].filter((x) => x.id !== l.id))}><X /></Button>
                  <Input aria-label="Fach" placeholder="Fach" value={l.subject} onChange={(e) => updateLesson(l.id, { subject: e.target.value })} />
                  <Input aria-label="Raum" placeholder="Raum" value={l.room ?? ""} onChange={(e) => updateLesson(l.id, { room: e.target.value })} />
                </div>
              ))}
              <Button variant="ghost" size="sm" className="-ml-3" onClick={() => {
                const start = timetable[day].at(-1)?.endTime ?? "08:00";
                setLessons([...timetable[day], { id: generateUUID(), subject: "", startTime: start, endTime: plus45(start) }]);
              }}><Plus />Stunde</Button>
            </div>
          )}
        </DialogBody>
        <DialogFooter>
          {!isNew && <Button variant="danger" className="-ml-3 mr-auto" onClick={onDelete}>Löschen</Button>}
          <Button variant="outline" onClick={onClose}>Abbrechen</Button>
          <Button onClick={save} disabled={!draft.name.trim()}>{isNew ? "Hinzufügen" : "Speichern"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
