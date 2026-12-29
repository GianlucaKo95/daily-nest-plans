import { Check } from "lucide-react";
import type { FamilyMember } from "@/types/planner";
import { toast } from "@/hooks/use-toast";
import { Section } from "./parts";
import { Avatar } from "./people";

/** Links the signed-in account to a family member. */
export function IdentityCard({ members, myMemberId, claimedMemberIds, userId, onSetIdentity, loading }: {
  members: FamilyMember[]; myMemberId: string | null; claimedMemberIds: Record<string, string>; // memberId → userId
  userId: string | null; onSetIdentity: (memberId: string) => Promise<boolean>; loading: boolean;
}) {
  const select = async (member: FamilyMember) => {
    if (member.id === myMemberId) return;
    if (!(await onSetIdentity(member.id))) toast({ title: "Das konnte nicht gespeichert werden", variant: "destructive" });
  };
  return (
    <Section title="Wer bist du?" flush>
      <p className="px-4 pb-2 text-soft">Damit private Termine, dein Standort und deine Änderungen dir zugeordnet sind.</p>
      <ul className="pb-2" role="radiogroup" aria-label="Wer bist du?">
        {members.map((m) => {
          const owner = claimedMemberIds[m.id];
          const taken = !!owner && owner !== userId;
          const mine = m.id === myMemberId;
          return (
            <li key={m.id}>
              <button
                type="button" role="radio" aria-checked={mine} disabled={taken || loading} onClick={() => select(m)}
                className="flex min-h-12 w-full items-center gap-3 px-4 text-left transition-colors hover:bg-line/[0.03] disabled:pointer-events-none"
              >
                <Avatar member={m} className={taken ? "opacity-50" : undefined} />
                <span className={taken ? "flex-1 text-muted-foreground" : "flex-1"}>{m.name}</span>
                {taken && <span className="text-sm text-muted-foreground">Schon vergeben</span>}
                {mine && <Check className="text-primary" />}
              </button>
            </li>
          );
        })}
      </ul>
    </Section>
  );
}
