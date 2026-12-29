/**
 * usePushNotifications
 *
 * Manages Web Push subscription for the current device.
 * - Requests permission from user
 * - Subscribes to push via Service Worker
 * - Saves subscription to Supabase (push_subscriptions table)
 * - Unsubscribes on demand
 */

import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/lib/supabase";

// Your VAPID public key — update this if you regenerate keys
const VAPID_PUBLIC_KEY = "BB2xyWKOi-49vzaTQ8lAodissGnLt8_67UvsKFfOwlgtT1H-508x2Qxozz3uen9d2OwHreLlZgmG8ysW4gLLUYM";

export type PushStatus = "idle" | "loading" | "granted" | "denied" | "unsupported";

interface UsePushNotificationsReturn {
  status: PushStatus;
  isSubscribed: boolean;
  subscribe: () => Promise<void>;
  unsubscribe: () => Promise<void>;
}

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  return Uint8Array.from([...rawData].map((char) => char.charCodeAt(0)));
}

export function usePushNotifications(
  familyId: string | null,
  userId: string | null
): UsePushNotificationsReturn {
  const [status, setStatus] = useState<PushStatus>("idle");
  const [isSubscribed, setIsSubscribed] = useState(false);

  // Check existing subscription on mount
  useEffect(() => {
    if (!("serviceWorker" in navigator) || !("PushManager" in window)) {
      setStatus("unsupported");
      return;
    }

    if (Notification.permission === "denied") {
      setStatus("denied");
      return;
    }

    navigator.serviceWorker.ready.then(async (reg) => {
      const existing = await reg.pushManager.getSubscription();
      if (existing) {
        setIsSubscribed(true);
        setStatus("granted");
      }
    });
  }, []);

  const subscribe = useCallback(async () => {
    if (!familyId || !userId) return;
    if (!("serviceWorker" in navigator) || !("PushManager" in window)) {
      setStatus("unsupported");
      return;
    }

    setStatus("loading");

    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setStatus("denied");
        return;
      }

      const reg = await navigator.serviceWorker.ready;
      const subscription = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY) as BufferSource,
      });

      // Save to Supabase
      if (supabase) {
        const subJson = subscription.toJSON();
        await supabase.from("push_subscriptions").upsert({
          user_id: userId,
          family_id: familyId,
          endpoint: subJson.endpoint,
          p256dh: subJson.keys?.p256dh,
          auth: subJson.keys?.auth,
          updated_at: new Date().toISOString(),
        }, { onConflict: "user_id,family_id" });
      }

      setIsSubscribed(true);
      setStatus("granted");
    } catch (err) {
      console.error("[usePushNotifications] subscribe error:", err);
      setStatus("denied");
    }
  }, [familyId, userId]);

  const unsubscribe = useCallback(async () => {
    if (!userId || !familyId) return;

    const reg = await navigator.serviceWorker.ready;
    const subscription = await reg.pushManager.getSubscription();
    if (subscription) await subscription.unsubscribe();

    if (supabase) {
      await supabase
        .from("push_subscriptions")
        .delete()
        .eq("user_id", userId)
        .eq("family_id", familyId);
    }

    setIsSubscribed(false);
    setStatus("idle");
  }, [userId, familyId]);

  return { status, isSubscribed, subscribe, unsubscribe };
}
