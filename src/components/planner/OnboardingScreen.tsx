import { generateUUID } from "@/lib/uuid";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Plus, Trash2, Users, ArrowRight, Baby, User } from "lucide-react";
import { FamilyMember } from "@/types/planner";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

const AVATAR_COLORS = [
  "#2F8FA3",
  "#9FC3CC",
  "#4F6F3A",
  "#B8C86C",
  "#F2C15C",
  "#E38A5A",
  "#E7B3C7",
  "#D94A55",
];

interface OnboardingScreenProps {
  onComplete: (members: FamilyMember[]) => void;
}

export function OnboardingScreen({ onComplete }: OnboardingScreenProps) {
  const [step, setStep] = useState<"welcome" | "members">("welcome");
  const [members, setMembers] = useState<FamilyMember[]>([]);
  const [newName, setNewName] = useState("");
  const [isChild, setIsChild] = useState(false);

  const addMember = () => {
    if (!newName.trim()) return;
    const color = AVATAR_COLORS[members.length % AVATAR_COLORS.length];
    setMembers([
      ...members,
      {
        id: generateUUID(),
        name: newName.trim(),
        color,
        isChild,
      },
    ]);
    setNewName("");
    setIsChild(false);
  };

  const removeMember = (id: string) => {
    setMembers(members.filter((m) => m.id !== id));
  };

  if (step === "welcome") {
    return (
      <div className="min-h-[100dvh] flex items-center justify-center bg-background p-4">
        <div className="max-w-lg w-full text-center space-y-8 animate-fade-in">
          <div className="mx-auto h-20 w-20 rounded-2xl bg-primary flex items-center justify-center">
            <Users className="h-10 w-10 text-primary-foreground" />
          </div>
          <div className="space-y-3">
            <h1 className="text-3xl md:text-4xl font-bold text-foreground">
              Willkommen beim Familienplaner
            </h1>
            <p className="text-muted-foreground text-lg">
              Organisiert euer Familienleben gemeinsam – Termine, Routinen, Einkäufe und mehr.
            </p>
          </div>
          <Button
            size="lg"
            onClick={() => setStep("members")}
            className="gap-2 text-base px-8"
          >
            Familie erstellen
            <ArrowRight className="h-5 w-5" />
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[100dvh] flex items-center justify-center bg-background p-4">
      <div className="max-w-lg w-full space-y-6 animate-fade-in">
        <div className="text-center space-y-2">
          <h2 className="text-2xl font-bold text-foreground">
            Wer gehört zur Familie?
          </h2>
          <p className="text-muted-foreground">
            Füge mindestens ein Familienmitglied hinzu, um loszulegen.
          </p>
        </div>

        <Card>
          <CardContent className="pt-6 space-y-4">
            <div className="flex gap-2">
              <Input
                placeholder="Name eingeben..."
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && addMember()}
                autoFocus
              />
              <Button onClick={addMember} size="icon" disabled={!newName.trim()}>
                <Plus className="h-4 w-4" />
              </Button>
            </div>
            <div className="flex items-center space-x-2">
              <Switch
                id="onboarding-child"
                checked={isChild}
                onCheckedChange={setIsChild}
              />
              <Label htmlFor="onboarding-child" className="flex items-center gap-1.5">
                <Baby className="h-4 w-4" />
                Kind
              </Label>
            </div>

            {members.length > 0 && (
              <div className="space-y-2 pt-2">
                {members.map((member) => (
                  <div
                    key={member.id}
                    className="flex items-center justify-between p-3 rounded-lg bg-muted"
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className="h-8 w-8 rounded-full flex items-center justify-center text-white text-sm font-bold"
                        style={{ backgroundColor: member.color }}
                      >
                        {member.name.charAt(0).toUpperCase()}
                      </div>
                      <span className="font-medium text-foreground">{member.name}</span>
                      <span className="text-xs text-muted-foreground flex items-center gap-1">
                        {member.isChild ? (
                          <><Baby className="h-3 w-3" /> Kind</>
                        ) : (
                          <><User className="h-3 w-3" /> Erwachsener</>
                        )}
                      </span>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-muted-foreground hover:text-destructive"
                      onClick={() => removeMember(member.id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Button
          size="lg"
          className="w-full gap-2 text-base"
          disabled={members.length === 0 && !newName.trim()}
          onClick={() => {
            const finalMembers = [...members];
            if (newName.trim()) {
              const color = AVATAR_COLORS[finalMembers.length % AVATAR_COLORS.length];
              finalMembers.push({ id: generateUUID(), name: newName.trim(), color, isChild });
            }
            if (finalMembers.length > 0) onComplete(finalMembers);
          }}
        >
          Los geht's!
          <ArrowRight className="h-5 w-5" />
        </Button>
      </div>
    </div>
  );
}
