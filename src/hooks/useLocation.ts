/**
 * useLocation
 *
 * Tracks the current device's GPS position using the Browser Geolocation API.
 * - Updates on a configurable interval (default: every 5 minutes)
 * - Saves position to Supabase (location_updates table) when authenticated
 * - Exposes positions of all family members via Realtime subscription
 * - Reverse-geocodes coordinates to a human-readable city name
 */

import { useState, useEffect, useRef, useCallback } from "react";
import { supabase } from "@/lib/supabase";

export interface DevicePosition {
  latitude: number;
  longitude: number;
  accuracy: number; // meters
  city?: string;    // reverse-geocoded
  updatedAt: string; // ISO string
}

export interface MemberLocation {
  memberId: string;   // FamilyMember.id
  userId: string;     // Supabase auth user id
  position: DevicePosition;
}

export type LocationStatus =
  | "idle"
  | "requesting"
  | "active"
  | "error"
  | "denied"
  | "unsupported";

interface UseLocationOptions {
  familyId: string | null;
  memberId: string | null;   // the current user's FamilyMember.id
  userId: string | null;
  intervalMs?: number;       // how often to update (default: 5 min)
  enabled?: boolean;         // opt-in (default: false until user grants)
}

interface UseLocationReturn {
  status: LocationStatus;
  myPosition: DevicePosition | null;
  memberLocations: MemberLocation[];
  error: string | null;
  enableTracking: () => void;
  disableTracking: () => void;
  refreshNow: () => void;
}

// ── Reverse geocode via free nominatim API ────────────────────────────────
async function reverseGeocode(lat: number, lon: number): Promise<string | undefined> {
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lon}&format=json&zoom=10`,
      { headers: { "Accept-Language": "de" } }
    );
    if (!res.ok) return undefined;
    const data = await res.json();
    return data.address?.city || data.address?.town || data.address?.village || data.address?.county;
  } catch {
    return undefined;
  }
}

// ── Save position to Supabase ─────────────────────────────────────────────
async function savePosition(
  familyId: string,
  memberId: string,
  userId: string,
  position: DevicePosition
) {
  if (!supabase) return;
  // Save to location_updates (family map view)
  await supabase.from("location_updates").upsert(
    {
      family_id: familyId,
      member_id: memberId,
      user_id: userId,
      latitude: position.latitude,
      longitude: position.longitude,
      accuracy: position.accuracy,
      city: position.city ?? null,
      updated_at: position.updatedAt,
    },
    { onConflict: "family_id,member_id" }
  );
  // Also sync to push_subscriptions so send-reminders can calculate travel time
  await supabase.from("push_subscriptions").update({
    lat: position.latitude,
    lng: position.longitude,
    location_updated_at: position.updatedAt,
  }).eq("user_id", userId).eq("family_id", familyId);
}

export function useLocation({
  familyId,
  memberId,
  userId,
  intervalMs = 5 * 60 * 1000, // 5 minutes
  enabled: initialEnabled = false,
}: UseLocationOptions): UseLocationReturn {
  const [status, setStatus] = useState<LocationStatus>("idle");
  const [myPosition, setMyPosition] = useState<DevicePosition | null>(null);
  const [memberLocations, setMemberLocations] = useState<MemberLocation[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [enabled, setEnabled] = useState(initialEnabled);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const watchIdRef = useRef<number | null>(null);

  // ── Get current position once ────────────────────────────────────────
  const fetchPosition = useCallback(async () => {
    if (!navigator.geolocation) {
      setStatus("unsupported");
      setError("Geolocation wird von diesem Browser nicht unterstützt.");
      return;
    }

    // Check permission status first — don't prompt if already denied
    if (navigator.permissions) {
      try {
        const perm = await navigator.permissions.query({ name: "geolocation" });
        if (perm.state === "denied") {
          setStatus("denied");
          setError("Standortzugriff wurde verweigert. Bitte in den Browser-Einstellungen erlauben.");
          return;
        }
        // If already granted, skip the prompt — browser uses cached permission
      } catch { /* permissions API not supported, continue normally */ }
    }

    setStatus("requesting");

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const city = await reverseGeocode(pos.coords.latitude, pos.coords.longitude);
        const position: DevicePosition = {
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
          accuracy: pos.coords.accuracy,
          city,
          updatedAt: new Date().toISOString(),
        };

        setMyPosition(position);
        setStatus("active");
        setError(null);

        // Save to Supabase if authenticated
        if (familyId && memberId && userId) {
          await savePosition(familyId, memberId, userId, position);
        }
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          setStatus("denied");
          setError("Standortzugriff wurde verweigert. Bitte in den Browser-Einstellungen erlauben.");
        } else {
          setStatus("error");
          setError("Standort konnte nicht ermittelt werden.");
        }
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  }, [familyId, memberId, userId]);

  // ── Start / stop interval ────────────────────────────────────────────
  useEffect(() => {
    if (!enabled) {
      if (intervalRef.current) clearInterval(intervalRef.current);
      return;
    }

    // On iOS, don't immediately request GPS — load last known position first
    // Only trigger GPS after a short delay to avoid permission prompt on every launch
    const startDelay = setTimeout(() => {
      fetchPosition();
      intervalRef.current = setInterval(fetchPosition, intervalMs);
    }, 3000); // 3 second delay — app loads first, user is already interacting

    return () => {
      clearTimeout(startDelay);
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [enabled, fetchPosition, intervalMs]);

  // ── Realtime: subscribe to family member locations ────────────────────
  useEffect(() => {
    if (!supabase || !familyId) return;

    // Load existing locations
    (async () => {
      const { data } = await supabase
        .from("location_updates")
        .select("*")
        .eq("family_id", familyId);

      if (data) {
        setMemberLocations(
          data.map((row) => ({
            memberId: row.member_id,
            userId: row.user_id,
            position: {
              latitude: row.latitude,
              longitude: row.longitude,
              accuracy: row.accuracy,
              city: row.city,
              updatedAt: row.updated_at,
            },
          }))
        );
      }
    })();

    // Subscribe to changes
    const channel = supabase
      .channel(`location:${familyId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "location_updates", filter: `family_id=eq.${familyId}` },
        (payload) => {
          const row = payload.new as {
            member_id: string; user_id: string; latitude: number;
            longitude: number; accuracy: number; city?: string; updated_at: string;
          };
          if (!row?.member_id) return;

          const updated: MemberLocation = {
            memberId: row.member_id,
            userId: row.user_id,
            position: {
              latitude: row.latitude,
              longitude: row.longitude,
              accuracy: row.accuracy,
              city: row.city,
              updatedAt: row.updated_at,
            },
          };

          setMemberLocations((prev) => {
            const exists = prev.findIndex((l) => l.memberId === row.member_id);
            if (exists >= 0) {
              const next = [...prev];
              next[exists] = updated;
              return next;
            }
            return [...prev, updated];
          });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [familyId]);

  // ── Persist tracking preference in localStorage ───────────────────────
  useEffect(() => {
    const saved = localStorage.getItem("family-planner-location-enabled");
    if (saved === "true") setEnabled(true);
  }, []);

  const enableTracking = useCallback(() => {
    setEnabled(true);
    localStorage.setItem("family-planner-location-enabled", "true");
  }, []);

  const disableTracking = useCallback(() => {
    setEnabled(false);
    localStorage.setItem("family-planner-location-enabled", "false");
    setMyPosition(null);
    setStatus("idle");
    if (intervalRef.current) clearInterval(intervalRef.current);
    if (watchIdRef.current) navigator.geolocation.clearWatch(watchIdRef.current);
  }, []);

  const refreshNow = useCallback(() => {
    if (enabled) fetchPosition();
  }, [enabled, fetchPosition]);

  return {
    status,
    myPosition,
    memberLocations,
    error,
    enableTracking,
    disableTracking,
    refreshNow,
  };
}
