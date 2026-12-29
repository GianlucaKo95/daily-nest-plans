import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { testBringLogin, type BringSync } from "@/hooks/useBringSync";
import { toast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field, Section, SwitchRow } from "./parts";

export function BringCard({ familyId, bring }: { familyId: string; bring: BringSync }) {
  const [email, setEmail]       = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy]         = useState(false);
  const [error, setError]       = useState<string | null>(null);

  useEffect(() => {
    supabase?.from("bring_sync_config").select("bring_email").eq("family_id", familyId).maybeSingle()
      .then(({ data }) => { if (data?.bring_email) setEmail(data.bring_email); });
  }, [familyId]);

  const connect = async () => {
    if (!supabase) return;
    setBusy(true);
    setError(null);
    const problem = await testBringLogin(email.trim(), password.trim());
    if (problem) {
      setError(problem);
    } else {
      const { error: dbError } = await supabase.from("bring_sync_config").upsert({
        family_id: familyId, bring_email: email.trim(), bring_password: password.trim(), enabled: true,
      }, { onConflict: "family_id" });
      if (dbError) setError(`Speichern fehlgeschlagen: ${dbError.message}`);
      else {
        setPassword("");
        bring.markConnected();
        toast({ title: "Bring! ist verbunden" });
      }
    }
    setBusy(false);
  };

  return (
    <Section title="Bring!">
      <div className="space-y-4">
        {bring.enabled && <SwitchRow label="Einkaufsliste abgleichen" hint="Neues, Abgehaktes und Gelöschtes geht an Bring!" checked onChange={bring.toggleSync} />}
        <form onSubmit={(e) => { e.preventDefault(); connect(); }} className="space-y-4">
          <Field label="E-Mail bei Bring!">{(id) => <Input id={id} type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} />}</Field>
          <Field label="Passwort bei Bring!" hint="Wird in eurer Supabase-Datenbank gespeichert, damit der Abgleich läuft">
            {(id) => <Input id={id} type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />}
          </Field>
          {error && <p className="text-destructive">{error}</p>}
          <Button type="submit" variant={bring.enabled ? "outline" : "default"} disabled={busy || !email.trim() || !password.trim()}>
            {busy ? "Wird geprüft" : bring.enabled ? "Zugang ändern" : "Verbinden"}
          </Button>
        </form>
      </div>
    </Section>
  );
}
