import { useEffect, useState } from "react";
import type { BringStatus, ConnectionStatus } from "@/types/apple";
import type { ShoppingItem, Updater } from "@/types/planner";
import type { BringSync } from "@/hooks/useBringSync";
import { api, messageOf } from "@/lib/api";
import { nameKey, type BringItem } from "@/lib/bringMerge";
import { supabase } from "@/lib/supabase";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/alert-dialog";
import { Dialog, DialogBody, DialogContent, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Field, Section } from "./parts";

export function BringCard({ familyId, connection, bring, items, setItems, onChange }: {
  familyId: string; connection: ConnectionStatus["bring"] | null; bring: BringSync;
  items: ShoppingItem[]; setItems: Updater<ShoppingItem[]>; onChange: () => Promise<void>;
}) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lists, setLists] = useState<BringStatus["lists"]>([]);
  const [onlyHere, setOnlyHere] = useState<ShoppingItem[] | null>(null);
  const [leaving, setLeaving] = useState(false);

  const listUuid = connection?.listUuid;
  useEffect(() => {
    if (!listUuid) return;
    api<{ lists: BringStatus["lists"] }>(familyId, "GET", "/bring/lists").then((r) => setLists(r.lists), (e) => setError(messageOf(e)));
  }, [familyId, listUuid]);

  const attempt = async (work: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    try { await work(); } catch (e) { setError(messageOf(e)); }
    setBusy(false);
  };

  /** Asks about entries Bring! does not know before the first comparison. */
  const start = async () => {
    const { items: remote } = await api<{ items: BringItem[] }>(familyId, "GET", "/bring/items");
    const there = new Set(remote.map(nameKey));
    const extra = items.filter((i) => !i.checked && i.bring === undefined && !there.has(nameKey(i)));
    if (extra.length) {
      bring.setPaused(true);
      setOnlyHere(extra);
    }
    await onChange();
  };
  const decide = (keep: boolean) => {
    if (!keep) setItems((prev) => prev.filter((i) => !onlyHere?.some((x) => x.id === i.id)));
    setOnlyHere(null);
    bring.setPaused(false);
  };

  const connect = () => attempt(async () => {
    await api<BringStatus>(familyId, "POST", "/bring/connect", { email, password });
    setPassword("");
    // The former sync through Supabase would work against this one
    await supabase?.from("bring_sync_config").update({ enabled: false }).eq("family_id", familyId);
    await start();
  });
  const pick = (uuid: string) => attempt(async () => {
    await api(familyId, "PUT", "/bring/list", { listUuid: uuid });
    await onChange();
    await bring.sync();
  });
  const disconnect = () => attempt(async () => {
    await api(familyId, "DELETE", "/bring");
    await onChange();
    setItems((prev) => prev.map((i) => ({ ...i, bring: undefined })));
  });

  return (
    <Section title="Bring!" action={connection && <Button variant="ghost" size="sm" onClick={() => setLeaving(true)}>Trennen</Button>}>
      {connection ? (
        <div className="space-y-4">
          <p className="-mt-1 truncate text-soft">{connection.email}</p>
          <Field label="Liste" hint="Neues, Abgehaktes und Gelöschtes wird in beide Richtungen abgeglichen">
            {(id) => (
              <Select id={id} value={connection.listUuid} onValueChange={pick} placeholder="Wird geladen"
                options={lists.map((l) => ({ value: l.listUuid, label: l.name }))} />
            )}
          </Field>
          {(error ?? bring.error) && <p className="text-destructive">{error ?? bring.error}</p>}
        </div>
      ) : (
        <form onSubmit={(e) => { e.preventDefault(); connect(); }} className="space-y-4">
          <p className="text-soft">Hält die Einkaufsliste mit einer Liste in Bring! gleich, egal wo etwas geändert wird.</p>
          <Field label="E-Mail bei Bring!">{(id) => <Input id={id} type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} />}</Field>
          <Field label="Passwort bei Bring!" hint="Bleibt auf eurem Server">
            {(id) => <Input id={id} type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />}
          </Field>
          {error && <p className="text-destructive">{error}</p>}
          <Button type="submit" disabled={busy || !email.trim() || !password.trim()}>{busy ? "Wird verbunden" : "Verbinden"}</Button>
        </form>
      )}

      <Dialog open={!!onlyHere} onOpenChange={(o) => !o && decide(true)}>
        <DialogContent title="Diese Artikel kennt Bring! nicht" className="sm:max-w-md">
          <DialogBody>
            <p className="text-soft">{onlyHere?.map((i) => i.name).join(", ")}</p>
            <p>Wurden sie in Bring! schon abgehakt, kannst du sie hier löschen.</p>
          </DialogBody>
          <DialogFooter>
            <Button variant="outline" onClick={() => decide(true)}>In Bring! eintragen</Button>
            <Button onClick={() => decide(false)}>Hier löschen</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <ConfirmDialog
        open={leaving} onOpenChange={setLeaving} title="Bring! trennen?" action="Trennen"
        description="Die Artikel bleiben auf beiden Listen, Änderungen gehen danach aber nicht mehr hin und her." onConfirm={disconnect}
      />
    </Section>
  );
}
