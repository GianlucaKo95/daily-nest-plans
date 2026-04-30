import { FamilyMember } from "@/types/planner";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { User } from "lucide-react";

interface MemberSelectProps {
  members: FamilyMember[];
  value?: string;
  onValueChange: (value: string | undefined) => void;
  placeholder?: string;
}

export function MemberSelect({
  members,
  value,
  onValueChange,
  placeholder = "Zuweisen an...",
}: MemberSelectProps) {
  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  if (members.length === 0) {
    return null;
  }

  return (
    <Select
      value={value || "unassigned"}
      onValueChange={(v) => onValueChange(v === "unassigned" ? undefined : v)}
    >
      <SelectTrigger className="w-[140px]">
        <SelectValue placeholder={placeholder}>
          {value ? (
            (() => {
              const member = members.find((m) => m.id === value);
              return (
                <div className="flex items-center gap-2">
                  {member?.avatar ? (
                    <img src={member.avatar} alt={member.name} className="h-5 w-5 rounded-full object-cover" />
                  ) : (
                    <div
                      className="h-5 w-5 rounded-full flex items-center justify-center text-[10px] font-bold text-white"
                      style={{ backgroundColor: member?.color }}
                    >
                      {getInitials(member?.name || "")}
                    </div>
                  )}
                  <span className="truncate text-sm">{member?.name}</span>
                </div>
              );
            })()
          ) : (
            <div className="flex items-center gap-2 text-muted-foreground">
              <User className="h-4 w-4" />
              <span className="text-sm">{placeholder}</span>
            </div>
          )}
        </SelectValue>
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="unassigned">
          <div className="flex items-center gap-2">
            <User className="h-4 w-4 text-muted-foreground" />
            <span>Nicht zugewiesen</span>
          </div>
        </SelectItem>
        {members.map((member) => (
          <SelectItem key={member.id} value={member.id}>
            <div className="flex items-center gap-2">
              {member.avatar ? (
                <img src={member.avatar} alt={member.name} className="h-5 w-5 rounded-full object-cover" />
              ) : (
                <div
                  className="h-5 w-5 rounded-full flex items-center justify-center text-[10px] font-bold text-white"
                  style={{ backgroundColor: member.color }}
                >
                  {getInitials(member.name)}
                </div>
              )}
              <span>{member.name}</span>
            </div>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

export function MemberAvatar({
  member,
  size = "md",
}: {
  member: FamilyMember;
  size?: "xs" | "sm" | "md" | "lg" | "xl" | "xxl";
}) {
  const sizeClasses = {
    xs: "h-4 w-4 text-[8px]",
    sm: "h-5 w-5 text-[10px]",
    md: "h-7 w-7 text-xs",
    lg: "h-10 w-10 text-sm",
    xl: "h-16 w-16 text-lg",
    xxl: "h-20 w-20 text-xl",
  };

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  if (member.avatar) {
    return (
      <img
        src={member.avatar}
        alt={member.name}
        title={member.name}
        className={`${sizeClasses[size]} rounded-full object-cover shrink-0`}
      />
    );
  }

  return (
    <div
      className={`${sizeClasses[size]} rounded-full flex items-center justify-center font-bold text-white shrink-0`}
      style={{ backgroundColor: member.color }}
      title={member.name}
    >
      {getInitials(member.name)}
    </div>
  );
}
