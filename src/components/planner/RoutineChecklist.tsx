import { Pencil } from "lucide-react";
import type { Routine } from "@/types/planner";
import { cn } from "@/lib/utils";
import { StarSticker } from "./StarSticker";

export function RoutineChecklist({ routines, onToggle, onEdit }: {
  routines: Routine[]; onToggle: (id: string) => void; onEdit?: (routine: Routine) => void;
}) {
  return (
    <ul>
      {routines.map((r, i) => (
        <li key={r.id} className="flex items-center">
          <button
            type="button" role="checkbox" aria-checked={r.completed} onClick={() => onToggle(r.id)}
            className="flex min-h-11 min-w-0 flex-1 items-center gap-2.5 rounded-lg py-1 text-left"
          >
            <StarSticker earned={r.completed} tilt={((i * 23) % 15) - 7} className="size-7" />
            <span className={cn("min-w-0 leading-tight transition-colors", r.completed && "text-muted-foreground")}>{r.title}</span>
          </button>
          {onEdit && (
            <button
              type="button" aria-label={`${r.title} bearbeiten`} onClick={() => onEdit(r)}
              className="-mr-2 flex size-10 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-line/5 hover:text-foreground"
            >
              <Pencil className="!size-4" />
            </button>
          )}
        </li>
      ))}
    </ul>
  );
}
