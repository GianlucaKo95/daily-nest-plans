import { useCallback, useEffect, useRef } from "react";
import type { CalendarEvent, FamilyMember, Updater } from "@/types/planner";
import { birthdayCalendar } from "@/lib/appleEvents";
import { isHolidayEvent } from "@/lib/eventUtils";
import { syncAssigneesByTitle } from "@/lib/calendarExport";
import type { AppleCalendar } from "./useAppleCalendar";
import { useGoogleCalendar } from "./useGoogleCalendar";
import { useCalDAVSync } from "./useCalDAVSync";
import { useEventChangelog } from "./useEventChangelog";

/** Every change to an event goes through here, so connected calendars and the family hear about it. */
export function useEventActions({ events, setEvents, ready, members, familyId, myMemberId, apple }: {
  events: CalendarEvent[]; setEvents: Updater<CalendarEvent[]>; ready: boolean; members: FamilyMember[];
  familyId: string | null; myMemberId: string | null; apple: AppleCalendar;
}) {
  const google = useGoogleCalendar();
  const { pushEvent, deleteCalDAVEvent } = useCalDAVSync(familyId);
  const changelog = useEventChangelog(familyId, myMemberId, members);
  const { notifyChange } = changelog;

  const { connected, selectedCalendarId } = google.state;
  const { syncFromGoogle } = google;
  const synced = useRef(false);
  useEffect(() => {
    if (synced.current || !ready || !connected || !selectedCalendarId) return;
    if (localStorage.getItem("google-auto-sync") !== "true") return;
    synced.current = true;
    syncFromGoogle(setEvents);
  }, [ready, connected, selectedCalendarId, syncFromGoogle, setEvents]);

  const create = useCallback((event: CalendarEvent) => {
    // Without a birthday calendar in iCloud birthdays stay here
    const calendar = event.eventType === "birthday" ? birthdayCalendar(apple.status)?.url : event.apple?.calendar;
    if (apple.enabled && (event.eventType !== "birthday" || calendar)) {
      apple.create({ ...event, source: "apple", apple: calendar ? { ref: "", calendar } : undefined }).then((ok) => { if (ok) notifyChange("created", event); });
      return;
    }
    setEvents((prev) => [...prev, event]);
    if (google.state.connected) google.pushEventToGoogle(event);
    pushEvent(event);
    notifyChange("created", event);
  }, [setEvents, google, apple, pushEvent, notifyChange]);

  const update = useCallback((event: CalendarEvent) => {
    if (event.source === "apple") {
      const was = apple.events.find((e) => e.id === event.id);
      if (was) apple.update(was, event).then((ok) => { if (ok) notifyChange("updated", event, was); });
      return;
    }
    const before = events.find((e) => e.id === event.id);
    if (!before || isHolidayEvent(before)) return;
    const people = (e: CalendarEvent) => [...e.assignedTo].sort().join();
    setEvents((prev) =>
      people(before) !== people(event)
        ? syncAssigneesByTitle(prev, event)
        : prev.map((e) => (e.id === event.id ? event : e))
    );
    if (google.state.connected && event.source !== "google-calendar") google.updateEventInGoogle(event);
    notifyChange("updated", event, before);
  }, [events, setEvents, google, apple, notifyChange]);

  const remove = useCallback((id: string, onlyThisDay = false) => {
    const inApple = apple.events.find((e) => e.id === id);
    if (inApple) {
      apple.remove(inApple, onlyThisDay).then((ok) => { if (ok) notifyChange("deleted", inApple); });
      return;
    }
    const event = events.find((e) => e.id === id);
    if (!event || isHolidayEvent(event)) return;
    setEvents((prev) => prev.filter((e) => e.id !== id));
    if (google.state.connected) google.deleteEventFromGoogle(id);
    deleteCalDAVEvent(id);
    notifyChange("deleted", event);
  }, [events, setEvents, google, apple, deleteCalDAVEvent, notifyChange]);

  return { create, update, remove, changelog, google, apple };
}

export type EventActions = ReturnType<typeof useEventActions>;
