import { generateUUID } from "@/lib/uuid";
import { CalendarEvent, FamilyMember, RecurrenceType } from "@/types/planner";
import { format } from "date-fns";

interface ExportData {
  version: "1.0";
  exportedAt: string;
  events: CalendarEvent[];
  members?: FamilyMember[];
}

// Export calendar data as JSON
export function exportToJSON(events: CalendarEvent[], members?: FamilyMember[]): string {
  const data: ExportData = {
    version: "1.0",
    exportedAt: new Date().toISOString(),
    events: events.map(event => ({
      ...event,
      date: new Date(event.date).toISOString() as unknown as Date,
    })),
    members,
  };
  return JSON.stringify(data, null, 2);
}

// Detect recurrence pattern from a sorted list of dates
function detectRecurrencePattern(dates: Date[]): RecurrenceType {
  if (dates.length < 2) return "none";
  
  const sorted = [...dates].sort((a, b) => a.getTime() - b.getTime());
  const diffs: number[] = [];
  
  for (let i = 1; i < sorted.length; i++) {
    diffs.push(Math.round((sorted[i].getTime() - sorted[i - 1].getTime()) / (1000 * 60 * 60 * 24)));
  }
  
  // Check if all diffs are roughly the same
  const avg = diffs.reduce((a, b) => a + b, 0) / diffs.length;
  const allSimilar = diffs.every(d => Math.abs(d - avg) <= 2);
  
  if (!allSimilar) return "none";
  
  if (avg >= 1 && avg <= 2) return "daily";
  if (avg >= 5 && avg <= 9) return "weekly";
  if (avg >= 26 && avg <= 35) return "monthly";
  if (avg >= 360 && avg <= 370) return "yearly";
  
  return "none";
}

// Merge separate events with same title into recurring events
function mergeSeriesEvents(events: CalendarEvent[]): CalendarEvent[] {
  const titleGroups = new Map<string, CalendarEvent[]>();
  
  for (const event of events) {
    // Include time in key so same-title events at different times are NOT merged
    const timeKey = event.isAllDay ? "allday" : (event.time || "allday");
    const key = `${event.title.trim().toLowerCase()}__${timeKey}`;
    if (!titleGroups.has(key)) titleGroups.set(key, []);
    titleGroups.get(key)!.push(event);
  }
  
  const result: CalendarEvent[] = [];
  
  for (const [, group] of titleGroups) {
    if (group.length < 3 || group[0].recurrence !== "none") {
      // Too few to detect pattern, or already has recurrence – keep as-is
      result.push(...group);
      continue;
    }
    
    const dates = group.map(e => new Date(e.date));
    const pattern = detectRecurrencePattern(dates);
    
    if (pattern === "none") {
      result.push(...group);
      continue;
    }
    
    // Merge: use the earliest event as base, combine all assignedTo
    const sorted = [...group].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    const base = sorted[0];
    const allAssignees = [...new Set(sorted.flatMap(e => e.assignedTo))];
    
    result.push({
      ...base,
      assignedTo: allAssignees,
      recurrence: pattern,
    });
  }
  
  return result;
}

// Import calendar data from JSON
export function importFromJSON(jsonString: string): { events: CalendarEvent[]; members?: FamilyMember[] } {
  try {
    const data = JSON.parse(jsonString) as ExportData;
    
    // Validate structure
    if (!data.events || !Array.isArray(data.events)) {
      throw new Error("Invalid JSON format: missing events array");
    }
    
    // Convert date strings back to Date objects and generate new IDs
    const events = data.events.map(event => {
      const date = new Date(event.date);
      let endDate = event.endDate ? new Date(event.endDate) : undefined;
      const isAllDay = event.isAllDay ?? true;
      const time = event.time;
      const endTime = event.endTime;

      // Auto-fix overnight events: if endTime <= startTime and no endDate, set endDate to next day
      if (!isAllDay && time && endTime && endTime <= time && !endDate) {
        const nextDay = new Date(date);
        nextDay.setDate(nextDay.getDate() + 1);
        endDate = nextDay;
      }

      return {
        ...event,
        id: generateUUID(),
        date,
        endDate,
        assignedTo: event.assignedTo || [],
        recurrence: event.recurrence || "none",
        isAllDay,
      };
    });
    
    return { events: mergeSeriesEvents(events), members: data.members };
  } catch (error) {
    if (error instanceof Error) {
      throw new Error(`Failed to parse JSON: ${error.message}`);
    }
    throw new Error("Failed to parse JSON");
  }
}

// Format date for iCal (YYYYMMDD or YYYYMMDDTHHmmss)
function formatICalDate(date: Date, time?: string, isAllDay?: boolean): string {
  const d = new Date(date);
  const year = d.getFullYear();
  const month = (d.getMonth() + 1).toString().padStart(2, "0");
  const day = d.getDate().toString().padStart(2, "0");
  
  if (isAllDay || !time) {
    return `${year}${month}${day}`;
  }
  
  const [hours, minutes] = time.split(":").map(Number);
  return `${year}${month}${day}T${hours.toString().padStart(2, "0")}${minutes.toString().padStart(2, "0")}00`;
}

// Get iCal recurrence rule
function getRecurrenceRule(recurrence: CalendarEvent["recurrence"]): string | null {
  switch (recurrence) {
    case "daily":
      return "RRULE:FREQ=DAILY";
    case "weekly":
      return "RRULE:FREQ=WEEKLY";
    case "monthly":
      return "RRULE:FREQ=MONTHLY";
    case "yearly":
      return "RRULE:FREQ=YEARLY";
    default:
      return null;
  }
}

// Export calendar data as iCal
export function exportToICal(events: CalendarEvent[], calendarName = "Family Planner"): string {
  const lines: string[] = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Family Planner//EN",
    `X-WR-CALNAME:${calendarName}`,
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
  ];

  events.forEach((event) => {
    lines.push("BEGIN:VEVENT");
    lines.push(`UID:${event.id}@familyplanner`);
    lines.push(`DTSTAMP:${format(new Date(), "yyyyMMdd'T'HHmmss'Z'")}`);
    
    const eventDate = new Date(event.date);
    
    if (event.isAllDay) {
      lines.push(`DTSTART;VALUE=DATE:${formatICalDate(eventDate, undefined, true)}`);
      // All-day events end the next day in iCal
      const endDate = new Date(eventDate);
      endDate.setDate(endDate.getDate() + 1);
      lines.push(`DTEND;VALUE=DATE:${formatICalDate(endDate, undefined, true)}`);
    } else {
      lines.push(`DTSTART:${formatICalDate(eventDate, event.time)}`);
      const endDate = event.endDate ? new Date(event.endDate) : eventDate;
      const endTime = event.endTime || (event.time ? 
        `${(parseInt(event.time.split(":")[0]) + 1).toString().padStart(2, "0")}:${event.time.split(":")[1]}` : 
        undefined);
      lines.push(`DTEND:${formatICalDate(endDate, endTime)}`);
    }
    
    lines.push(`SUMMARY:${event.title.replace(/[,;]/g, "\\$&")}`);
    
    const rrule = getRecurrenceRule(event.recurrence);
    if (rrule) {
      lines.push(rrule);
    }
    
    lines.push("END:VEVENT");
  });

  lines.push("END:VCALENDAR");
  return lines.join("\r\n");
}

// Parse iCal format and extract events
export function importFromICal(icalString: string): CalendarEvent[] {
  const events: CalendarEvent[] = [];

  // Unfold iCal line continuations (CRLF/LF + whitespace = continuation)
  const unfolded = icalString
    .replace(/\r\n[ \t]/g, "")
    .replace(/\n[ \t]/g, "");
  const lines = unfolded.split(/\r?\n/);

  let currentEvent: (Partial<CalendarEvent> & {
    _dtStartKey?: string; _dtStartRaw?: string;
    _dtEndKey?: string;   _dtEndRaw?: string;
  }) | null = null;

  for (const line of lines) {
    if (line === "BEGIN:VEVENT") {
      currentEvent = { id: generateUUID(), assignedTo: [], recurrence: "none", isAllDay: false };
    } else if (line === "END:VEVENT" && currentEvent) {

      // ── Parse DTSTART ────────────────────────────────────────────────────
      if (currentEvent._dtStartKey && currentEvent._dtStartRaw) {
        const { date, time, isAllDay } = parseICalDateTime(currentEvent._dtStartKey, currentEvent._dtStartRaw);
        currentEvent.date     = date;
        currentEvent.time     = time;
        currentEvent.isAllDay = isAllDay;
      }

      // ── Parse DTEND ──────────────────────────────────────────────────────
      if (currentEvent._dtEndKey && currentEvent._dtEndRaw && currentEvent.date) {
        const { date: endDate, time: endTime, isAllDay: endAllDay } =
          parseICalDateTime(currentEvent._dtEndKey, currentEvent._dtEndRaw);

        if (endAllDay || currentEvent.isAllDay) {
          // All-day: DTEND is exclusive → subtract one day
          const excl = new Date(endDate);
          excl.setDate(excl.getDate() - 1);
          if (excl.toDateString() !== currentEvent.date.toDateString()) {
            currentEvent.endDate = excl;
          }
        } else {
          currentEvent.endTime = endTime;
          if (endDate.toDateString() !== currentEvent.date.toDateString()) {
            currentEvent.endDate = endDate;
          }
        }
      }

      // ── Auto-fix overnight timed events ──────────────────────────────────
      if (
        !currentEvent.isAllDay &&
        currentEvent.time && currentEvent.endTime &&
        currentEvent.endTime <= currentEvent.time &&
        !currentEvent.endDate
      ) {
        const next = new Date(currentEvent.date!);
        next.setDate(next.getDate() + 1);
        currentEvent.endDate = next;
      }

      // Clean temp fields
      delete currentEvent._dtStartKey; delete currentEvent._dtStartRaw;
      delete currentEvent._dtEndKey;   delete currentEvent._dtEndRaw;

      if (currentEvent.title && currentEvent.date) {
        events.push(currentEvent as CalendarEvent);
      }
      currentEvent = null;

    } else if (currentEvent) {
      const colonIdx = line.indexOf(":");
      if (colonIdx === -1) continue;
      const key   = line.slice(0, colonIdx);
      const value = line.slice(colonIdx + 1);

      if (key === "SUMMARY") {
        currentEvent.title = value.replace(/\\n/g, " ").replace(/\\([,;:\\])/g, "$1").trim();
      } else if (key.startsWith("DTSTART")) {
        currentEvent._dtStartKey = key;
        currentEvent._dtStartRaw = value;
      } else if (key.startsWith("DTEND")) {
        currentEvent._dtEndKey = key;
        currentEvent._dtEndRaw = value;
      } else if (key === "RRULE") {
        if (value.includes("FREQ=DAILY"))        currentEvent.recurrence = "daily";
        else if (value.includes("FREQ=WEEKLY"))  currentEvent.recurrence = "weekly";
        else if (value.includes("FREQ=MONTHLY")) currentEvent.recurrence = "monthly";
        else if (value.includes("FREQ=YEARLY"))  currentEvent.recurrence = "yearly";
      } else if (key === "DESCRIPTION") {
        currentEvent.notes = value.replace(/\\n/g, "\n").replace(/\\([,;:\\])/g, "$1").trim() || undefined;
      }
    }
  }

  return mergeSeriesEvents(events);
}

/**
 * Parse an iCal DTSTART/DTEND key+value into a local Date + time string.
 *
 * Handles all four iCal datetime formats:
 *   DATE-only    DTSTART;VALUE=DATE:20260529       → allDay, no time
 *   UTC          DTSTART:20260529T160000Z           → convert UTC→local
 *   TZID         DTSTART;TZID=Europe/Berlin:20260529T180000 → treat as local
 *   Floating     DTSTART:20260529T180000            → treat as local
 */
function parseICalDateTime(
  key: string,
  value: string,
): { date: Date; time?: string; isAllDay: boolean } {
  const isDateOnly = key.includes("VALUE=DATE") || /^\d{8}$/.test(value.trim());
  const isUTC      = value.endsWith("Z");
  const clean      = value.replace(/Z$/, "");

  if (isDateOnly || clean.length === 8) {
    const y = parseInt(clean.slice(0, 4));
    const m = parseInt(clean.slice(4, 6)) - 1;
    const d = parseInt(clean.slice(6, 8));
    return { date: new Date(y, m, d), isAllDay: true };
  }

  if (clean.length >= 15) {
    const y  = parseInt(clean.slice(0, 4));
    const mo = parseInt(clean.slice(4, 6)) - 1;
    const d  = parseInt(clean.slice(6, 8));
    const h  = parseInt(clean.slice(9, 11));
    const mi = parseInt(clean.slice(11, 13));

    // Parse as UTC or local
    const dt = isUTC
      ? new Date(Date.UTC(y, mo, d, h, mi))
      : new Date(y, mo, d, h, mi);

    // Extract local date and time from the parsed timestamp
    const localDate = new Date(dt.getFullYear(), dt.getMonth(), dt.getDate());
    const localTime = `${dt.getHours().toString().padStart(2, "0")}:${dt.getMinutes().toString().padStart(2, "0")}`;

    return { date: localDate, time: localTime, isAllDay: false };
  }

  // Fallback
  const dt = new Date(value);
  return { date: new Date(dt.getFullYear(), dt.getMonth(), dt.getDate()), isAllDay: false };
}



// Download helper
export function downloadFile(content: string, filename: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

// Sync assignedTo across all events with the same title
export function syncAssigneesByTitle(events: CalendarEvent[], updatedEvent: CalendarEvent): CalendarEvent[] {
  const titleKey = updatedEvent.title.trim().toLowerCase();
  return events.map(e => {
    if (e.title.trim().toLowerCase() === titleKey && e.id !== updatedEvent.id) {
      return { ...e, assignedTo: [...updatedEvent.assignedTo] };
    }
    if (e.id === updatedEvent.id) {
      return updatedEvent;
    }
    return e;
  });
}
