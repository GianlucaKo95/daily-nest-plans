# Familienplaner

Gemeinsamer Tagesplan für Familien: Kalender mit einer Spalte pro Person, Einkaufsliste, Essensplan, Routinen mit Sternen für Kinder und eine Pinnwand. Läuft als PWA und als Home-Assistant-Add-on (`Daily Nest Plans`).

## Entwickeln

```sh
bun install
bun run dev         # http://localhost:8080
bun run dev:server  # Bring! und Apple-Kalender auf Port 8099, braucht SUPABASE_URL und SUPABASE_ANON_KEY
bun run test
bun run lint
bun run build    # prüft die Typen und baut nach dist/
```

Ohne Supabase-Zugang speichert die App nur im Browser. Für Konten und Abgleich gehören diese Werte in `.env.local`:

```sh
VITE_SUPABASE_URL=https://<projekt>.supabase.co
VITE_SUPABASE_ANON_KEY=<anon key>
VITE_GOOGLE_CLIENT_ID=<optional, für Google Kalender>
SUPABASE_URL=<wie oben, für den Server>
SUPABASE_ANON_KEY=<wie oben, für den Server>
```

## Aufbau

| Ordner | Inhalt |
| --- | --- |
| `src/pages/Index.tsx` | Daten, Anmeldung und Tageswechsel, verteilt alles an die Bereiche |
| `src/components/planner` | Die Bereiche der App. `parts.tsx` und `people.tsx` enthalten die gemeinsamen Bausteine |
| `src/components/ui` | Eingaben, Dialoge und Menüs auf Basis von Radix |
| `src/hooks` | Abgleich, Bring!, Kalenderdienste, Mitteilungen |
| `server` | Liefert die App aus und spricht mit Bring! und iCloud |
| `src/lib` | Logik ohne Oberfläche, getestet in `src/test` |

### Abgleich

Jede Tabelle in Supabase enthält pro Familie eine Zeile mit einer JSON-Liste. `useSupabaseSync` merkt sich den zuletzt gesehenen Serverstand, liest vor dem Speichern den aktuellen und fügt nur die eigenen Änderungen ein (`lib/mergeSync.ts`). Geschrieben wird nur, wenn die Zeile seitdem unverändert ist, sonst beginnt der Vorgang neu. Änderungen ohne Verbindung werden später nachgeholt.

Termine und Einkäufe immer über `useEventActions` und `useShoppingActions` ändern. Nur so erfahren Bring!, Google, CalDAV und die Familie davon.

### Bring! und Apple-Kalender

Beides läuft über den Server im Add-on, weil der Browser dort nicht direkt anfragen darf. Er prüft die Anmeldung und die Familie bei Supabase. Die Passwörter liegen in `/data/connections.json` und verlassen das Gerät nur in Richtung Bring! und iCloud.

- **Bring!**: Die App liest die Liste alle zehn Sekunden, solange sie offen ist, und gleicht sie mit `lib/bringMerge.ts` ab. `bring` an einem Artikel heißt, dass er dort schon gesehen wurde. Fehlt er dann in Bring!, verschwindet er auch hier.
- **Apple**: Termine bleiben in iCloud und werden nur eingeblendet. Personen und „Privat“ merkt sich der Server in `/data`, damit sich auch Termine aus reinen Lesekalendern zuordnen lassen. Tag und Uhrzeit einer Serie lassen sich nur in der Kalender-App ändern. Kalender mit „Geburtstag“ im Namen gelten als Geburtstagskalender, umschaltbar unter Familie, Dienste. Ohne einen solchen Kalender bleiben Geburtstage im Familienplaner.

### Wandmodus

Für einen fest montierten Bildschirm, einzuschalten unter Familie, Konto. Gilt nur für das jeweilige Gerät und liegt in `localStorage`.

- Alles ist in `rem` bemessen, `html.wall` in `index.css` passt die Größe an den Bildschirm an.
- Nach zwei Minuten ohne Berührung geht es zurück zu „Heute“, nachts wird der Bildschirm schwarz mit schwacher Uhr.
- Die Einstellungen sind mit einer PIN geschützt. Sie hält Kinder ab, mehr nicht. PIN vergessen: Seite einmal mit `?wand=aus` öffnen.
- Kinder tippen neben der Uhr auf ihr Gesicht und bekommen ihren Tag in Bildern gezeigt und vorgelesen (`lib/kidsDay.ts`, Sprachausgabe des Browsers). Ein Emoji im Titel eines Termins bestimmt das Bild.
- Private Termine erscheinen dort nie. Gegen drei Uhr nachts lädt die App neu und holt sich dabei neue Versionen.

### KI-Hilfen

Wochenplan, Reste, Rezepte, Ernährung und Einkaufsvorschläge fragen Claude über `POST /api/ai`. Schlüssel und Modell stehen in den Einstellungen des Add-ons (`anthropic_api_key`, `ai_model`), ohne Home Assistant in `ANTHROPIC_API_KEY` und `AI_MODEL`. Pro Familie sind 60 Fragen am Tag möglich. Ohne Schlüssel antwortet ersatzweise die Edge Function `claude-proxy`.

### Edge Functions

Die App ruft `caldav-sync`, `notify-changes` und `claude-proxy` auf. `caldav-sync` gehört zu den älteren Kalender-Abos. Ihr Code liegt nicht in diesem Repository. `supabase/schema.sql` ist der Stand der ersten Version, Tabellen wie `families`, `family_memberships` oder `bring_sync_config` fehlen darin.

### Gestaltung

Neutrale Papiertöne und ein Kugelschreiberblau als einziger Akzent, definiert in `src/index.css`. Farbe gehört den Personen: Jede hat eine Stiftfarbe, die als Strich neben ihren Einträgen steht. Der goldene Stern-Sticker ist das einzige auffällige Element.

## Veröffentlichen

Ein Push auf `main` baut das Image für amd64 und arm64, legt es unter `ghcr.io/gianlucako95/daily-nest-plans` ab und setzt die Version in `config.yaml`. Home Assistant bietet danach das Update an. Ohne Home Assistant siehe [INSTALL.md](INSTALL.md).
