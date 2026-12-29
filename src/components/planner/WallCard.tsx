import { useState } from "react";
import { setWall, useWall, type WallSettings } from "@/lib/wall";
import { findPlaces, type FoundPlace } from "@/hooks/useWeather";
import { useSpeech } from "@/hooks/useSpeech";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field, Section, SwitchRow } from "./parts";

export function WallCard() {
  const wall = useWall();
  const [pin, setPin] = useState("");

  if (!wall) {
    return (
      <Section title="Wandmodus">
        <form
          className="space-y-4"
          onSubmit={(e) => { e.preventDefault(); if (pin.length === 4) setWall({ pin, night: true, nightFrom: "22:00", nightTo: "06:00" }); }}
        >
          <p className="text-soft">Für einen Bildschirm, der fest im Haus hängt: große Uhr, Wetter und Tagesplan. Gilt nur für dieses Gerät.</p>
          <Field label="PIN für die Einstellungen" hint="Vier Ziffern. Ohne sie kommen Kinder nicht an Konto, Dienste und Mitglieder">
            {(id) => (
              <Input id={id} inputMode="numeric" autoComplete="off" maxLength={4} value={pin} className="w-32 tabular-nums"
                onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))} />
            )}
          </Field>
          <Button type="submit" disabled={pin.length !== 4}>Hier einschalten</Button>
        </form>
      </Section>
    );
  }

  const set = (patch: Partial<WallSettings>) => setWall({ ...wall, ...patch });
  return (
    <Section title="Wandmodus" action={<Button variant="ghost" size="sm" onClick={() => setWall(null)}>Ausschalten</Button>}>
      <div className="space-y-5">
        <VoiceTest />
        <PlacePicker current={wall.place} onPick={(p) => set({ place: { name: p.name, lat: p.lat, lng: p.lng } })} />
        <SwitchRow label="Nachts abdunkeln" hint="Eine Berührung macht den Bildschirm wieder hell" checked={wall.night} onChange={(night) => set({ night })} />
        {wall.night && (
          <div className="grid grid-cols-2 gap-3">
            <Field label="Von">{(id) => <Input id={id} type="time" value={wall.nightFrom} onChange={(e) => e.target.value && set({ nightFrom: e.target.value })} />}</Field>
            <Field label="Bis">{(id) => <Input id={id} type="time" value={wall.nightTo} onChange={(e) => e.target.value && set({ nightTo: e.target.value })} />}</Field>
          </div>
        )}
      </div>
    </Section>
  );
}

function VoiceTest() {
  const { can, known, say } = useSpeech();
  return (
    <div className="flex items-center justify-between gap-4">
      <div>
        <p>Vorlesen für Kinder</p>
        <p className="text-sm text-muted-foreground">
          {can ? "Kinder tippen auf ihr Gesicht neben der Uhr und hören ihren Tag"
            : known ? "Diesem Gerät fehlt eine deutsche Stimme. Die Bilder gehen trotzdem" : "Stimmen werden gesucht"}
        </p>
      </div>
      <Button variant="outline" disabled={!can} onClick={() => say([{ text: "Hallo! Um halb vier am Nachmittag geht es zum Schwimmen." }])}>Probe hören</Button>
    </div>
  );
}

function PlacePicker({ current, onPick }: { current: WallSettings["place"]; onPick: (p: FoundPlace) => void }) {
  const [query, setQuery] = useState(current?.name ?? "");
  const [found, setFound] = useState<FoundPlace[] | null>(null);
  const [failed, setFailed] = useState(false);
  const search = async () => {
    setFailed(false);
    try { setFound(await findPlaces(query)); } catch { setFound(null); setFailed(true); }
  };
  return (
    <form className="space-y-2" onSubmit={(e) => { e.preventDefault(); if (query.trim()) search(); }}>
      <Field label="Ort für das Wetter">
        {(id) => (
          <div className="flex gap-2">
            <Input id={id} value={query} placeholder="Duisburg" onChange={(e) => { setQuery(e.target.value); setFound(null); }} />
            <Button type="submit" variant="outline" disabled={!query.trim()}>Suchen</Button>
          </div>
        )}
      </Field>
      {failed && <p className="text-destructive">Die Ortssuche ist gerade nicht erreichbar</p>}
      {found?.length === 0 && <p className="text-muted-foreground">Kein Ort gefunden</p>}
      {!!found?.length && (
        <ul className="divide-y rounded-lg border">
          {found.map((p) => (
            <li key={`${p.lat},${p.lng}`}>
              <button type="button" className="flex min-h-11 w-full items-center px-3 text-left" onClick={() => { onPick(p); setQuery(p.name); setFound(null); }}>
                {[p.name, p.region].filter(Boolean).join(", ")}
              </button>
            </li>
          ))}
        </ul>
      )}
    </form>
  );
}
