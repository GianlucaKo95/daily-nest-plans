import { FamilyMember } from "@/types/planner";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Checkbox } from "@/components/ui/checkbox";
import { Users } from "lucide-react";
import { MemberAvatar } from "./MemberSelect";

interface MultiMemberSelectProps {
  members: FamilyMember[];
  value: string[];
  onValueChange: (value: string[]) => void;
  placeholder?: string;
}

export function MultiMemberSelect({
  members,
  value,
  onValueChange,
  placeholder = "Mitglieder zuweisen...",
}: MultiMemberSelectProps) {
  if (members.length === 0) {
    return (
      <div className="text-sm text-muted-foreground px-3 py-2 border rounded-md bg-muted/50">
        Füge zuerst Familienmitglieder hinzu
      </div>
    );
  }

  const toggleMember = (memberId: string) => {
    if (value.includes(memberId)) {
      onValueChange(value.filter((id) => id !== memberId));
    } else {
      onValueChange([...value, memberId]);
    }
  };

  const selectedMembers = members.filter((m) => value.includes(m.id));

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="outline" className="w-auto min-w-[140px] justify-start gap-2">
          {selectedMembers.length > 0 ? (
            <div className="flex items-center gap-1">
              <div className="flex -space-x-1">
                {selectedMembers.slice(0, 3).map((member) => (
                  <MemberAvatar key={member.id} member={member} size="sm" />
                ))}
              </div>
              {selectedMembers.length > 3 && (
                <span className="text-xs text-muted-foreground ml-1">
                  +{selectedMembers.length - 3}
                </span>
              )}
              <span className="text-sm ml-1 truncate max-w-[80px]">
                {selectedMembers.length === 1
                  ? selectedMembers[0].name
                  : `${selectedMembers.length} Mitglieder`}
              </span>
            </div>
          ) : (
            <div className="flex items-center gap-2 text-muted-foreground">
              <Users className="h-4 w-4" />
              <span className="text-sm">{placeholder}</span>
            </div>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-56 p-2" align="start">
        <div className="space-y-1">
          {members.map((member) => (
            <label
              key={member.id}
              className="flex items-center gap-3 p-2 rounded-md hover:bg-muted cursor-pointer"
            >
              <Checkbox
                checked={value.includes(member.id)}
                onCheckedChange={() => toggleMember(member.id)}
              />
              <MemberAvatar member={member} size="sm" />
              <span className="text-sm font-medium">{member.name}</span>
            </label>
          ))}
        </div>
        {value.length > 0 && (
          <Button
            variant="ghost"
            size="sm"
            className="w-full mt-2 text-muted-foreground"
            onClick={() => onValueChange([])}
          >
            Alle löschen
          </Button>
        )}
      </PopoverContent>
    </Popover>
  );
}
