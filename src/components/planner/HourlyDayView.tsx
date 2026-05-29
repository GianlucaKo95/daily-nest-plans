import { useState, useEffect, useRef, useCallback } from "react";
import { CalendarEvent, FamilyMember } from "@/types/planner";
import { MemberAvatar } from "./MemberSelect";
import { cn } from "@/lib/utils";
import { Clock, Pencil, X, GripVertical, MapPin } from "lucide-react";
import { getEventDisplayTitle } from "@/lib/eventUtils";
import { getMapsUrl } from "@/lib/getMapsUrl";
import { Button } from "@/components/ui/button";
import { isHolidayEvent } from "@/lib/eventColors";

// ── Responsive avatar size based on screen width ─────────────────────────────
function useAvatarSize(): "sm" | "md" | "lg" | "xl" | "xxl" {
  const [width, setWidth] = useState(window.innerWidth);

  useEffect(() => {
    const handler = () => setWidth(window.innerWidth);
    window.addEventListener("resize", handler);
    return () => window.removeEventListener("resize", handler);
  }, []);

  if (width >= 1920) return "xxl";  // 24" Touchscreen / large desktop
  if (width >= 1280) return "xl";   // Desktop / large laptop
  if (width >= 1024) return "lg";   // iPad landscape / small desktop
  if (width >= 768)  return "lg";   // iPad portrait
  return "md";                       // iPhone / small mobile
}

// ── Collision detection ───────────────────────────────────────────────────────
// Groups overlapping events and assigns column positions so they render
// side-by-side instead of on top of each other.
interface EventLayout {
  event: ReturnType<typeof getEventPosition> extends null ? never : object;
  top: number;
  height: number;
  colIndex: number;
  colCount: number;
}

function computeEventLayouts(
  events: CalendarEvent[],
  selectedDate: Date
): Map<string, { top: number; height: number; colIndex: number; colCount: number }> {
  const result = new Map<string, { top: number; height: number; colIndex: number; colCount: number }>();

  const positioned = events
    .map((e) => ({ event: e, pos: getEventPosition(e, selectedDate) }))
    .filter((x): x is { event: CalendarEvent; pos: { top: number; height: number } } => x.pos !== null);

  if (positioned.length === 0) return result;

  const n = positioned.length;
  const cols      = new Array<number>(n).fill(0);
  const colCounts = new Array<number>(n).fill(1);

  // Build full overlap graph
  const overlaps = (i: number, j: number) => {
    const aTop = positioned[i].pos.top, aBot = aTop + positioned[i].pos.height;
    const bTop = positioned[j].pos.top, bBot = bTop + positioned[j].pos.height;
    return aTop < bBot && aBot > bTop;
  };

  // Find connected components (cliques of overlapping events)
  const visited = new Array<boolean>(n).fill(false);

  for (let start = 0; start < n; start++) {
    if (visited[start]) continue;

    // BFS to find all events in this overlap cluster
    const cluster: number[] = [];
    const queue = [start];
    while (queue.length) {
      const i = queue.shift()!;
      if (visited[i]) continue;
      visited[i] = true;
      cluster.push(i);
      for (let j = 0; j < n; j++) {
        if (!visited[j] && overlaps(i, j)) queue.push(j);
      }
    }

    if (cluster.length === 1) continue; // no overlap, default col=0 count=1

    // Assign columns within cluster greedily (sorted by start time)
    const sortedCluster = [...cluster].sort(
      (a, b) => positioned[a].pos.top - positioned[b].pos.top
    );

    // For each event, find lowest column not occupied by any overlapping event
    const assignedCols = new Map<number, number>();
    for (const idx of sortedCluster) {
      const usedByNeighbors = new Set<number>();
      for (const other of sortedCluster) {
        if (other !== idx && overlaps(idx, other) && assignedCols.has(other)) {
          usedByNeighbors.add(assignedCols.get(other)!);
        }
      }
      let col = 0;
      while (usedByNeighbors.has(col)) col++;
      assignedCols.set(idx, col);
      cols[idx] = col;
    }

    // colCount = max column used in this cluster + 1
    const maxCol = Math.max(...[...assignedCols.values()]);
    const colCount = maxCol + 1;
    for (const idx of cluster) {
      colCounts[idx] = colCount;
    }
  }

  for (let i = 0; i < n; i++) {
    result.set(positioned[i].event.id, {
      top:      positioned[i].pos.top,
      height:   positioned[i].pos.height,
      colIndex: cols[i],
      colCount: colCounts[i],
    });
  }

  return result;
}

// Parse a date string safely in local timezone (avoids UTC midnight → previous day bug)
function parseLocalDate(dateInput: string | Date): Date {
  if (dateInput instanceof Date) return dateInput;
  // Date-only strings (YYYY-MM-DD) are treated as UTC by JS — force local interpretation
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateInput)) {
    const [y, m, d] = dateInput.split("-").map(Number);
    return new Date(y, m - 1, d);
  }
  return new Date(dateInput);
}


interface HourlyDayViewProps {
  members: FamilyMember[];
  events: CalendarEvent[];
  selectedDate: Date;
  onEditEvent: (event: CalendarEvent) => void;
  onDeleteEvent: (id: string) => void;
  onUpdateEvent: (event: CalendarEvent) => void;
  onCreateEvent: (memberId: string, time: string) => void;
}

const HOURS = Array.from({ length: 24 }, (_, i) => i);
const HOUR_HEIGHT = 48;

function formatHour(hour: number): string {
  return `${hour.toString().padStart(2, "0")}:00`;
}

function parseTime(time: string): number {
  if (!time) return 0;
  const parts = time.split(":").map(Number);
  const hours   = parts[0] ?? 0;
  const minutes = parts[1] ?? 0;
  if (isNaN(hours) || isNaN(minutes)) return 0;
  return hours + minutes / 60;
}

function formatTimeFromHour(hour: number): string {
  const h = Math.floor(hour);
  const m = Math.round((hour - h) * 60);
  return `${h.toString().padStart(2, "0")}:${m.toString().padStart(2, "0")}`;
}

function getEventPosition(event: CalendarEvent, selectedDate: Date): { top: number; height: number } | null {
  if (event.isAllDay || !event.time) return null;

  const toLocalDateStr = (d: string | Date): string => {
    if (d instanceof Date) {
      return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
    }
    // Already YYYY-MM-DD?
    if (/^\d{4}-\d{2}-\d{2}$/.test(d)) return d;
    // ISO string — extract local date
    const dt = new Date(d);
    return `${dt.getFullYear()}-${String(dt.getMonth()+1).padStart(2,"0")}-${String(dt.getDate()).padStart(2,"0")}`;
  };

  const originalStartDay = toLocalDateStr(event.date);
  const currentDay       = toLocalDateStr(selectedDate);
  const isRecurring      = event.recurrence && event.recurrence !== "none";
  const isRecurrenceOccurrence = isRecurring && originalStartDay !== currentDay;

  // endDate: only treat as multi-day if it's genuinely a different day
  const eventEndDay = event.endDate
    ? toLocalDateStr(event.endDate)
    : originalStartDay;

  let startHour: number;
  let endHour: number;

  if (isRecurrenceOccurrence) {
    startHour = parseTime(event.time);
    endHour   = event.endTime ? parseTime(event.endTime) : startHour + 1;
    if (endHour <= startHour) endHour = startHour + 1;
  } else if (originalStartDay === currentDay && eventEndDay === currentDay) {
    // Normal single-day event
    startHour = parseTime(event.time);
    endHour   = event.endTime && event.endTime.trim()
      ? parseTime(event.endTime)
      : startHour + 1;
    if (endHour <= startHour) endHour = 24; // overnight
  } else if (originalStartDay === currentDay) {
    // First day of multi-day — runs to midnight
    startHour = parseTime(event.time);
    endHour   = 24;
  } else if (eventEndDay === currentDay) {
    // Last day of multi-day — starts at midnight
    startHour = 0;
    endHour   = event.endTime ? parseTime(event.endTime) : 24;
  } else {
    // Middle day — full day
    startHour = 0;
    endHour   = 24;
  }

  const duration = Math.max(endHour - startHour, 0.25); // min 15min

  return {
    top:    startHour * HOUR_HEIGHT,
    height: duration * HOUR_HEIGHT,
  };
}

function CurrentTimeIndicator() {
  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentTime(new Date());
    }, 60000); // Update every minute

    return () => clearInterval(interval);
  }, []);

  const hours = currentTime.getHours();
  const minutes = currentTime.getMinutes();
  const position = (hours + minutes / 60) * HOUR_HEIGHT;

  return (
    <div
      className="absolute left-0 right-0 z-10 pointer-events-none"
      style={{ top: position }}
    >
      <div className="flex items-center">
        <div className="w-3 h-3 rounded-full bg-red-500 -ml-1.5" />
        <div className="flex-1 h-0.5 bg-red-500" />
      </div>
    </div>
  );
}

export function HourlyDayView({
  members,
  events,
  selectedDate,
  onEditEvent,
  onDeleteEvent,
  onUpdateEvent,
  onCreateEvent,
}: HourlyDayViewProps) {
  const avatarSize = useAvatarSize();
  const [draggedEvent, setDraggedEvent] = useState<CalendarEvent | null>(null);
  const [dragOverMember, setDragOverMember] = useState<string | null>(null);
  const [dragOverHour, setDragOverHour] = useState<number | null>(null);
  const [resizingEvent, setResizingEvent] = useState<CalendarEvent | null>(null);
  const [resizeStartY, setResizeStartY] = useState<number>(0);
  const [resizeStartHeight, setResizeStartHeight] = useState<number>(0);
  const gridRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to current time minus 2 hours on mount
  useEffect(() => {
    if (gridRef.current) {
      const now = new Date();
      const scrollHour = Math.max(0, Math.floor(now.getHours()) - 2);
      gridRef.current.scrollTop = scrollHour * HOUR_HEIGHT;
    }
  }, [selectedDate]);

  const isToday = () => {
    const today = new Date();
    return (
      selectedDate.getDate() === today.getDate() &&
      selectedDate.getMonth() === today.getMonth() &&
      selectedDate.getFullYear() === today.getFullYear()
    );
  };

  // Separate all-day events from timed events
  const allDayEvents = events.filter((e) => e.isAllDay);
  const timedEvents = events.filter((e) => !e.isAllDay && e.time);

  // Get events for a specific member
  const getEventsForMember = (memberId: string, eventsList: CalendarEvent[]) => {
    return eventsList.filter((e) => e.assignedTo.includes(memberId));
  };

  // Get birthday events
  const getBirthdayEvents = (eventsList: CalendarEvent[]) => {
    return eventsList.filter((e) => e.eventType === "birthday");
  };

  // Get unassigned events (excluding birthdays and holidays)
  const getUnassignedEvents = (eventsList: CalendarEvent[]) => {
    return eventsList.filter((e) =>
      e.assignedTo.length === 0 &&
      e.eventType !== "birthday" &&
      !isHolidayEvent(e)
    );
  };

  // Get holiday events — split into public holidays and school holidays
  const getHolidayEvents = (eventsList: CalendarEvent[]) =>
    eventsList.filter((e) => isHolidayEvent(e) && (e as { category?: string }).category !== "Schulferien");

  const getSchoolHolidayEvents = (eventsList: CalendarEvent[]) =>
    eventsList.filter((e) => isHolidayEvent(e) && (e as { category?: string }).category === "Schulferien");

  const birthdayAllDay    = getBirthdayEvents(allDayEvents);
  const holidayAllDay     = getHolidayEvents(allDayEvents);
  const schoolHolidayAllDay = getSchoolHolidayEvents(allDayEvents);
  const unassignedAllDay  = getUnassignedEvents(allDayEvents);
  const birthdayTimed     = getBirthdayEvents(timedEvents);
  const unassignedTimed   = getUnassignedEvents(timedEvents);

  const handleDragStart = (e: React.DragEvent, event: CalendarEvent) => {
    if (isHolidayEvent(event)) { e.preventDefault(); return; }
    setDraggedEvent(event);
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", event.id);
  };

  const handleDragEnd = () => {
    setDraggedEvent(null);
    setDragOverMember(null);
    setDragOverHour(null);
  };

  const handleDragOver = (e: React.DragEvent, memberId: string) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    setDragOverMember(memberId);

    // Calculate the hour based on mouse position
    const rect = e.currentTarget.getBoundingClientRect();
    const y = e.clientY - rect.top;
    const hour = Math.floor(y / HOUR_HEIGHT);
    setDragOverHour(Math.max(0, Math.min(23, hour)));
  };

  const handleDrop = (e: React.DragEvent, memberId: string) => {
    e.preventDefault();
    if (!draggedEvent) return;
    if (isHolidayEvent(draggedEvent)) { handleDragEnd(); return; }

    // Calculate new time based on drop position
    const rect = e.currentTarget.getBoundingClientRect();
    const y = e.clientY - rect.top;
    const hour = Math.max(0, Math.min(23, Math.floor(y / HOUR_HEIGHT)));
    const minutes = Math.round(((y % HOUR_HEIGHT) / HOUR_HEIGHT) * 60 / 15) * 15;
    const newTime = formatTimeFromHour(hour + minutes / 60);

    // Calculate duration to preserve it
    let duration = 1;
    if (draggedEvent.time && draggedEvent.endTime) {
      duration = parseTime(draggedEvent.endTime) - parseTime(draggedEvent.time);
    }
    const newEndHour = hour + minutes / 60 + duration;
    const newEndTime = formatTimeFromHour(Math.min(24, newEndHour));

    // Update event with new member and time
    const updatedEvent: CalendarEvent = {
      ...draggedEvent,
      assignedTo: [memberId],
      time: newTime,
      endTime: newEndTime,
    };
    onUpdateEvent(updatedEvent);

    handleDragEnd();
  };

  const handleSlotClick = (memberId: string, hour: number) => {
    const time = formatTimeFromHour(hour);
    onCreateEvent(memberId, time);
  };

  // Resize handlers
  const handleResizeStart = useCallback((e: React.MouseEvent, event: CalendarEvent) => {
    if (isHolidayEvent(event)) return; // Feiertage können nicht skaliert werden
    e.preventDefault();
    e.stopPropagation();
    const position = getEventPosition(event, selectedDate);
    if (!position) return;
    
    setResizingEvent(event);
    setResizeStartY(e.clientY);
    setResizeStartHeight(position.height);
  }, []);

  const handleResizeMove = useCallback((e: MouseEvent) => {
    if (!resizingEvent) return;
    
    const deltaY = e.clientY - resizeStartY;
    const newHeight = Math.max(HOUR_HEIGHT / 2, resizeStartHeight + deltaY);
    const duration = newHeight / HOUR_HEIGHT;
    
    // Snap to 15-minute increments
    const snappedDuration = Math.round(duration * 4) / 4;
    const startHour = parseTime(resizingEvent.time!);
    const newEndHour = Math.min(24, startHour + snappedDuration);
    const newEndTime = formatTimeFromHour(newEndHour);
    
    // Update event in real-time
    const updatedEvent: CalendarEvent = {
      ...resizingEvent,
      endTime: newEndTime,
    };
    onUpdateEvent(updatedEvent);
    setResizingEvent(updatedEvent);
  }, [resizingEvent, resizeStartY, resizeStartHeight, onUpdateEvent]);

  const handleResizeEnd = useCallback(() => {
    setResizingEvent(null);
  }, []);

  useEffect(() => {
    if (resizingEvent) {
      document.addEventListener('mousemove', handleResizeMove);
      document.addEventListener('mouseup', handleResizeEnd);
      return () => {
        document.removeEventListener('mousemove', handleResizeMove);
        document.removeEventListener('mouseup', handleResizeEnd);
      };
    }
  }, [resizingEvent, handleResizeMove, handleResizeEnd]);

  // If no members, show a simple list view
  if (members.length === 0) {
    return (
      <div className="text-center text-muted-foreground py-8">
        <p>Füge Familienmitglieder hinzu, um deren Tagesplan zu sehen</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Birthday events section */}
      {birthdayAllDay.length > 0 && (
        <div className="border-b pb-3">
          <div className="text-sm font-medium text-muted-foreground mb-2 flex items-center gap-2">
            <span className="text-lg">🎂</span>
            Geburtstage
          </div>
          <div className="flex flex-wrap gap-2">
            {birthdayAllDay.map((event) => (
              <EventCard
                key={event.id}
                event={event}
                onEdit={() => onEditEvent(event)}
                onDelete={() => onDeleteEvent(event.id)}
                onDragStart={(e) => handleDragStart(e, event)}
                onDragEnd={handleDragEnd}
                compact
              />
            ))}
          </div>
        </div>
      )}

      {/* All-day events section */}
      {allDayEvents.length > 0 && (
        <div className="border-b pb-3">
          <div className="text-sm font-medium text-muted-foreground mb-2 flex items-center gap-2">
            <Clock className="h-4 w-4" />
            Ganztägig
          </div>

          {/* Mobile: stacked list with member color gradient */}
          {/* Desktop: column grid per member */}
          {window.innerWidth < 768 ? (
            <div className="space-y-1.5">
              {(() => {
                // Deduplicate: group events by id, collect all assigned members
                const seen = new Map<string, { event: CalendarEvent; memberColors: string[]; memberNames: string[] }>();
                members.forEach((member) => {
                  getEventsForMember(member.id, allDayEvents).forEach((event) => {
                    if (!seen.has(event.id)) {
                      seen.set(event.id, { event, memberColors: [], memberNames: [] });
                    }
                    seen.get(event.id)!.memberColors.push(member.color);
                    seen.get(event.id)!.memberNames.push(member.name);
                  });
                });
                return Array.from(seen.values()).map(({ event, memberColors, memberNames }) => {
                  const gradient = memberColors.length === 1
                    ? memberColors[0]
                    : `linear-gradient(135deg, ${memberColors.join(", ")})`;
                  return (
                    <div
                      key={event.id}
                      className="flex items-center justify-between px-3 py-1.5 rounded-lg text-white text-sm font-medium cursor-pointer"
                      style={{ background: gradient }}
                      onClick={() => onEditEvent(event)}
                    >
                      <span className="truncate flex-1">{event.title}</span>
                      {memberColors.length > 1 && (
                        <span className="text-xs opacity-80 ml-2 shrink-0">
                          {memberNames.join(", ")}
                        </span>
                      )}
                    </div>
                  );
                });
              })()}
            </div>
          ) : (
            <div className="grid gap-2" style={{ gridTemplateColumns: `80px repeat(${members.length}, 1fr)` }}>
              <div /> {/* Empty cell for time column */}
              {members.map((member) => {
                const memberAllDay = getEventsForMember(member.id, allDayEvents);
                return (
                  <div key={member.id} className="space-y-1">
                    {memberAllDay.map((event) => (
                      <EventCard
                        key={event.id}
                        event={event}
                        member={member}
                        onEdit={() => onEditEvent(event)}
                        onDelete={() => onDeleteEvent(event.id)}
                        onDragStart={(e) => handleDragStart(e, event)}
                        onDragEnd={handleDragEnd}
                        compact
                      />
                    ))}
                  </div>
                );
              })}
            </div>
          )}
          {/* Schulferien */}
          {schoolHolidayAllDay.length > 0 && (
            <div className="mt-2 pl-[80px]">
              <div className="text-xs font-medium text-blue-700 dark:text-blue-400 mb-1 flex items-center gap-1">
                🏖️ Schulferien
              </div>
              <div className="flex flex-wrap gap-1">
                {schoolHolidayAllDay.map((event) => (
                  <EventCard
                    key={event.id}
                    event={event}
                    onEdit={() => {}}
                    onDelete={() => {}}
                    onDragStart={() => {}}
                    onDragEnd={() => {}}
                    compact
                  />
                ))}
              </div>
            </div>
          )}

          {/* Feiertage */}
          {holidayAllDay.length > 0 && (
            <div className="mt-2 pl-[80px]">
              <div className="text-xs font-medium text-amber-700 dark:text-amber-400 mb-1 flex items-center gap-1">
                🗓️ Feiertage
              </div>
              <div className="flex flex-wrap gap-1">
                {holidayAllDay.map((event) => (
                  <EventCard
                    key={event.id}
                    event={event}
                    onEdit={() => {}}
                    onDelete={() => {}}
                    onDragStart={() => {}}
                    onDragEnd={() => {}}
                    compact
                  />
                ))}
              </div>
            </div>
          )}

          {unassignedAllDay.length > 0 && (
            <div className="mt-2 pl-[80px]">
              <div className="text-xs text-muted-foreground mb-1">Nicht zugewiesen</div>
              <div className="flex flex-wrap gap-1">
                {unassignedAllDay.map((event) => (
                  <EventCard
                    key={event.id}
                    event={event}
                    onEdit={() => onEditEvent(event)}
                    onDelete={() => onDeleteEvent(event.id)}
                    onDragStart={(e) => handleDragStart(e, event)}
                    onDragEnd={handleDragEnd}
                    compact
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Hourly grid with sticky header */}
      <div className="relative border rounded-lg overflow-hidden">
        {/* Single scroll container — vertical only on mobile */}
        <div className="overflow-x-auto overflow-y-auto max-h-[800px]" ref={gridRef}>
          {/* One unified grid: header row + time rows share identical column widths */}
          <div
            className="grid"
            style={{ 
              gridTemplateColumns: `${["xxl","xl"].includes(avatarSize) ? "80px" : "56px"} repeat(${members.length}, minmax(0, 1fr))`,
              minWidth: members.length > 3 ? `${members.length * 80 + 56}px` : 'auto'
            }}
          >
            {/* ── Header row ── */}
            <div className="sticky top-0 z-20 bg-background border-b py-2 px-1 flex items-center justify-end">
              <span className="text-xs text-muted-foreground">Zeit</span>
            </div>
            {members.map((member) => (
              <div
                key={`header-${member.id}`}
                className="sticky top-0 z-30 bg-background border-b border-l py-2 flex flex-col items-center gap-1"
              >
                <MemberAvatar member={member} size={avatarSize} />
                <span className="text-[0.6rem] font-medium truncate max-w-full px-1 text-center leading-tight">
                  {member.name}
                </span>
              </div>
            ))}

            {/* ── Time labels column ── */}
            <div className="relative">
              {HOURS.map((hour) => (
                <div
                  key={hour}
                  className="h-12 border-b border-dashed border-muted text-[0.6rem] text-muted-foreground pr-1 text-right"
                  style={{ lineHeight: "12px" }}
                >
                  {formatHour(hour)}
                </div>
              ))}
              {isToday() && <CurrentTimeIndicator />}
            </div>

            {/* ── Member columns ── */}
            {members.map((member) => {
              const memberEvents = getEventsForMember(member.id, timedEvents);
              const isDragOver = dragOverMember === member.id;

              return (
                <div
                  key={member.id}
                  className={cn(
                    "relative border-l transition-colors",
                    isDragOver && "bg-primary/5"
                  )}
                  style={{ height: 24 * HOUR_HEIGHT }}
                  onDragOver={(e) => handleDragOver(e, member.id)}
                  onDragLeave={() => {
                    setDragOverMember(null);
                    setDragOverHour(null);
                  }}
                  onDrop={(e) => handleDrop(e, member.id)}
                >
                  {/* Hour grid lines - clickable for creating events */}
                  {HOURS.map((hour) => (
                    <div
                      key={hour}
                      className={cn(
                        "absolute w-full h-12 border-b border-dashed border-muted cursor-pointer hover:bg-primary/5 transition-colors",
                        isDragOver && dragOverHour === hour && "bg-primary/10"
                      )}
                      style={{ top: hour * HOUR_HEIGHT }}
                      onClick={() => handleSlotClick(member.id, hour)}
                    />
                  ))}

                  {/* Current time indicator for member columns */}
                  {isToday() && <CurrentTimeIndicator />}

                  {/* Events — collision-aware layout */}
                  {(() => {
                    const layouts = computeEventLayouts(memberEvents, selectedDate);
                    return memberEvents.map((event) => {
                      const layout = layouts.get(event.id);
                      if (!layout) return null;

                      const { top, height, colIndex, colCount } = layout;
                      const GAP_PX = 2;
                      const widthPct = 100 / colCount;
                      const leftPct  = colIndex * widthPct;

                      return (
                        <div
                          key={event.id}
                          className="absolute z-10"
                          style={{
                            top,
                            height: Math.max(height, 24),
                            left:   `calc(${leftPct}% + ${colIndex === 0 ? 4 : GAP_PX}px)`,
                            width:  `calc(${widthPct}% - ${colIndex === 0 ? 4 + GAP_PX : GAP_PX * 2}px)`,
                          }}
                        >
                          {/* DEBUG — REMOVE */}
                          <div style={{position:'absolute',top:0,right:0,fontSize:'8px',background:'red',color:'white',zIndex:999,padding:'1px',lineHeight:1}}>
                          h:{Math.round(height)} t:{Math.round(top)}
                        </div>

                          <EventCard
                            event={event}
                            member={member}
                            onEdit={() => onEditEvent(event)}
                            onDelete={() => onDeleteEvent(event.id)}
                            onDragStart={(e) => handleDragStart(e, event)}
                            onDragEnd={handleDragEnd}
                            onResizeStart={(e) => handleResizeStart(e, event)}
                            showTime
                            draggable
                            resizable
                            compact={members.length >= 3}
                          />
                        </div>
                      );
                    });
                  })()}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Unassigned birthday events */}
      {birthdayTimed.length > 0 && (
        <div className="mt-4 pt-3 border-t">
          <div className="text-sm font-medium text-muted-foreground mb-2">
            🎂 Geburtstage
          </div>
          <div className="flex flex-wrap gap-2">
            {birthdayTimed.map((event) => (
              <EventCard
                key={event.id}
                event={event}
                onEdit={() => onEditEvent(event)}
                onDelete={() => onDeleteEvent(event.id)}
                onDragStart={(e) => handleDragStart(e, event)}
                onDragEnd={handleDragEnd}
                showTime
                draggable
              />
            ))}
          </div>
        </div>
      )}

      {/* Unassigned timed events */}
      {unassignedTimed.length > 0 && (
        <div className="mt-4 pt-3 border-t">
          <div className="text-sm font-medium text-muted-foreground mb-2">
            Nicht zugewiesene Termine
          </div>
          <div className="flex flex-wrap gap-2">
            {unassignedTimed.map((event) => (
              <EventCard
                key={event.id}
                event={event}
                onEdit={() => onEditEvent(event)}
                onDelete={() => onDeleteEvent(event.id)}
                onDragStart={(e) => handleDragStart(e, event)}
                onDragEnd={handleDragEnd}
                showTime
                draggable
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

interface EventCardProps {
  event: CalendarEvent;
  member?: FamilyMember;
  onEdit: () => void;
  onDelete: () => void;
  onDragStart: (e: React.DragEvent) => void;
  onDragEnd: () => void;
  onResizeStart?: (e: React.MouseEvent) => void;
  compact?: boolean;
  showTime?: boolean;
  draggable?: boolean;
  resizable?: boolean;
}

function EventCard({
  event,
  member,
  onEdit,
  onDelete,
  onDragStart,
  onDragEnd,
  onResizeStart,
  compact,
  showTime,
  draggable,
  resizable,
}: EventCardProps) {
  const bgColor = member?.color || "hsl(var(--primary))";
  const isBirthday = event.eventType === "birthday";
  const isHoliday = isHolidayEvent(event);

  return (
    <div
      className={cn(
        "rounded-md overflow-hidden group relative",
        isHoliday
          ? "cursor-default"
          : "cursor-grab active:cursor-grabbing",
        isBirthday
          ? "bg-gradient-to-r from-pink-500 via-amber-400 to-yellow-300 text-white px-3 py-2 text-sm shadow-md ring-2 ring-yellow-300/40"
          : isHoliday
            ? cn("px-2 py-1 text-[0.65rem]", compact ? "py-0.5" : "h-full")
            : cn(
                "text-white",
                compact ? "px-1.5 py-0.5 text-[0.65rem] h-full" : "px-2 py-1 text-xs h-full"
              )
      )}
      style={
        isBirthday
          ? undefined
          : isHoliday
            ? { backgroundColor: "#fef3c7", borderLeft: "3px solid #d97706", color: "#92400e" }
            : { backgroundColor: bgColor }
      }
      draggable={isHoliday ? false : draggable}
      onDragStart={isHoliday ? undefined : onDragStart}
      onDragEnd={isHoliday ? undefined : onDragEnd}
      onDoubleClick={(e) => {
        e.stopPropagation();
        onEdit();
      }}
    >
      <div className="flex items-start justify-between gap-1">
        <div className="flex items-center gap-1 flex-1 min-w-0">
          {isHoliday && <span className="shrink-0 text-xs">🎌</span>}
          <div className="flex-1 min-w-0">
            <div className={cn(
              "font-semibold truncate leading-tight",
              isBirthday ? "text-base font-bold" : compact ? "text-[0.65rem]" : "text-xs"
            )}>
              {getEventDisplayTitle(event)}
            </div>
            {showTime && event.time && (
              <div className={cn("opacity-80 truncate", compact ? "text-[0.6rem]" : "text-[0.65rem]")}>
                {event.time}{event.endTime && `–${event.endTime}`}
              </div>
            )}
            {!compact && event.location && (
              <div className="text-[0.6rem] opacity-75 truncate flex items-center gap-0.5 mt-0.5">
                <MapPin className="h-2.5 w-2.5 shrink-0" />
                <a
                  href={getMapsUrl(event.location, event.locationLat, event.locationLng)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:underline truncate"
                  onClick={(e) => e.stopPropagation()}
                >
                  {event.location}
                </a>
              </div>
            )}
          </div>
        </div>
        {!isHoliday && !compact && (
          <div className="flex gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
            <Button
              variant="ghost"
              size="icon"
              className="h-5 w-5 text-white/80 hover:text-white hover:bg-white/20"
              onClick={(e) => {
                e.stopPropagation();
                onEdit();
              }}
            >
              <Pencil className="h-3 w-3" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="h-5 w-5 text-white/80 hover:text-white hover:bg-white/20"
              onClick={(e) => {
                e.stopPropagation();
                onDelete();
              }}
            >
              <X className="h-3 w-3" />
            </Button>
          </div>
        )}
      </div>
      
      {/* Resize handle — only for non-holiday, non-birthday timed events */}
      {!isHoliday && resizable && onResizeStart && (
        <div
          className="absolute bottom-0 left-0 right-0 h-2 cursor-ns-resize opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center"
          onMouseDown={onResizeStart}
        >
          <div className="w-8 h-1 bg-white/60 rounded-full" />
        </div>
      )}
    </div>
  );
}
