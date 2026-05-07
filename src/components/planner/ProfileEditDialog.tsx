import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";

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

function calculateAge(birthDate: string): number | null {
  if (!birthDate) return null;
  const dob = new Date(birthDate);
  if (isNaN(dob.getTime())) return null;
  const today = new Date();
  let age = today.getFullYear() - dob.getFullYear();
  const m = today.getMonth() - dob.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < dob.getDate())) age--;
  return age;
}

export function ProfileEditDialog({ member, open, onOpenChange, onSave }: ProfileEditDialogProps) {

  useEffect(() => {
    if (member) {
      setName(member.name);
    }
  }, [member]);

  if (!member) return null;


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
    });
    onOpenChange(false);
  };

  const showTimetable = member.isChild && isSchoolChild;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogHeader>
        </DialogHeader>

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

              <Input
              />
              )}
            </div>
                  </TabsContent>
                ))}
              </Tabs>
            </div>
          )}
        </div>

        <DialogFooter>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function getMemberAge(member: FamilyMember): number | null {
  return member.birthDate ? calculateAge(member.birthDate) : null;
}
