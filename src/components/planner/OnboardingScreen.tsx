import { useState } from "react";
import { X } from "lucide-react";
import type { FamilyMember } from "@/types/planner";
import { generateUUID } from "@/lib/uuid";
import { EntryScreen } from "@/components/auth/EntryScreen";
import { Button } from "@/components/ui/button";
import { AddRow, SwitchRow } from "./parts";
import { Avatar, nextPenColor } from "./people";

export function OnboardingScreen({ onComplete }: { onComplete: (members: FamilyMember[]) => void }) {
  const [members, setMembers] = useState<FamilyMember[]>([]);
  const [name, setName] = useState("");
  const [isChild, setIsChild] = useState(false);

  const withDraft = () => (name.trim()
    ? [...members, { id: generateUUID(), name: name.trim(), color: nextPenColor(members), isChild }]
    : members);
  const add = () => { setMembers(withDraft()); setName(""); setIsChild(false); };

  return (
    <EntryScreen title="Wer gehört zur Familie?" text="Jede Person bekommt eine eigene Stiftfarbe. Alles lässt sich später ändern.">
      <div className="space-y-4">
        {members.length > 0 && (
          <ul className="divide-y">
            {members.map((m) => (
              <li key={m.id} className="flex min-h-14 items-center gap-3">
                <Avatar member={m} />
                <span className="flex-1">{m.name}</span>
                {m.isChild && <span className="text-sm text-muted-foreground">Kind</span>}
                <Button variant="ghost" size="icon" className="-mr-2" aria-label={`${m.name} entfernen`} onClick={() => setMembers(members.filter((x) => x.id !== m.id))}><X /></Button>
              </li>
            ))}
          </ul>
        )}
        <AddRow placeholder="Name" value={name} onChange={setName} onAdd={add} />
        <SwitchRow label="Ist ein Kind" checked={isChild} onChange={setIsChild} />
        <Button className="w-full" disabled={withDraft().length === 0} onClick={() => onComplete(withDraft())}>Zum Familienplaner</Button>
      </div>
    </EntryScreen>
  );
}
