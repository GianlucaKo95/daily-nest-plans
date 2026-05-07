import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Share2, Copy, Check, Smartphone } from "lucide-react";
import { generateInviteLink } from "@/lib/familySharing";
import { FamilyMember, CalendarEvent, Routine, ShoppingItem, MealPlan, Reward, RewardRedemption } from "@/types/planner";
import { useToast } from "@/hooks/use-toast";

interface FamilySharingCardProps {
  members: FamilyMember[];
  events: CalendarEvent[];
  routines: Routine[];
  shoppingItems: ShoppingItem[];
  meals: MealPlan[];
  rewards: Reward[];
  redemptions: RewardRedemption[];
}

export function FamilySharingCard({ members, events, routines, shoppingItems, meals, rewards, redemptions }: FamilySharingCardProps) {
  const [inviteLink, setInviteLink] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const { toast } = useToast();

  const handleGenerateLink = () => {
    const baseUrl = window.location.origin;
    const link = generateInviteLink(baseUrl, { members, events, routines, shoppingItems, meals, rewards, redemptions });
    setInviteLink(link);
  };

  const handleCopy = async () => {
    if (!inviteLink) return;
    try {
      await navigator.clipboard.writeText(inviteLink);
      setCopied(true);
      toast({
        title: "Link kopiert!",
        description: "Der Einladungslink wurde in die Zwischenablage kopiert.",
      });
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback: select input
      toast({
        title: "Kopieren fehlgeschlagen",
        description: "Bitte markiere den Link manuell und kopiere ihn.",
        variant: "destructive",
      });
    }
  };

  const handleShare = async () => {
    if (!inviteLink) return;
    if (navigator.share) {
      try {
        await navigator.share({
          title: "Familienplaner Einladung",
          text: "Tritt unserer Familie im Familienplaner bei!",
          url: inviteLink,
        });
      } catch {
        // User cancelled share
      }
    } else {
      handleCopy();
    }
  };

  return (
    <Card className="card-hover">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-lg font-semibold">
          <Smartphone className="h-5 w-5 text-primary" />
          Auf anderem Gerät öffnen
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-sm text-muted-foreground">
          Generiere einen Einladungslink, um die Familie auf einem anderen Gerät (z.B. Handy) zu öffnen.
          Nach dem ersten Öffnen wird das Gerät automatisch erkannt.
        </p>

        {!inviteLink ? (
          <Button onClick={handleGenerateLink} className="w-full gap-2" disabled={members.length === 0}>
            <Share2 className="h-4 w-4" />
            Einladungslink generieren
          </Button>
        ) : (
          <div className="space-y-3">
            <div className="flex gap-2">
              <Input
                value={inviteLink}
                readOnly
                className="text-xs font-mono"
                onClick={(e) => (e.target as HTMLInputElement).select()}
              />
              <Button
                variant="outline"
                size="icon"
                onClick={handleCopy}
                className="shrink-0"
              >
                {copied ? <Check className="h-4 w-4 text-green-500" /> : <Copy className="h-4 w-4" />}
              </Button>
            </div>
            <div className="flex gap-2">
              {navigator.share && (
                <Button variant="secondary" onClick={handleShare} className="flex-1 gap-2">
                  <Share2 className="h-4 w-4" />
                  Teilen
                </Button>
              )}
              <Button variant="outline" onClick={handleGenerateLink} className="flex-1 gap-2">
                Neuen Link generieren
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">
              ⚠️ Der Link enthält die aktuelle Familienkonfiguration. Änderungen nach dem Generieren sind im Link nicht enthalten.
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
