import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { FamilyMember } from "@/types/planner";
import { Baby, User } from "lucide-react";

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
  const [name, setName] = useState("");
  const [isChild, setIsChild] = useState(false);
  const [birthDate, setBirthDate] = useState("");

  useEffect(() => {
    if (member) {
      setName(member.name);
      setIsChild(member.isChild || false);
      setBirthDate(member.birthDate || "");
    }
  }, [member]);

  if (!member) return null;

  const age = birthDate ? calculateAge(birthDate) : null;

  const handleSave = () => {
    if (!name.trim()) return;
    onSave({
      ...member,
      name: name.trim(),
      isChild,
      birthDate: birthDate || undefined,
    });
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {isChild ? <Baby className="h-5 w-5 text-primary" /> : <User className="h-5 w-5 text-primary" />}
            Profil bearbeiten
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-2">
          <div className="space-y-2">
            <Label htmlFor="profile-name">Name</Label>
            <Input
              id="profile-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoFocus
            />
          </div>

          <div className="flex items-center justify-between p-3 rounded-lg bg-muted">
            <Label htmlFor="profile-child" className="flex items-center gap-2 cursor-pointer">
              <Baby className="h-4 w-4" />
              Ist Kind
            </Label>
            <Switch
              id="profile-child"
              checked={isChild}
              onCheckedChange={setIsChild}
            />
          </div>

          {isChild && (
            <div className="space-y-2 animate-fade-in">
              <Label htmlFor="profile-birthdate">Geburtsdatum</Label>
              <Input
                id="profile-birthdate"
                type="date"
                value={birthDate}
                onChange={(e) => setBirthDate(e.target.value)}
                max={new Date().toISOString().split("T")[0]}
              />
              {age !== null && age >= 0 && (
                <p className="text-sm text-muted-foreground">
                  Alter: <span className="font-semibold text-foreground">{age} Jahre</span>
                </p>
              )}
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Abbrechen
          </Button>
          <Button onClick={handleSave} disabled={!name.trim()}>
            Speichern
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function getMemberAge(member: FamilyMember): number | null {
  return member.birthDate ? calculateAge(member.birthDate) : null;
}
