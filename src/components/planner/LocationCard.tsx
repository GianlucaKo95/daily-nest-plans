import { useState } from "react";
import { formatDistanceToNow } from "date-fns";
import { de } from "date-fns/locale";
import { MapPin } from "lucide-react";
import type { FamilyMember } from "@/types/planner";
import { useLocation, type LocationStatus } from "@/hooks/useLocation";
import { Button } from "@/components/ui/button";
import { Dialog, DialogBody, DialogContent } from "@/components/ui/dialog";
import { Empty, Section, SwitchRow } from "./parts";
import { Avatar } from "./people";

interface Place { latitude: number; longitude: number; city?: string | null; updatedAt: string }

const isAppleDevice =
  /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

const googleMaps = (p: Place) => `https://www.google.com/maps?q=${p.latitude},${p.longitude}`;
const appleMaps = (p: Place) => `https://maps.apple.com/?q=${p.latitude},${p.longitude}`;

const HINT: Record<LocationStatus, string> = {
  idle: "Wird alle 5 Minuten aktualisiert, solange die App offen ist",
  requesting: "Wird ermittelt",
  active: "Wird alle 5 Minuten aktualisiert, solange die App offen ist",
  error: "Gerade nicht verfügbar",
  denied: "Der Zugriff ist in den Einstellungen gesperrt",
  unsupported: "Dieses Gerät kann das nicht",
};

export function LocationCard({ familyId, memberId, userId, members }: {
  familyId: string | null; memberId: string | null; userId: string | null; members: FamilyMember[];
}) {
  const { status, myPosition, memberLocations, error, enableTracking, disableTracking, refreshNow } =
    useLocation({ familyId, memberId, userId });
  const [place, setPlace] = useState<Place | null>(null);
  const sharing = status === "active" || status === "requesting";

  const open = (p: Place) => (isAppleDevice ? setPlace(p) : window.open(googleMaps(p), "_blank", "noopener"));
  const me = members.find((m) => m.id === memberId);
  const rows = [
    ...(myPosition ? [{ key: "me", member: me, name: me ? `${me.name} (du)` : "Du", position: myPosition as Place }] : []),
    ...memberLocations.filter((l) => l.userId !== userId).flatMap((l) => {
      const member = members.find((m) => m.id === l.memberId);
      return member ? [{ key: l.memberId, member, name: member.name, position: l.position as Place }] : [];
    }),
  ];

  return (
    <>
      <Section title="Wo sind alle?" action={sharing && <Button variant="ghost" size="sm" onClick={refreshNow}>Aktualisieren</Button>} flush>
        {rows.length === 0 && <Empty className="px-4 pb-4">Noch teilt niemand den Standort</Empty>}
        <ul className="pb-2">
          {rows.map((r) => (
            <li key={r.key}>
              <button type="button" onClick={() => open(r.position)} className="flex min-h-14 w-full items-center gap-3 px-4 text-left transition-colors hover:bg-line/[0.03]">
                {r.member && <Avatar member={r.member} size="lg" />}
                <span className="min-w-0 flex-1">
                  <span className="block truncate">{r.name}</span>
                  <span className="block truncate text-sm text-muted-foreground">
                    {r.position.city ?? `${r.position.latitude.toFixed(3)}, ${r.position.longitude.toFixed(3)}`}, vor {formatDistanceToNow(new Date(r.position.updatedAt), { locale: de })}
                  </span>
                </span>
                <MapPin className="text-muted-foreground" />
              </button>
            </li>
          ))}
        </ul>
      </Section>

      <Section>
        <SwitchRow
          label="Meinen Standort teilen" hint={HINT[status]} checked={sharing} disabled={status === "unsupported"}
          onChange={(on) => (on ? enableTracking() : disableTracking())}
        />
        {error && <p className="pt-3 text-destructive">{error}</p>}
      </Section>

      <Dialog open={!!place} onOpenChange={(o) => !o && setPlace(null)}>
        <DialogContent title="Öffnen mit" className="sm:max-w-xs">
          <DialogBody className="grid gap-2 !space-y-0 pb-[max(20px,env(safe-area-inset-bottom))]">
            {place && [["Apple Karten", appleMaps(place)], ["Google Maps", googleMaps(place)]].map(([label, href]) => (
              <Button key={label} asChild variant="outline">
                <a href={href} target="_blank" rel="noopener noreferrer" onClick={() => setPlace(null)}>{label}</a>
              </Button>
            ))}
          </DialogBody>
        </DialogContent>
      </Dialog>
    </>
  );
}
