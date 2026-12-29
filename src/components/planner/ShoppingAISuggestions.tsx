/**
 * ShoppingAISuggestions
 *
 * Uses Claude API to analyze shopping history, meals and calendar events
 * and suggest items that are likely needed soon.
 */

import { format } from "date-fns";
import { toLocalDate } from "@/lib/eventUtils";
import { messageOf } from "@/lib/api";
import { askClaude } from "@/lib/claude";
import { useState, useEffect, useCallback, useRef } from "react";
import { Loader2, MoreHorizontal, Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { getShoppingEmoji } from "@/lib/shoppingEmoji";
import { CalendarEvent, MealPlan, ShoppingItem } from "@/types/planner";
import { Section } from "./parts";

interface ShoppingAISuggestionsProps {
  familyId:  string | null;
  history:   { name: string; completed_at: string; day_of_week: number }[];
  meals:     MealPlan[];
  events:    CalendarEvent[];
  items:     ShoppingItem[];
  onAdd:     (name: string) => void;
}

interface AISuggestion {
  name:     string;
  reason:   string;
  urgent:   boolean;
  category?: string;
}

const DISMISSED_KEY = "shopping-ai-dismissed";
const ENABLED_KEY   = "shopping-ai-enabled";
const CACHE_KEY     = "shopping-ai-last";
const FRESH         = 6 * 3_600_000; // asks by itself at most every six hours

function readCache(familyId: string | null): AISuggestion[] | null {
  try {
    const c = JSON.parse(localStorage.getItem(CACHE_KEY) ?? "null");
    return c && c.familyId === familyId && Date.now() - c.at < FRESH ? c.suggestions : null;
  } catch { return null; }
}

function getDismissed(): string[] {
  try { return JSON.parse(localStorage.getItem(DISMISSED_KEY) ?? "[]"); } catch { return []; }
}
function addDismissed(name: string) {
  const d = getDismissed();
  if (!d.includes(name)) {
    d.push(name);
    localStorage.setItem(DISMISSED_KEY, JSON.stringify(d.slice(-50)));
  }
}
function clearDismissed() {
  localStorage.removeItem(DISMISSED_KEY);
}

export function ShoppingAISuggestions({
  familyId, history, meals, events, items, onAdd
}: ShoppingAISuggestionsProps) {
  const [suggestions, setSuggestions]   = useState<AISuggestion[]>([]);
  const [asked, setAsked]               = useState(false);
  const [loading, setLoading]           = useState(false);
  const [error, setError]               = useState<string | null>(null);
  const [enabled, setEnabled]           = useState(
    localStorage.getItem(ENABLED_KEY) !== "false"
  );

  const toggleEnabled = () => {
    const next = !enabled;
    setEnabled(next);
    localStorage.setItem(ENABLED_KEY, String(next));
  };

  const fetchSuggestions = useCallback(async () => {
    if (!familyId || history.length < 3) return;
    setLoading(true);
    setError(null);

    try {
      const currentNames = items.map((i) => i.name.toLowerCase());
      const dismissed    = getDismissed();
      const today     = new Date();
      const dayNames  = ["Sonntag","Montag","Dienstag","Mittwoch","Donnerstag","Freitag","Samstag"];
      const todayName = dayNames[today.getDay()];

      // ── History analysis with purchase frequency ───────────────────────
      const historyMap: Record<string, string[]> = {};
      history.forEach((h) => {
        if (!historyMap[h.name]) historyMap[h.name] = [];
        const day = h.completed_at.slice(0, 10);
        // Several devices can report the same purchase
        if (!historyMap[h.name].includes(day)) historyMap[h.name].push(day);
      });

      const historyText = Object.entries(historyMap)
        .sort(([, a], [, b]) => b.length - a.length)
        .slice(0, 40)
        .map(([name, dates]) => {
          const sorted = [...dates].sort().reverse();
          const daysSince = Math.floor(
            (today.getTime() - new Date(sorted[0]).getTime()) / 86400000
          );
          let intervalStr = "";
          if (sorted.length >= 2) {
            const intervals: number[] = [];
            for (let i = 0; i < sorted.length - 1; i++) {
              const diff = Math.floor(
                (new Date(sorted[i]).getTime() - new Date(sorted[i + 1]).getTime()) / 86400000
              );
              intervals.push(diff);
            }
            const avg = Math.round(
              intervals.reduce((a, b) => a + b, 0) / intervals.length
            );
            intervalStr = `, ø alle ${avg} Tage`;
          }
          return `- ${name}: ${dates.length}x${intervalStr}, zuletzt vor ${daysSince} Tagen`;
        })
        .join("\n");

      // ── Upcoming meals ─────────────────────────────────────────────────
      const upcomingMeals = meals
        .filter((m) => {
          const d = new Date(m.date);
          const diff = (d.getTime() - today.getTime()) / 86400000;
          return diff >= 0 && diff <= 7;
        })
        .map((m) => `${format(new Date(m.date), "yyyy-MM-dd")}: ${m.title}`)
        .join("\n");

      // ── Upcoming events ────────────────────────────────────────────────
      const upcomingEvents = events
        .filter((e) => {
          const d = new Date(e.date);
          const diff = (d.getTime() - today.getTime()) / 86400000;
          return diff >= 0 && diff <= 7 && e.eventType !== "birthday";
        })
        .map((e) => `${format(toLocalDate(e.date), "yyyy-MM-dd")}: ${e.title}`)
        .join("\n");

      const prompt = `Du bist ein präziser Einkaufsassistent für eine deutschsprachige Familie.

Heute ist ${todayName}, ${today.toISOString().slice(0, 10)}.

EINKAUFSHISTORIE (letzte 90 Tage, sortiert nach Häufigkeit):
${historyText || "Keine Historie vorhanden"}

GEPLANTE MAHLZEITEN (nächste 7 Tage):
${upcomingMeals || "Keine geplant"}

KALENDER-EVENTS (nächste 7 Tage):
${upcomingEvents || "Keine"}

BEREITS AUF DER LISTE — NICHT VORSCHLAGEN:
${currentNames.join(", ") || "Nichts"}

BEREITS ABGELEHNT — NICHT VORSCHLAGEN:
${dismissed.join(", ") || "Nichts"}

REGELN:
- Analysiere Kaufmuster: Was wird regelmäßig alle X Tage/Wochen gekauft und ist wahrscheinlich aufgebraucht?
- Berücksichtige Mahlzeiten: Welche konkreten Zutaten fehlen für die geplanten Gerichte?
- Berücksichtige Events: z.B. Geburtstag → Torte/Kerzen, Ausflug → Snacks/Getränke, Party → Getränke/Chips
- Schlage NUR konkrete Artikel vor — KEINE allgemeinen Kategorien wie "Obst" oder "Gemüse"
- Bevorzuge spezifische Varianten wenn die Historie es zeigt (z.B. "Alpenmilch 3,5%" statt "Milch")
- Urgency=true nur wenn innerhalb 2 Tage benötigt oder für ein Event

Antworte NUR mit einem JSON-Array (kein Markdown, keine Erklärung):
[
  { "name": "Vollmilch 3,5%", "reason": "Alle 5 Tage gekauft, fällig", "urgent": false, "category": "Milch & Käse" },
  { "name": "Bananen", "reason": "Wöchentlich, 8 Tage her", "urgent": true, "category": "Obst & Gemüse" }
]

Maximal 8 Vorschläge. Keine Duplikate.`;

      const parsed = await askClaude<AISuggestion[]>(familyId, prompt);

      const filtered = parsed.filter(
        (s) => !currentNames.includes(s.name.toLowerCase()) &&
               !dismissed.includes(s.name)
      );

      setSuggestions(filtered);
      setAsked(true);
      localStorage.setItem(CACHE_KEY, JSON.stringify({ familyId, at: Date.now(), suggestions: filtered }));
    } catch (err) {
      console.error("[ShoppingAI] error:", err);
      setError(messageOf(err));
    } finally {
      setLoading(false);
    }
  }, [familyId, history, meals, events, items]);

  const started = useRef(false);
  useEffect(() => {
    if (!enabled || !familyId || history.length < 3 || started.current) return;
    started.current = true;
    const known = readCache(familyId);
    if (known) {
      setSuggestions(known);
      setAsked(true);
    } else fetchSuggestions();
  }, [history.length, enabled, familyId, fetchSuggestions]);

  const handleAdd = (suggestion: AISuggestion) => {
    onAdd(suggestion.name);
    setSuggestions((s) => s.filter((x) => x.name !== suggestion.name));
  };

  const handleDismiss = (suggestion: AISuggestion) => {
    addDismissed(suggestion.name);
    setSuggestions((s) => s.filter((x) => x.name !== suggestion.name));
  };

  if (!enabled) {
    return (
      <Button variant="ghost" size="sm" className="-ml-3" onClick={toggleEnabled}>KI-Vorschläge einschalten</Button>
    );
  }
  if (!familyId) return null;

  const listed = new Set(items.map((i) => i.name.toLowerCase()));
  const shown = suggestions.filter((s) => !listed.has(s.name.toLowerCase()));

  return (
    <Section
      title="KI-Vorschläge"
      action={
        <DropdownMenu>
          <DropdownMenuTrigger asChild><Button variant="ghost" size="icon" aria-label="Mehr"><MoreHorizontal /></Button></DropdownMenuTrigger>
          <DropdownMenuContent>
            <DropdownMenuItem onSelect={() => { clearDismissed(); fetchSuggestions(); }}>Neu vorschlagen</DropdownMenuItem>
            <DropdownMenuItem onSelect={toggleEnabled}>Vorschläge ausschalten</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      }
    >
      {loading && <p className="flex items-center gap-2 text-muted-foreground"><Loader2 className="animate-spin" />Einkäufe der letzten 90 Tage werden ausgewertet</p>}
      {history.length < 3 && <p className="text-muted-foreground">Sobald ihr ein paar Einkäufe abgehakt habt, steht hier, was bald wieder nötig ist</p>}
      {asked && !loading && !error && shown.length === 0 && history.length >= 3 && <p className="text-muted-foreground">Gerade fehlt nichts</p>}
      {error && !loading && <p className="text-destructive">{error}</p>}
      {!loading && (
        <ul className="-my-1">
          {shown.map((s) => (
            <li key={s.name} className="flex min-h-12 items-center gap-3">
              <span aria-hidden className="w-7 text-center text-[1.375rem] leading-none">{getShoppingEmoji(s.name)}</span>
              <div className="min-w-0 flex-1">
                <p className="truncate leading-snug">{s.name}</p>
                <p className="truncate text-sm text-muted-foreground">{s.urgent ? `Bald: ${s.reason}` : s.reason}</p>
              </div>
              <Button variant="ghost" size="icon" aria-label={`${s.name} nicht vorschlagen`} onClick={() => handleDismiss(s)}><X /></Button>
              <Button variant="outline" size="icon" aria-label={`${s.name} auf die Liste`} onClick={() => handleAdd(s)}><Plus /></Button>
            </li>
          ))}
        </ul>
      )}
    </Section>
  );
}
