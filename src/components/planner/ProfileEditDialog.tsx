import { useState, useEffect } from "react";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { MemberAvatar } from "./MemberSelect";
import { FamilyMember, Timetable, TimetableLesson, WeekDay } from "@/types/planner";
import { Camera, X, Plus, Trash2, GraduationCap } from "lucide-react";
import { generateUUID } from "@/lib/uuid";
import { cn } from "@/lib/utils";

const CURRENT_YEAR = new Date().getFullYear();

const DAY_LABELS: Record<WeekDay, string> = {
  monday:    "Montag",
  tuesday:   "Dienstag",
  wednesday: "Mittwoch",
  thursday:  "Donnerstag",
  friday:    "Freitag",
};

const DAYS: WeekDay[] = ["monday","tuesday","wednesday","thursday","friday"];

const emptyTimetable = (): Timetable => ({
  monday: [], tuesday: [], wednesday: [], thursday: [], friday: [],
});

interface ProfileEditDialogProps {
  member: FamilyMember | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (updated: FamilyMember) => void;
}

export function ProfileEditDialog({ member, open, onOpenChange, onSave }: ProfileEditDialogProps) {
  const [name,          setName]          = useState("");
  const [birthYear,     setBirthYear]     = useState<string>("");
  const [isSchoolChild, setIsSchoolChild] = useState(false);
  const [timetable,     setTimetable]     = useState<Timetable>(emptyTimetable());

  useEffect(() => {
    if (member) {
      setName(member.name);
      setBirthYear(member.birthYear ? String(member.birthYear) : "");
      setIsSchoolChild(member.isSchoolChild ?? false);
      setTimetable(member.timetable ?? emptyTimetable());
    }
  }, [member]);

  if (!member) return null;

  const age = (() => {
    const y = parseInt(birthYear);
    if (!birthYear || isNaN(y) || y < 1900 || y > CURRENT_YEAR) return null;
    return CURRENT_YEAR - y;
  })();

  const canBeSchoolChild = age === null || age >= 5;

  // ── Avatar handlers ──────────────────────────────────────────────────────
  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => onSave({ ...member, avatar: reader.result as string });
    reader.readAsDataURL(file);
  };

  // ── Timetable helpers ────────────────────────────────────────────────────
  const addLesson = (day: WeekDay) => {
    const dayLessons = timetable[day];
    const lastEnd = dayLessons.at(-1)?.endTime ?? "08:00";
    // Auto-suggest next slot (45 min)
    const [h, m] = lastEnd.split(":").map(Number);
    const nextStart = `${String(h).padStart(2,"0")}:${String(m).padStart(2,"0")}`;
    const endMin = m + 45;
    const nextEnd = `${String(h + Math.floor(endMin/60)).padStart(2,"0")}:${String(endMin%60).padStart(2,"0")}`;

    setTimetable((t) => ({
      ...t,
      [day]: [...t[day], { id: generateUUID(), subject: "", startTime: nextStart, endTime: nextEnd }],
    }));
  };

  const updateLesson = (day: WeekDay, id: string, field: keyof TimetableLesson, value: string) => {
    setTimetable((t) => ({
      ...t,
      [day]: t[day].map((l) => l.id === id ? { ...l, [field]: value } : l),
    }));
  };

  const removeLesson = (day: WeekDay, id: string) => {
    setTimetable((t) => ({ ...t, [day]: t[day].filter((l) => l.id !== id) }));
  };

  const sortByTime = (day: WeekDay) => {
    setTimetable((t) => ({
      ...t,
      [day]: [...t[day]].sort((a, b) => a.startTime.localeCompare(b.startTime)),
    }));
  };

  // ── Save ─────────────────────────────────────────────────────────────────
  const handleSave = () => {
    if (!name.trim()) return;
    const y = parseInt(birthYear);
    const parsedBirthYear = member.isChild && birthYear && !isNaN(y) && y >= 1900 && y <= CURRENT_YEAR ? y : undefined;
    onSave({
      ...member,
      name:          name.trim(),
      birthYear:     parsedBirthYear,
      isSchoolChild: member.isChild && canBeSchoolChild ? isSchoolChild : false,
      timetable:     isSchoolChild && member.isChild ? timetable : undefined,
    });
    onOpenChange(false);
  };

  const showTimetable = member.isChild && isSchoolChild;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={cn("sm:max-w-[480px]", showTimetable && "sm:max-w-[640px]")}>
        <DialogHeader>
          <DialogTitle>Profil bearbeiten</DialogTitle>
        </DialogHeader>

        <div className="space-y-5 py-2 max-h-[70vh] overflow-y-auto pr-1">

          {/* Avatar */}
          <div className="flex flex-col items-center gap-2">
            <div className="relative group">
              <MemberAvatar member={member} size="xxl" />
              <div className="absolute inset-0 rounded-full bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-1.5">
                <label className="cursor-pointer">
                  <input type="file" accept="image/*" className="hidden" onChange={handleAvatarUpload} />
                  <div className="w-7 h-7 rounded-full bg-white/20 hover:bg-white/40 flex items-center justify-center transition-colors">
                    <Camera className="h-3.5 w-3.5 text-white" />
                  </div>
                </label>
                {member.avatar && (
                  <button
                    onClick={() => onSave({ ...member, avatar: undefined })}
                    className="w-7 h-7 rounded-full bg-white/20 hover:bg-red-500/60 flex items-center justify-center transition-colors"
                  >
                    <X className="h-3.5 w-3.5 text-white" />
                  </button>
                )}
              </div>
            </div>
            <p className="text-xs text-muted-foreground">Hover zum Ändern des Fotos</p>
          </div>

          {/* Name */}
          <div className="space-y-1.5">
            <Label htmlFor="profile-name">Name</Label>
            <Input id="profile-name" value={name} onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSave()} autoFocus />
          </div>

          {/* Birth year */}
          {member.isChild && (
            <div className="space-y-1.5">
              <Label>Geburtsjahr</Label>
              <div className="flex items-center gap-3">
                <Input
                  type="number" min={CURRENT_YEAR - 18} max={CURRENT_YEAR}
                  placeholder={String(CURRENT_YEAR - 8)}
                  value={birthYear} onChange={(e) => setBirthYear(e.target.value)}
                  className="w-32"
                />
                {age !== null && (
                  <span className="text-sm text-muted-foreground">
                    = <strong className="text-foreground">{age} Jahre</strong>
                  </span>
                )}
              </div>
            </div>
          )}

          {/* School child toggle */}
          {member.isChild && canBeSchoolChild && (
            <div className="flex items-center justify-between rounded-xl border p-4 bg-muted/30">
              <div className="flex items-center gap-3">
                <GraduationCap className="h-5 w-5 text-primary" />
                <div>
                  <p className="font-medium text-sm">Schulkind</p>
                  <p className="text-xs text-muted-foreground">Stundenplan hinterlegen</p>
                </div>
              </div>
              <Switch checked={isSchoolChild} onCheckedChange={setIsSchoolChild} />
            </div>
          )}

          {/* Timetable editor */}
          {showTimetable && (
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <GraduationCap className="h-4 w-4 text-primary" />
                <span className="font-semibold text-sm">Stundenplan</span>
              </div>
              <Tabs defaultValue="monday">
                <TabsList className="flex w-full">
                  {DAYS.map((day) => (
                    <TabsTrigger key={day} value={day} className="flex-1 text-xs">
                      {DAY_LABELS[day].slice(0, 2)}
                      {timetable[day].length > 0 && (
                        <span className="ml-1 text-[10px] bg-primary/20 text-primary rounded-full px-1">
                          {timetable[day].length}
                        </span>
                      )}
                    </TabsTrigger>
                  ))}
                </TabsList>

                {DAYS.map((day) => (
                  <TabsContent key={day} value={day} className="space-y-2 mt-3">
                    {timetable[day].length === 0 && (
                      <p className="text-sm text-muted-foreground text-center py-3">
                        Keine Stunden eingetragen
                      </p>
                    )}

                    {timetable[day].map((lesson) => (
                      <div key={lesson.id} className="flex items-center gap-2 p-2 rounded-lg bg-muted/40 group">
                        {/* Time inputs */}
                        <input
                          type="time"
                          value={lesson.startTime}
                          onChange={(e) => updateLesson(day, lesson.id, "startTime", e.target.value)}
                          className="text-xs border rounded px-1.5 py-1 bg-background w-20"
                        />
                        <span className="text-xs text-muted-foreground">–</span>
                        <input
                          type="time"
                          value={lesson.endTime}
                          onChange={(e) => updateLesson(day, lesson.id, "endTime", e.target.value)}
                          className="text-xs border rounded px-1.5 py-1 bg-background w-20"
                        />
                        {/* Subject */}
                        <Input
                          placeholder="Fach"
                          value={lesson.subject}
                          onChange={(e) => updateLesson(day, lesson.id, "subject", e.target.value)}
                          className="flex-1 h-7 text-xs"
                        />
                        {/* Room (optional) */}
                        <Input
                          placeholder="Raum"
                          value={lesson.room ?? ""}
                          onChange={(e) => updateLesson(day, lesson.id, "room", e.target.value)}
                          className="w-16 h-7 text-xs"
                        />
                        <button
                          onClick={() => removeLesson(day, lesson.id)}
                          className="opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-destructive transition-all"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}

                    <div className="flex gap-2">
                      <Button variant="outline" size="sm" className="flex-1 gap-1 text-xs"
                        onClick={() => addLesson(day)}>
                        <Plus className="h-3.5 w-3.5" /> Stunde hinzufügen
                      </Button>
                      {timetable[day].length > 1 && (
                        <Button variant="ghost" size="sm" className="text-xs"
                          onClick={() => sortByTime(day)}>
                          Sortieren
                        </Button>
                      )}
                    </div>
                  </TabsContent>
                ))}
              </Tabs>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Abbrechen</Button>
          <Button onClick={handleSave} disabled={!name.trim()}>Speichern</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
