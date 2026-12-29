import { useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field, Segmented } from "@/components/planner/parts";
import { EntryScreen, TextButton } from "./EntryScreen";

export function FamilySetupScreen({ onCreateFamily, onJoinFamily, onSignOut }: {
  onCreateFamily: (name: string) => Promise<boolean>;
  onJoinFamily: (code: string) => Promise<string | null>;
  onSignOut: () => void;
}) {
  const [mode, setMode] = useState<"create" | "join">("create");
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setBusy(true);
    const error = mode === "create"
      ? (await onCreateFamily(name.trim())) ? null : "Die Familie konnte nicht angelegt werden"
      : await onJoinFamily(code);
    setBusy(false);
    if (error) toast({ title: error, variant: "destructive" });
  };
  const ready = mode === "create" ? !!name.trim() : code.length === 8;

  return (
    <EntryScreen
      title="Eure Familie" text="Lege sie neu an oder tritt mit einem Einladungscode bei."
      footer={<TextButton onClick={onSignOut}>Abmelden</TextButton>}
    >
      <form onSubmit={(e) => { e.preventDefault(); if (ready) submit(); }} className="space-y-4">
        <Segmented label="Was möchtest du tun?" value={mode} onChange={setMode} options={[{ value: "create", label: "Neu anlegen" }, { value: "join", label: "Beitreten" }]} />
        {mode === "create" ? (
          <Field label="Name der Familie">{(id) => <Input id={id} placeholder="Familie Sommer" maxLength={40} value={name} onChange={(e) => setName(e.target.value)} />}</Field>
        ) : (
          <Field label="Einladungscode" hint="8 Ziffern, zu finden unter Familie, Teilen">
            {(id) => (
              <Input id={id} inputMode="numeric" autoComplete="one-time-code" placeholder="12345678" className="h-12 !text-xl tabular-nums tracking-widest"
                value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 8))} />
            )}
          </Field>
        )}
        <Button type="submit" className="w-full" disabled={busy || !ready}>
          {busy && <Loader2 className="animate-spin" />}{mode === "create" ? "Familie anlegen" : "Beitreten"}
        </Button>
      </form>
    </EntryScreen>
  );
}
