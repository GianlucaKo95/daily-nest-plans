import { CalendarEvent, FamilyMember } from "@/types/planner";

// ── Holiday category colours ──────────────────────────────────────────────────
// A warm amber/gold palette that clearly distinguishes "Feiertage" events
// without looking like a member colour or a generic primary accent.
const HOLIDAY_COLOR       = "#d97706"; // amber-600
const HOLIDAY_COLOR_LIGHT = "#fef3c7"; // amber-50
const HOLIDAY_COLOR_DARK  = "#92400e"; // amber-800

/**
 * Returns true when this event belongs to the locked "Feiertage" category.
 */
export function isHolidayEvent(event: CalendarEvent): boolean {
  return event.source === "holiday-sync" || event.category === "Feiertage";
}

/**
 * Returns a background style for an event based on assigned members' colours.
 * Holiday events always use the amber palette — member colours are ignored.
 * Single member: solid colour. Multiple members: linear gradient.
 */
export function getEventColorStyle(
  event: CalendarEvent,
  members: FamilyMember[]
): React.CSSProperties {
  if (isHolidayEvent(event)) {
    return { backgroundColor: HOLIDAY_COLOR };
  }

  const colors = event.assignedTo
    .map((id) => members.find((m) => m.id === id)?.color)
    .filter(Boolean) as string[];

  if (colors.length === 0) {
    return { backgroundColor: "hsl(var(--primary))" };
  }
  if (colors.length === 1) {
    return { backgroundColor: colors[0] };
  }
  return {
    background: `linear-gradient(135deg, ${colors.map((c, i) => `${c} ${(i / (colors.length - 1)) * 100}%`).join(", ")})`,
  };
}

/**
 * Returns a border/accent style for monthly view events.
 * Single member: solid border-left. Multiple: gradient border via background trick.
 */
export function getEventBorderColor(
  event: CalendarEvent,
  members: FamilyMember[]
): string {
  if (isHolidayEvent(event)) return HOLIDAY_COLOR;

  if (event.assignedTo.length > 0) {
    const member = members.find((m) => m.id === event.assignedTo[0]);
    return member?.color || "hsl(var(--primary))";
  }
  return "hsl(var(--primary))";
}

export function getEventBgStyle(
  event: CalendarEvent,
  members: FamilyMember[]
): React.CSSProperties {
  if (isHolidayEvent(event)) {
    return {
      backgroundColor: HOLIDAY_COLOR_LIGHT,
      borderLeft: `3px solid ${HOLIDAY_COLOR}`,
      color: HOLIDAY_COLOR_DARK,
    };
  }

  const colors = event.assignedTo
    .map((id) => members.find((m) => m.id === id)?.color)
    .filter(Boolean) as string[];

  if (colors.length <= 1) {
    const color = colors[0] || "hsl(var(--primary))";
    return {
      backgroundColor: color + "22",
      borderLeft: `3px solid ${color}`,
    };
  }

  // For multi-member: gradient background with gradient left border
  const gradientColors = colors.map((c, i) => `${c} ${(i / (colors.length - 1)) * 100}%`).join(", ");
  return {
    background: `linear-gradient(135deg, ${colors.map((c, i) => `${c}22 ${(i / (colors.length - 1)) * 100}%`).join(", ")})`,
    borderLeft: "3px solid transparent",
    borderImage: `linear-gradient(to bottom, ${gradientColors}) 1`,
  };
}
