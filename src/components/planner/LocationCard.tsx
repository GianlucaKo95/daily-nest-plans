/**
 * LocationCard
 *
 * Shows the current location of all family members who have
 * location sharing enabled, with a toggle for the current user.
 * On Apple devices, offers a choice between Apple Maps and Google Maps.
 */

import { useState } from "react";
import { MapPin, Navigation, RefreshCw, Clock, Wifi, WifiOff, AlertTriangle } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { useLocation, LocationStatus } from "@/hooks/useLocation";
import { FamilyMember } from "@/types/planner";
import { formatDistanceToNow } from "date-fns";
import { de } from "date-fns/locale";
import { cn } from "@/lib/utils";

// ── Detect Apple device ───────────────────────────────────────────────────
const isAppleDevice = () =>
  /iPad|iPhone|iPod/.test(navigator.userAgent) ||
  (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

function getGoogleMapsUrl(lat: number, lon: number) {
  return `https://www.google.com/maps?q=${lat},${lon}`;
}
function getAppleMapsUrl(lat: number, lon: number) {
  return `https://maps.apple.com/?q=${lat},${lon}`;
}

// ── Maps picker ───────────────────────────────────────────────────────────
function MapsLink({ lat, lon, children, className }: {
  lat: number;
  lon: number;
  children: React.ReactNode;
  className?: string;
}) {
  const [open, setOpen] = useState(false);

  if (!isAppleDevice()) {
    return (
      <a href={getGoogleMapsUrl(lat, lon)} target="_blank" rel="noopener noreferrer" className={className}>
        {children}
      </a>
    );
  }

  return (
    <>
      <button onClick={() => setOpen(true)} className={className}>
        {children}
      </button>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-4"
          onClick={() => setOpen(false)}
        >
          <div
            className="w-full max-w-sm bg-card rounded-2xl p-4 space-y-2 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <p className="text-sm font-semibold text-center text-foreground pb-1">
              Karte öffnen mit
            </p>
            <button
              onClick={() => { window.open(getAppleMapsUrl(lat, lon), "_blank"); setOpen(false); }}
              className="w-full flex items-center gap-3 p-3 rounded-xl hover:bg-muted transition-colors text-sm font-medium text-foreground"
            >
              🗺️ Apple Karten
            </button>
            <button
              onClick={() => { window.open(getGoogleMapsUrl(lat, lon), "_blank"); setOpen(false); }}
              className="w-full flex items-center gap-3 p-3 rounded-xl hover:bg-muted transition-colors text-sm font-medium text-foreground"
            >
              📍 Google Maps
            </button>
            <button
              onClick={() => setOpen(false)}
              className="w-full p-3 rounded-xl text-sm text-muted-foreground hover:bg-muted transition-colors"
            >
              Abbrechen
            </button>
          </div>
        </div>
      )}
    </>
  );
}

// ── Status badge ──────────────────────────────────────────────────────────
function StatusBadge({ status }: { status: LocationStatus }) {
  const config = {
    idle:        { label: "Inaktiv",         color: "text-muted-foreground", icon: WifiOff },
    requesting:  { label: "Ermittle...",     color: "text-yellow-500",       icon: Navigation },
    active:      { label: "Aktiv",           color: "text-green-500",        icon: Wifi },
    error:       { label: "Fehler",          color: "text-destructive",      icon: AlertTriangle },
    denied:      { label: "Verweigert",      color: "text-destructive",      icon: AlertTriangle },
    unsupported: { label: "Nicht verfügbar", color: "text-muted-foreground", icon: WifiOff },
  }[status];

  const Icon = config.icon;
  return (
    <span className={cn("flex items-center gap-1 text-xs font-medium", config.color)}>
      <Icon className="h-3 w-3" />{config.label}
    </span>
  );
}

// ── Main component ────────────────────────────────────────────────────────
interface LocationCardProps {
  familyId: string | null;
  memberId: string | null;
  userId: string | null;
  members: FamilyMember[];
}

export function LocationCard({ familyId, memberId, userId, members }: LocationCardProps) {
  const {
    status, myPosition, memberLocations, error,
    enableTracking, disableTracking, refreshNow,
  } = useLocation({ familyId, memberId, userId });

  const isTracking = status === "active" || status === "requesting";
  const [refreshing, setRefreshing] = useState(false);

  const handleRefresh = async () => {
    setRefreshing(true);
    refreshNow();
    setTimeout(() => setRefreshing(false), 2000);
  };

  const getMember = (id: string) => members.find((m) => m.id === id);

  const getInitials = (name: string) =>
    name.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2);

  return (
    <Card className="card-hover">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-base font-semibold">
            <MapPin className="h-4 w-4 text-primary" />
            Familienstandorte
          </CardTitle>
          <StatusBadge status={status} />
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Toggle */}
        <div className="flex items-center justify-between p-3 rounded-xl bg-muted">
          <div className="space-y-0.5">
            <Label className="text-sm font-medium">Meinen Standort teilen</Label>
            <p className="text-xs text-muted-foreground">Wird alle 5 Minuten aktualisiert</p>
          </div>
          <div className="flex items-center gap-2">
            {isTracking && (
              <Button variant="ghost" size="icon" className="h-8 w-8" onClick={handleRefresh} disabled={refreshing}>
                <RefreshCw className={cn("h-3.5 w-3.5", refreshing && "animate-spin")} />
              </Button>
            )}
            <Switch
              checked={isTracking}
              onCheckedChange={(checked) => checked ? enableTracking() : disableTracking()}
            />
          </div>
        </div>

        {/* Error */}
        {error && (
          <div className="flex gap-2 p-3 rounded-xl bg-destructive/10 border border-destructive/20 text-sm text-destructive">
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
            {error}
          </div>
        )}

        {/* My position */}
        {myPosition && (
          <div className="p-3 rounded-xl border bg-primary/5 border-primary/20 space-y-1.5">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-foreground flex items-center gap-1.5">
                <Navigation className="h-3.5 w-3.5 text-primary" />
                Mein Standort
              </p>
              <MapsLink
                lat={myPosition.latitude}
                lon={myPosition.longitude}
                className="text-xs text-primary hover:underline"
              >
                Maps öffnen →
              </MapsLink>
            </div>
            <p className="text-sm text-foreground font-medium">
              {myPosition.city ?? `${myPosition.latitude.toFixed(4)}, ${myPosition.longitude.toFixed(4)}`}
            </p>
            <p className="text-xs text-muted-foreground flex items-center gap-1">
              <Clock className="h-3 w-3" />
              Vor {formatDistanceToNow(new Date(myPosition.updatedAt), { locale: de })}
              {" "}· ~{Math.round(myPosition.accuracy)}m Genauigkeit
            </p>
          </div>
        )}

        {/* Other members */}
        {memberLocations.filter((l) => l.userId !== userId).length > 0 && (
          <div className="space-y-2">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
              Familienmitglieder
            </p>
            {memberLocations
              .filter((loc) => loc.userId !== userId)
              .map((loc) => {
                const member = getMember(loc.memberId);
                if (!member) return null;
                return (
                  <div key={loc.memberId}
                    className="flex items-center gap-3 p-3 rounded-xl border bg-card hover:bg-muted/50 transition-colors">
                    <div className="h-9 w-9 rounded-full flex items-center justify-center text-xs font-bold text-white shrink-0"
                      style={{ backgroundColor: member.color }}>
                      {member.avatar
                        ? <img src={member.avatar} alt={member.name} className="h-9 w-9 rounded-full object-cover" />
                        : getInitials(member.name)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-foreground">{member.name}</p>
                      <p className="text-xs text-muted-foreground truncate">
                        {loc.position.city ?? `${loc.position.latitude.toFixed(3)}, ${loc.position.longitude.toFixed(3)}`}
                      </p>
                      <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                        <Clock className="h-3 w-3" />
                        Vor {formatDistanceToNow(new Date(loc.position.updatedAt), { locale: de })}
                      </p>
                    </div>
                    <MapsLink
                      lat={loc.position.latitude}
                      lon={loc.position.longitude}
                      className="shrink-0 p-2 rounded-lg hover:bg-muted transition-colors text-muted-foreground hover:text-primary"
                    >
                      <MapPin className="h-4 w-4" />
                    </MapsLink>
                  </div>
                );
              })}
          </div>
        )}

        {/* Empty state */}
        {memberLocations.filter((l) => l.userId !== userId).length === 0 && !myPosition && (
          <div className="text-center py-6 space-y-2">
            <MapPin className="h-10 w-10 text-muted-foreground/30 mx-auto" />
            <p className="text-sm text-muted-foreground">Noch keine Standorte geteilt.</p>
            <p className="text-xs text-muted-foreground">
              Aktiviere die Standortfreigabe um deinen Standort mit der Familie zu teilen.
            </p>
          </div>
        )}

        {/* DSGVO hint */}
        <p className="text-xs text-muted-foreground border-t pt-3">
          🔒 Standortdaten werden verschlüsselt in der EU gespeichert und sind nur für
          Familienmitglieder sichtbar. Du kannst die Freigabe jederzeit deaktivieren.
        </p>
      </CardContent>
    </Card>
  );
}
