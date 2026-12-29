import { Check } from "lucide-react";
import type { FamilyMember } from "@/types/planner";
import { cn } from "@/lib/utils";
import { Select } from "@/components/ui/select";

/** Pen colours to choose from. Families that picked another colour keep it. */
export const PEN_COLORS = [
  "#2B63C6", "#C4453C", "#2F8351", "#C98613", "#7B52A8", "#1C8589", "#C75A8B", "#7A5C46",
];

export const nextPenColor = (members: FamilyMember[]) =>
  PEN_COLORS.find((c) => !members.some((m) => m.color === c)) ?? PEN_COLORS[members.length % PEN_COLORS.length];

export const ageOf = (member: FamilyMember) =>
  member.birthYear ? new Date().getFullYear() - member.birthYear : null;

/** A light wash of a pen colour that works on both themes. */
export const wash = (color: string | undefined, strength = 14) =>
  `color-mix(in srgb, ${color ?? "rgb(var(--muted-foreground))"} ${strength}%, rgb(var(--card)))`;

const initials = (name: string) =>
  name.trim().split(/\s+/).map((n) => n[0]).join("").toUpperCase().slice(0, 2);

const AVATAR_SIZE = {
  sm: "size-6 text-[0.6875rem]",
  md: "size-8 text-[0.8125rem]",
  lg: "size-10 text-sm",
  xl: "size-20 text-2xl",
};

export function Avatar({ member, size = "md", className }: {
  member: FamilyMember; size?: keyof typeof AVATAR_SIZE; className?: string;
}) {
  const shape = cn("shrink-0 rounded-full", AVATAR_SIZE[size], className);
  if (member.avatar) return <img src={member.avatar} alt={member.name} className={cn(shape, "object-cover")} />;
  return (
    <span
      role="img"
      aria-label={member.name}
      className={cn(shape, "flex items-center justify-center font-medium")}
      style={{ backgroundColor: wash(member.color, 24), boxShadow: `inset 0 0 0 1.5px ${member.color}` }}
    >
      {initials(member.name)}
    </span>
  );
}

const colorsOf = (ids: string[], members: FamilyMember[]) =>
  ids.map((id) => members.find((m) => m.id === id)?.color).filter((c): c is string => !!c);

/** The stroke beside an entry: one segment in the pen colour of each person. */
export function PenStroke({ ids, members, className }: { ids: string[]; members: FamilyMember[]; className?: string }) {
  const colors = colorsOf(ids, members);
  return (
    <span aria-hidden className={cn("flex w-[3px] shrink-0 flex-col gap-px self-stretch overflow-hidden rounded-full", className)}>
      {(colors.length ? colors : ["rgb(var(--line) / 0.25)"]).map((c, i) => (
        <span key={i} className="flex-1" style={{ backgroundColor: c }} />
      ))}
    </span>
  );
}

/** Hand-drawn underline in somebody's pen colour. */
export function PenUnderline({ color, className }: { color: string; className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 64 6" preserveAspectRatio="none" className={cn("h-1.5 w-full", className)}>
      <path
        d="M1.5 3.6C10 2.2 19 1.9 28 2.4s19 1.5 34.5.4"
        fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

export const namesOf = (ids: string[], members: FamilyMember[]) =>
  ids.map((id) => members.find((m) => m.id === id)?.name).filter(Boolean).join(", ");

/** Toggle buttons for several people. */
export function PeoplePicker({ members, value, onChange }: {
  members: FamilyMember[]; value: string[]; onChange: (ids: string[]) => void;
}) {
  if (members.length === 0) return <p className="text-sm text-muted-foreground">Noch keine Familienmitglieder</p>;
  return (
    <div className="flex flex-wrap gap-2">
      {members.map((m) => {
        const active = value.includes(m.id);
        return (
          <button
            key={m.id}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(active ? value.filter((id) => id !== m.id) : [...value, m.id])}
            className={cn(
              "flex h-10 items-center gap-2 rounded-lg border pl-2 pr-3 text-sm transition-colors",
              active ? "border-transparent font-medium" : "border-line/15 text-soft hover:bg-muted"
            )}
            style={active ? { backgroundColor: wash(m.color, 20), boxShadow: `inset 0 0 0 1.5px ${m.color}` } : undefined}
          >
            <Avatar member={m} size="sm" />
            {m.name}
            {active && <Check className="!size-4" />}
          </button>
        );
      })}
    </div>
  );
}

export function PersonSelect({ members, value, onChange, placeholder = "Niemand", className, id }: {
  members: FamilyMember[]; value?: string; onChange: (id: string | undefined) => void;
  placeholder?: string; className?: string; id?: string;
}) {
  return (
    <Select
      id={id}
      aria-label={id ? undefined : "Person"}
      className={className}
      value={members.some((m) => m.id === value) ? value! : "none"}
      onValueChange={(v) => onChange(v === "none" ? undefined : v)}
      options={[
        { value: "none", label: placeholder },
        ...members.map((m) => ({
          value: m.id,
          label: (
            <span className="flex items-center gap-2">
              <Avatar member={m} size="sm" />
              {m.name}
            </span>
          ),
        })),
      ]}
    />
  );
}
