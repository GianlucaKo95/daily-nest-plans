/** Datenschutzerklärung des Familienplaners. */

import { ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";

export default function Datenschutz() {
  const navigate = useNavigate();

  return (
    <div className="min-h-dvh">
      <header className="border-b sticky top-0 z-10 bg-background pt-[env(safe-area-inset-top)]">
        <div className="mx-auto max-w-2xl px-4 py-2 flex items-center gap-3">
          <Button variant="ghost" size="icon" aria-label="Zurück" className="-ml-2" onClick={() => navigate(-1)}>
            <ArrowLeft />
          </Button>
          <div className="flex items-center gap-2">
            <h1 className="font-medium text-foreground">Datenschutzerklärung</h1>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-2xl space-y-8 px-4 py-6 leading-relaxed">

        <section className="space-y-2">
          <p className="text-muted-foreground">Stand: 29. Dezember 2026</p>
          <p>
            Der Schutz deiner persönlichen Daten ist uns wichtig. Diese Datenschutzerklärung
            informiert dich über Art, Umfang und Zweck der Verarbeitung personenbezogener Daten
            beim Betrieb des Familienplaners.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-base font-medium">1. Verantwortlicher</h2>
          <div className="bg-muted rounded-xl p-4 space-y-1">
            <p className="font-medium">KoeVen</p>
            <p>Waldstrasse 1c</p>
            <p>47199 Duisburg</p>
            <p>E-Mail: <a href="mailto:info@koeven.de" className="text-primary underline underline-offset-2">info@koeven.de</a></p>
          </div>
        </section>

        <section className="space-y-3">
          <h2 className="text-base font-medium">2. Welche Daten werden gespeichert?</h2>
          <div className="space-y-3">
            <div className="border rounded-xl p-4 space-y-2">
              <h3 className="font-semibold">Kontodaten</h3>
              <p className="text-muted-foreground">E-Mail-Adresse und verschlüsseltes Passwort — werden bei der Registrierung erhoben und zur Authentifizierung verwendet.</p>
            </div>
            <div className="border rounded-xl p-4 space-y-2">
              <h3 className="font-semibold">Familiendaten</h3>
              <p className="text-muted-foreground">
                Alle Inhalte die du in der App erstellst: Familienmitglieder, Kalendereinträge,
                Routinen, Einkaufslisten, Mahlzeiten, Aufgaben, Belohnungen und Notizen.
                Diese Daten werden ausschließlich zur Bereitstellung der App-Funktionen verwendet.
              </p>
            </div>
            <div className="border rounded-xl p-4 space-y-2">
              <h3 className="font-semibold">Zugänge zu Bring! und iCloud</h3>
              <p className="text-muted-foreground">Nur wenn du sie verbindest: E-Mail-Adresse und Passwort (bei Apple ein app-spezifisches). Sie liegen auf dem Server, auf dem der Familienplaner läuft, und werden beim Trennen dort gelöscht. Termine und Artikel werden mit Apple und Bring! ausgetauscht.</p>
            </div>
            <div className="border rounded-xl p-4 space-y-2">
              <h3 className="font-semibold">KI-Hilfen</h3>
              <p className="text-muted-foreground">Wenn du sie nutzt, gehen die nötigen Angaben an Anthropic: geplante Mahlzeiten, Einkäufe der letzten 90 Tage, Termine der nächsten 7 Tage und die Vornamen der Familienmitglieder. Die Einkaufsvorschläge lassen sich in der Einkaufsliste ausschalten.</p>
            </div>
            <div className="border rounded-xl p-4 space-y-2">
              <h3 className="font-semibold">Technische Daten</h3>
              <p className="text-muted-foreground">IP-Adresse und Zeitstempel beim Login — werden von Supabase zur Sicherheit und Fehlerbehebung protokolliert.</p>
            </div>
          </div>
        </section>

        <section className="space-y-3">
          <h2 className="text-base font-medium">3. Zweck der Datenverarbeitung</h2>
          <ul className="space-y-2 text-muted-foreground">
            <li className="flex gap-2"><span className="text-primary shrink-0">→</span>Bereitstellung der Familienplaner-Funktionen</li>
            <li className="flex gap-2"><span className="text-primary shrink-0">→</span>Authentifizierung und Kontosicherheit</li>
            <li className="flex gap-2"><span className="text-primary shrink-0">→</span>Echtzeit-Synchronisation zwischen Familienmitgliedern</li>
            <li className="flex gap-2"><span className="text-primary shrink-0">→</span>Technischer Betrieb und Fehlerbehebung</li>
          </ul>
          <p>Rechtsgrundlage ist Art. 6 Abs. 1 lit. b DSGVO (Vertragserfüllung) sowie Art. 6 Abs. 1 lit. f DSGVO (berechtigtes Interesse am sicheren Betrieb).</p>
        </section>

        <section className="space-y-3">
          <h2 className="text-base font-medium">4. Auftragsverarbeiter</h2>
          <div className="border rounded-xl p-4 space-y-2">
            <h3 className="font-semibold">Supabase Inc.</h3>
            <p className="text-muted-foreground">
              Datenbank, Authentifizierung und Echtzeit-Synchronisation werden durch Supabase bereitgestellt.
              Die Daten werden auf Servern in der <strong>EU (Europa)</strong> gespeichert.
              Mit Supabase besteht ein Auftragsverarbeitungsvertrag (AVV) gemäß Art. 28 DSGVO.
            </p>
            <a href="https://supabase.com/privacy" target="_blank" rel="noopener noreferrer"
              className="text-primary underline underline-offset-2 text-sm">
              Datenschutzerklärung von Supabase →
            </a>
          </div>
        </section>

        <section className="space-y-3">
          <h2 className="text-base font-medium">5. Speicherdauer</h2>
          <p className="text-muted-foreground">
            Deine Daten werden gespeichert solange du ein aktives Konto besitzt.
            Nach Löschung deines Kontos werden alle personenbezogenen Daten innerhalb von
            30 Tagen unwiderruflich gelöscht. Backups werden nach spätestens 90 Tagen überschrieben.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-base font-medium">6. Deine Rechte (DSGVO)</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {[
              { title: "Auskunft (Art. 15)", desc: "Du kannst jederzeit Auskunft über deine gespeicherten Daten verlangen." },
              { title: "Berichtigung (Art. 16)", desc: "Unrichtige Daten können direkt in der App oder per Anfrage korrigiert werden." },
              { title: "Löschung (Art. 17)", desc: "Du kannst deinen Account und alle Daten jederzeit in den App-Einstellungen löschen." },
              { title: "Datenübertragbarkeit (Art. 20)", desc: "Deine Daten können als JSON-Datei in den App-Einstellungen exportiert werden." },
              { title: "Widerspruch (Art. 21)", desc: "Du kannst der Verarbeitung widersprechen. Wende dich dazu an uns." },
              { title: "Beschwerde (Art. 77)", desc: "Du hast das Recht, dich bei einer Datenschutzbehörde zu beschweren." },
            ].map((right) => (
              <div key={right.title} className="border rounded-xl p-3 space-y-1">
                <p className="font-semibold text-sm">{right.title}</p>
                <p className="text-muted-foreground text-sm">{right.desc}</p>
              </div>
            ))}
          </div>
          <p className="text-muted-foreground">
            Zur Ausübung deiner Rechte wende dich an: <a href="mailto:info@koeven.de" className="text-primary underline underline-offset-2">info@koeven.de</a>
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-base font-medium">7. Datensicherheit</h2>
          <p className="text-muted-foreground">
            Alle Daten werden verschlüsselt übertragen (TLS/HTTPS). Das Passwort deines Kontos wird
            ausschließlich als bcrypt-Hash gespeichert — niemals im Klartext.
            Der Zugriff auf Familiendaten ist durch Row Level Security (RLS) auf
            Datenbankebene gesichert.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-base font-medium">8. Cookies & lokale Speicherung</h2>
          <p className="text-muted-foreground">
            Die App verwendet <strong>localStorage</strong> im Browser um Daten offline verfügbar
            zu halten und Einstellungen zu speichern. Es werden keine Tracking-Cookies oder
            Werbe-Cookies verwendet.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-base font-medium">9. Änderungen dieser Datenschutzerklärung</h2>
          <p className="text-muted-foreground">
            Wir behalten uns vor, diese Datenschutzerklärung bei Bedarf anzupassen.
            Bei wesentlichen Änderungen werden registrierte Nutzer per E-Mail informiert.
          </p>
        </section>

        <div className="border-t pt-6 text-center">
          <Button variant="outline" onClick={() => navigate(-1)}>
            <ArrowLeft />
            Zurück
          </Button>
        </div>
      </main>
    </div>
  );
}
