/**
 * useCalDAVSync
 *
 * Manages CalDAV configuration and syncs events with Nextcloud/Synology/generic CalDAV.
 */

import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/lib/supabase";
import { CalendarEvent } from "@/types/planner";

const CALDAV_FN = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/caldav-sync`;

async function callCalDAV(body: object): Promise<Record<string, unknown>> {
  const { data: { session } } = await supabase!.auth.getSession();
  const token = session?.access_token;
  const res = await fetch(CALDAV_FN, {
    method: "POST",
    headers: { "Content-Type": "application/json", "Authorization": `Bearer ${token}` },
    body: JSON.stringify(body),
  });
  return res.json();
}

export interface CalDAVCalendar {
  url:         string;
  displayName: string;
  color:       string;
}

export interface CalDAVConfig {
  enabled:             boolean;
  serverUrl:           string;
  username:            string;
  serverType:          "nextcloud" | "synology" | "generic";
  selectedCalendars:   CalDAVCalendar[];
}

export function useCalDAVSync(familyId: string | null) {
  const [config, setConfig]         = useState<CalDAVConfig | null>(null);
  const [loading, setLoading]       = useState(false);

  // Load existing config
  useEffect(() => {
    if (!familyId || !supabase) return;
    supabase
      .from("caldav_config")
      .select("*")
      .eq("family_id", familyId)
      .maybeSingle()
      .then(({ data }) => {
        if (data) {
          setConfig({
            enabled:           data.enabled,
            serverUrl:         data.server_url,
            username:          data.username,
            serverType:        data.server_type ?? "nextcloud",
            selectedCalendars: data.selected_calendars ?? [],
          });
        }
      });
  }, [familyId]);

  // List available calendars on the server
  const listCalendars = useCallback(async (
    url: string,
    username: string,
    password: string,
  ): Promise<CalDAVCalendar[]> => {
    const data = await callCalDAV({ action: "list-calendars", url, username, password });
    if (!data.ok) throw new Error(data.error as string ?? "Fehler beim Laden der Kalender");
    return (data.calendars as CalDAVCalendar[]) ?? [];
  }, []);

  // Save config to DB
  const saveConfig = useCallback(async (
    serverUrl: string,
    username:  string,
    password:  string,
    serverType: string,
    selectedCalendars: CalDAVCalendar[],
  ) => {
    if (!familyId || !supabase) return false;
    const { error } = await supabase.from("caldav_config").upsert({
      family_id:          familyId,
      server_url:         serverUrl,
      username,
      password,
      server_type:        serverType,
      selected_calendars: selectedCalendars,
      enabled:            true,
      updated_at:         new Date().toISOString(),
    }, { onConflict: "family_id" });
    if (error) throw error;
    setConfig({ enabled: true, serverUrl, username, serverType: serverType as "nextcloud", selectedCalendars });
    return true;
  }, [familyId]);

  // Toggle sync on/off
  const toggleEnabled = useCallback(async (enabled: boolean) => {
    if (!familyId || !supabase) return;
    await supabase.from("caldav_config").update({ enabled }).eq("family_id", familyId);
    setConfig((c) => c ? { ...c, enabled } : c);
  }, [familyId]);

  // Push a single event
  const pushEvent = useCallback(async (event: CalendarEvent) => {
    if (!config?.enabled || !familyId) return;
    await callCalDAV({ direction: "push", familyId, event });
  }, [config, familyId]);

  // Delete an event
  const deleteCalDAVEvent = useCallback(async (eventId: string) => {
    if (!config?.enabled || !familyId) return;
    await callCalDAV({ direction: "delete", familyId, eventId });
  }, [config, familyId]);

  return { config, loading, listCalendars, saveConfig, toggleEnabled, pushEvent, deleteCalDAVEvent };
}
