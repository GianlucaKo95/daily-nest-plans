/**
 * IdentityCard
 *
 * Lets each user select which FamilyMember profile they are.
 * Used for: location tracking, push notification attribution.
 */

import { User, Check, Loader2, Lock } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FamilyMember } from "@/types/planner";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";

interface IdentityCardProps {
  members: FamilyMember[];
  myMemberId: string | null;
  claimedMemberIds?: Record<string, string>; // memberId → userId
  userId?: string | null;
  onSetIdentity: (memberId: string) => Promise<boolean>;
  loading?: boolean;
}

function getInitials(name: string) {
  return name.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2);
}

export function IdentityCard({
  members,
  myMemberId,
  claimedMemberIds = {},
  userId,
  onSetIdentity,
  loading = false,
}: IdentityCardProps) {
  const { toast } = useToast();

  const handleSelect = async (memberId: string) => {
    if (memberId === myMemberId) return;

    // Check if claimed by another user
    const claimedByUserId = claimedMemberIds[memberId];
    if (claimedByUserId && claimedByUserId !== userId) {
      toast({
        title: "Bereits vergeben",
        description: "Dieses Mitglied wurde bereits von einem anderen Nutzer beansprucht.",
        variant: "destructive",
      });
      return;
    }

    const ok = await onSetIdentity(memberId);
    if (ok) {
      const member = members.find((m) => m.id === memberId);
      toast({
        title: "Identität gesetzt",
        description: `Du bist jetzt als „${member?.name}" erkannt.`,
      });
    } else {
      toast({ title: "Fehler beim Speichern", variant: "destructive" });
    }
  };

  return (
    <Card className="card-hover">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base font-semibold">
          <User className="h-4 w-4 text-primary" />
          Das bin ich
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <p className="text-sm text-muted-foreground">
          Wähle dein Familienmitglied-Profil. Dein Standort und deine Änderungen
          werden dann deinem Namen zugeordnet.
        </p>

        {loading ? (
          <div className="flex items-center gap-2 text-muted-foreground text-sm">
            <Loader2 className="h-4 w-4 animate-spin" />
            Laden...
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            {members.map((member) => {
              const isSelected  = member.id === myMemberId;
              const claimedBy   = claimedMemberIds[member.id];
              const isClaimedByOther = claimedBy && claimedBy !== userId;

              return (
                <button
                  key={member.id}
                  onClick={() => handleSelect(member.id)}
                  disabled={isClaimedByOther}
                  className={cn(
                    "flex items-center gap-3 p-3 rounded-xl border-2 transition-all text-left",
                    isSelected
                      ? "border-primary bg-primary/5"
                      : isClaimedByOther
                        ? "border-border bg-muted/30 opacity-50 cursor-not-allowed"
                        : "border-border hover:border-primary/40 hover:bg-muted/50"
                  )}
                >
                  {/* Avatar */}
                  <div className="shrink-0 relative">
                    {member.avatar ? (
                      <img
                        src={member.avatar}
                        alt={member.name}
                        className="h-10 w-10 rounded-full object-cover"
                      />
                    ) : (
                      <div
                        className="h-10 w-10 rounded-full flex items-center justify-center text-sm font-bold text-white"
                        style={{ backgroundColor: member.color }}
                      >
                        {getInitials(member.name)}
                      </div>
                    )}
                    {isSelected && (
                      <div className="absolute -top-1 -right-1 h-5 w-5 rounded-full bg-primary flex items-center justify-center">
                        <Check className="h-3 w-3 text-primary-foreground" />
                      </div>
                    )}
                    {isClaimedByOther && (
                      <div className="absolute -top-1 -right-1 h-5 w-5 rounded-full bg-muted-foreground flex items-center justify-center">
                        <Lock className="h-2.5 w-2.5 text-background" />
                      </div>
                    )}
                  </div>

                  {/* Name */}
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-foreground truncate">
                      {member.name}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {isClaimedByOther
                        ? "Vergeben"
                        : isSelected
                          ? "Das bin ich ✓"
                          : member.isChild ? "Kind" : "Erwachsen"
                      }
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {myMemberId && (
          <p className="text-xs text-muted-foreground pt-1">
            ✓ Erkannt als{" "}
            <span className="font-medium text-foreground">
              {members.find((m) => m.id === myMemberId)?.name ?? "Unbekannt"}
            </span>
          </p>
        )}
      </CardContent>
    </Card>
  );
}
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FamilyMember } from "@/types/planner";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";

interface IdentityCardProps {
  members: FamilyMember[];
  myMemberId: string | null;
  onSetIdentity: (memberId: string) => Promise<boolean>;
  loading?: boolean;
}

function getInitials(name: string) {
  return name.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2);
}

export function IdentityCard({
  members,
  myMemberId,
  onSetIdentity,
  loading = false,
}: IdentityCardProps) {
  const { toast } = useToast();

  const handleSelect = async (memberId: string) => {
    if (memberId === myMemberId) return;
    const ok = await onSetIdentity(memberId);
    if (ok) {
      const member = members.find((m) => m.id === memberId);
      toast({
        title: "Identität gesetzt",
        description: `Du bist jetzt als „${member?.name}" erkannt.`,
      });
    } else {
      toast({ title: "Fehler beim Speichern", variant: "destructive" });
    }
  };

  return (
    <Card className="card-hover">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base font-semibold">
          <User className="h-4 w-4 text-primary" />
          Das bin ich
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <p className="text-sm text-muted-foreground">
          Wähle dein Familienmitglied-Profil. Dein Standort und deine Änderungen
          werden dann deinem Namen zugeordnet.
        </p>

        {loading ? (
          <div className="flex items-center gap-2 text-muted-foreground text-sm">
            <Loader2 className="h-4 w-4 animate-spin" />
            Laden...
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            {members.map((member) => {
              const isSelected = member.id === myMemberId;
              return (
                <button
                  key={member.id}
                  onClick={() => handleSelect(member.id)}
                  className={cn(
                    "flex items-center gap-3 p-3 rounded-xl border-2 transition-all text-left",
                    isSelected
                      ? "border-primary bg-primary/5"
                      : "border-border hover:border-primary/40 hover:bg-muted/50"
                  )}
                >
                  {/* Avatar */}
                  <div className="shrink-0 relative">
                    {member.avatar ? (
                      <img
                        src={member.avatar}
                        alt={member.name}
                        className="h-10 w-10 rounded-full object-cover"
                      />
                    ) : (
                      <div
                        className="h-10 w-10 rounded-full flex items-center justify-center text-sm font-bold text-white"
                        style={{ backgroundColor: member.color }}
                      >
                        {getInitials(member.name)}
                      </div>
                    )}
                    {isSelected && (
                      <div className="absolute -top-1 -right-1 h-5 w-5 rounded-full bg-primary flex items-center justify-center">
                        <Check className="h-3 w-3 text-primary-foreground" />
                      </div>
                    )}
                  </div>

                  {/* Name */}
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-foreground truncate">
                      {member.name}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {member.isChild ? "Kind" : "Erwachsen"}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {myMemberId && (
          <p className="text-xs text-muted-foreground pt-1">
            ✓ Erkannt als{" "}
            <span className="font-medium text-foreground">
              {members.find((m) => m.id === myMemberId)?.name ?? "Unbekannt"}
            </span>
          </p>
        )}
      </CardContent>
    </Card>
  );
}
