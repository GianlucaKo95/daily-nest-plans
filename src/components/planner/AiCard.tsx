import { Section } from "./parts";

/** Says where the AI helpers are and what they need. */
export function AiCard({ ready }: { ready: boolean | null }) {
  return (
    <Section title="KI-Hilfen">
      <div className="space-y-3 text-soft">
        <p>Unter Essen plant die KI Wochen, findet Rezepte und verwertet Reste. Unter Einkauf schlägt sie vor, was bald wieder nötig ist.</p>
        {ready === true && <p>Der Anthropic-Schlüssel ist im Add-on eingetragen.</p>}
        {ready === false && (
          <p>
            Noch fehlt der Schlüssel: In Home Assistant beim Add-on unter „Konfiguration“ als „anthropic_api_key“ eintragen und neu starten.
            Es kann derselbe wie im Hausgeist sein.
          </p>
        )}
      </div>
    </Section>
  );
}
