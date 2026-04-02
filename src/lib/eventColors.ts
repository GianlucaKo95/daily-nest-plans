import { CalendarEvent, FamilyMember } from "@/types/planner";

/**
 * Returns a background style for an event based on assigned members' colors.
 * Single member: solid color. Multiple members: linear gradient.
 */
export function getEventColorStyle(
  event: CalendarEvent,
  members: FamilyMember[]
): React.CSSProperties {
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
