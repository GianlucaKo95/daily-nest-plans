/**
 * useEventChangelog
 *
 * Tracks event changes and fetches changelog entries since last login.
 */

import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/lib/supabase";
import { CalendarEvent } from "@/types/planner";
import { toLocalDate } from "@/lib/eventUtils";

const NOTIFY_FN = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/notify-changes`;
const LAST_SEEN_KEY = "daily-nest-last-seen";

export interface ChangelogEntry {
  id:              string;
  action:          "created" | "updated" | "deleted";
  changed_by:      string;
  changed_by_name: string | null;
  event_id:        string;
  event_title:     string;
  event_date:      string | null;
  event_time:      string | null;
  event_location:  string | null;
  changed_fields:  string[] | null;
  created_at:      string;
}

export function useEventChangelog(
  familyId:   string | null,
  memberId:   string | null,
  members:    Array<{ id: string; name: string }>,
) {
  const [unreadCount,    setUnreadCount]    = useState(0);
  const [changelog,      setChangelog]      = useState<ChangelogEntry[]>([]);
  const [lastSeen, setLastSeen] = useState<string | null>(() => localStorage.getItem(LAST_SEEN_KEY));

  // Update last seen when user visits the changelog
  const markAllRead = useCallback(() => {
    const now = new Date().toISOString();
    localStorage.setItem(LAST_SEEN_KEY, now);
    setLastSeen(now);
    setUnreadCount(0);
    setChangelog([]);
  }, []);

  // Load changelog entries since last login
  const loadChangelog = useCallback(async () => {
    if (!familyId || !supabase || !memberId) return;

    const since = lastSeen ?? new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(); // fallback: 30 days

    const { data, error } = await supabase
      .from("event_changelog")
      .select("*")
      .eq("family_id", familyId)
      .neq("changed_by", memberId)   // exclude own changes
      .gte("created_at", since)
      .order("created_at", { ascending: false })
      .limit(50);

    if (error) { console.error("[useEventChangelog]", error); return; }
    setChangelog(data ?? []);
    setUnreadCount((data ?? []).length);
  }, [familyId, memberId, lastSeen]);

  // Load on mount
  useEffect(() => {
    loadChangelog();
  }, [loadChangelog]);

  // Send change notification
  const notifyChange = useCallback(async (
    action:    "created" | "updated" | "deleted",
    event:     CalendarEvent,
    prevEvent?: CalendarEvent,
  ) => {
    if (!familyId || !memberId) return;
    if (!supabase) return;

    const name = members.find((m) => m.id === memberId)?.name || "Jemand";

    try {
      const { data: { session } } = await supabase.auth.getSession();
      const token = session?.access_token;

      await fetch(NOTIFY_FN, {
        method: "POST",
        headers: {
          "Content-Type":  "application/json",
          "Authorization": `Bearer ${token}`,
        },
        body: JSON.stringify({
          familyId,
          memberId,
          memberName: name,
          action,
          event,
          prevEvent,
        }),
      });
    } catch (err) {
      console.error("[useEventChangelog] notifyChange error:", err);
    }
  }, [familyId, memberId, members]);

  const formatEntry = useCallback((entry: ChangelogEntry): { text: string; sub: string } => {
    const who  = entry.changed_by_name || members.find((m) => m.id === entry.changed_by)?.name || "Jemand";
    const verb = { created: "eingetragen", updated: "geändert", deleted: "gelöscht" }[entry.action];
    const when = [
      entry.event_date && toLocalDate(entry.event_date).toLocaleDateString("de-DE", { weekday: "short", day: "numeric", month: "short" }),
      entry.event_time && `${entry.event_time} Uhr`,
      entry.event_location,
    ].filter(Boolean).join(", ");
    return { text: `${who} hat „${entry.event_title}“ ${verb}`, sub: when };
  }, [members]);

  return {
    unreadCount,
    changelog,
    loadChangelog,
    markAllRead,
    notifyChange,
    formatEntry,
  };
}
