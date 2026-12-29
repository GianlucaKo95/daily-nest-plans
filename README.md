# Familienplaner

Gemeinsamer Tagesplan für Familien: Kalender mit einer Spalte pro Person, Einkaufsliste, Essensplan, Routinen mit Sternen für Kinder und eine Pinnwand. Läuft als PWA und als Home-Assistant-Add-on (`Daily Nest Plans`).

## Entwickeln

```sh
bun install
bun run dev      # http://localhost:8080
bun run test
bun run lint
bun run build    # prüft die Typen und baut nach dist/
```

Ohne Supabase-Zugang speichert die App nur im Browser. Für Konten und Abgleich gehören diese Werte in `.env.local`:

```sh
VITE_SUPABASE_URL=https://<projekt>.supabase.co
VITE_SUPABASE_ANON_KEY=<anon key>
VITE_GOOGLE_CLIENT_ID=<optional, für Google Kalender>
```

## Aufbau

| Ordner | Inhalt |
| --- | --- |
| `src/pages/Index.tsx` | Daten, Anmeldung und Tageswechsel, verteilt alles an die Bereiche |
| `src/components/planner` | Die Bereiche der App. `parts.tsx` und `people.tsx` enthalten die gemeinsamen Bausteine |
| `src/components/ui` | Eingaben, Dialoge und Menüs auf Basis von Radix |
| `src/hooks` | Abgleich, Bring!, Kalenderdienste, Mitteilungen |
| `src/lib` | Logik ohne Oberfläche, getestet in `src/test` |

### Abgleich

Jede Tabelle in Supabase enthält pro Familie eine Zeile mit einer JSON-Liste. `useSupabaseSync` merkt sich den zuletzt gesehenen Serverstand, liest vor dem Speichern den aktuellen und fügt nur die eigenen Änderungen ein (`lib/mergeSync.ts`). Geschrieben wird nur, wenn die Zeile seitdem unverändert ist, sonst beginnt der Vorgang neu. Änderungen ohne Verbindung werden später nachgeholt.

Termine und Einkäufe immer über `useEventActions` und `useShoppingActions` ändern. Nur so erfahren Bring!, Google, CalDAV und die Familie davon.

### Edge Functions

Die App ruft `bring-sync`, `caldav-sync`, `notify-changes` und `claude-proxy` auf. Ihr Code liegt nicht in diesem Repository. `supabase/schema.sql` ist der Stand der ersten Version, Tabellen wie `families`, `family_memberships` oder `bring_sync_config` fehlen darin.

### Gestaltung

Neutrale Papiertöne und ein Kugelschreiberblau als einziger Akzent, definiert in `src/index.css`. Farbe gehört den Personen: Jede hat eine Stiftfarbe, die als Strich neben ihren Einträgen steht. Der goldene Stern-Sticker ist das einzige auffällige Element.

## Veröffentlichen

Ein Push auf `main` baut das Image für amd64 und arm64, legt es unter `ghcr.io/gianlucako95/daily-nest-plans` ab und setzt die Version in `config.yaml`. Home Assistant bietet danach das Update an. Ohne Home Assistant siehe [INSTALL.md](INSTALL.md).
