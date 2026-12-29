/**
 * useGoogleCalendar
 *
 * Hook for managing Google Calendar connection and sync.
 * Handles: connect, disconnect, sync events bidirectionally.
 */

import { useState, useCallback, useEffect, useMemo } from "react";
import {
  isGoogleConnected,
  startGoogleAuth,
  disconnectGoogle,
  listCalendars,
  fetchGoogleEvents,
  createGoogleEvent,
  updateGoogleEvent,
  deleteGoogleEvent,
  toGoogleEvent,
  fromGoogleEvent,
} from "@/lib/googleCalendar";
import { CalendarEvent, Updater } from "@/types/planner";
import { generateUUID } from "@/lib/uuid";

const LS_CALENDAR_ID = "google-selected-calendar-id";
const LS_LAST_SYNC   = "google-last-sync";
const LS_EVENT_MAP   = "google-event-id-map"; // familienplaner-id → google-id

export interface GoogleCalendarState {
  connected: boolean;
  syncing: boolean;
  lastSync: Date | null;
  selectedCalendarId: string | null;
  calendars: { id: string; summary: string }[];
  error: string | null;
}

interface UseGoogleCalendarReturn {
  state: GoogleCalendarState;
  connect: () => void;
  disconnect: () => void;
  selectCalendar: (id: string) => void;
  syncFromGoogle: (setEvents: Updater<CalendarEvent[]>) => Promise<void>;
  pushEventToGoogle: (event: CalendarEvent) => Promise<boolean>;
  updateEventInGoogle: (event: CalendarEvent) => Promise<boolean>;
  deleteEventFromGoogle: (eventId: string) => Promise<boolean>;
}

// Persistent map: familienplaner event id → google event id
function getEventMap(): Record<string, string> {
  try { return JSON.parse(localStorage.getItem(LS_EVENT_MAP) ?? "{}"); } catch { return {}; }
}
function setEventMap(map: Record<string, string>) {
  localStorage.setItem(LS_EVENT_MAP, JSON.stringify(map));
}

export function useGoogleCalendar(): UseGoogleCalendarReturn {
  const [state, setState] = useState<GoogleCalendarState>({
    connected:          isGoogleConnected(),
    syncing:            false,
    lastSync:           localStorage.getItem(LS_LAST_SYNC)
                          ? new Date(localStorage.getItem(LS_LAST_SYNC)!)
                          : null,
    selectedCalendarId: localStorage.getItem(LS_CALENDAR_ID),
    calendars:          [],
    error:              null,
  });

  // Load calendars when connected
  useEffect(() => {
    if (!state.connected) return;
    listCalendars().then((cals) => {
      setState((s) => ({ ...s, calendars: cals }));
      // Auto-select primary if none selected
      if (!state.selectedCalendarId && cals.length > 0) {
        const primary = cals.find((c) => c.id === "primary") ?? cals[0];
        localStorage.setItem(LS_CALENDAR_ID, primary.id);
        setState((s) => ({ ...s, selectedCalendarId: primary.id }));
      }
    });
  }, [state.connected, state.selectedCalendarId]);

  const connect = useCallback(() => startGoogleAuth(), []);

  const disconnect = useCallback(() => {
    disconnectGoogle();
    localStorage.removeItem(LS_CALENDAR_ID);
    localStorage.removeItem(LS_LAST_SYNC);
    localStorage.removeItem(LS_EVENT_MAP);
    setState((s) => ({
      ...s,
      connected: false,
      calendars: [],
      selectedCalendarId: null,
      lastSync: null,
    }));
  }, []);

  const selectCalendar = useCallback((id: string) => {
    localStorage.setItem(LS_CALENDAR_ID, id);
    setState((s) => ({ ...s, selectedCalendarId: id }));
  }, []);

  /** Pull events from Google and merge into Familienplaner */
  const syncFromGoogle = useCallback(async (
    setEvents: Updater<CalendarEvent[]>
  ) => {
    const calId = state.selectedCalendarId;
    if (!calId) return;

    setState((s) => ({ ...s, syncing: true, error: null }));
    try {
      const now      = new Date();
      const timeMin  = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      const timeMax  = new Date(now.getFullYear(), now.getMonth() + 3, 31);

      const googleEvents = await fetchGoogleEvents(calId, timeMin, timeMax);
      const eventMap     = getEventMap();
      const reverseMap   = Object.fromEntries(
        Object.entries(eventMap).map(([k, v]) => [v, k])
      );

      const imported: CalendarEvent[] = googleEvents.map((g) => {
        const existingId = reverseMap[g.id ?? ""];
        return {
          ...fromGoogleEvent(g),
          id: existingId ?? generateUUID(),
        } as CalendarEvent;
      });

      // Update event map
      googleEvents.forEach((g, i) => {
        if (g.id) eventMap[imported[i].id] = g.id;
      });
      setEventMap(eventMap);

      const now2 = new Date();
      localStorage.setItem(LS_LAST_SYNC, now2.toISOString());
      setState((s) => ({ ...s, syncing: false, lastSync: now2 }));
      setEvents((prev) => {
        const known = new Map(prev.map((e) => [e.id, e]));
        const isOwn = (id: string) => known.has(id) && known.get(id)!.source !== "google-calendar";
        return [
          ...prev.filter((e) => e.source !== "google-calendar"),
          // Events created here are already in the list, and Google does not know who an event is for
          ...imported
            .filter((e) => !isOwn(e.id))
            .map((e) => ({ ...e, assignedTo: known.get(e.id)?.assignedTo ?? [] })),
        ];
      });
    } catch {
      setState((s) => ({ ...s, syncing: false, error: "Sync fehlgeschlagen." }));
    }
  }, [state.selectedCalendarId]);

  /** Push a new Familienplaner event to Google */
  const pushEventToGoogle = useCallback(async (event: CalendarEvent): Promise<boolean> => {
    const calId = state.selectedCalendarId;
    if (!calId) return false;
    const g = await createGoogleEvent(calId, toGoogleEvent(event));
    if (!g?.id) return false;
    const map = getEventMap();
    map[event.id] = g.id;
    setEventMap(map);
    return true;
  }, [state.selectedCalendarId]);

  /** Update an existing event in Google */
  const updateEventInGoogle = useCallback(async (event: CalendarEvent): Promise<boolean> => {
    const calId   = state.selectedCalendarId;
    const googleId = getEventMap()[event.id];
    if (!calId || !googleId) return false;
    const result = await updateGoogleEvent(calId, googleId, toGoogleEvent(event));
    return result !== null;
  }, [state.selectedCalendarId]);

  /** Delete an event from Google */
  const deleteEventFromGoogle = useCallback(async (eventId: string): Promise<boolean> => {
    const calId    = state.selectedCalendarId;
    const googleId = getEventMap()[eventId];
    if (!calId || !googleId) return false;
    const ok = await deleteGoogleEvent(calId, googleId);
    if (ok) {
      const map = getEventMap();
      delete map[eventId];
      setEventMap(map);
    }
    return ok;
  }, [state.selectedCalendarId]);

  return useMemo(() => ({
    state, connect, disconnect, selectCalendar, syncFromGoogle,
    pushEventToGoogle, updateEventInGoogle, deleteEventFromGoogle,
  }), [state, connect, disconnect, selectCalendar, syncFromGoogle, pushEventToGoogle, updateEventInGoogle, deleteEventFromGoogle]);
}
