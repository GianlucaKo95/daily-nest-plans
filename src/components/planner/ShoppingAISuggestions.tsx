/**
 * ShoppingAISuggestions
 *
 * Uses Claude API to analyze shopping history, meals and calendar events
 * and suggest items that are likely needed soon.
 */

import { callClaude } from "@/lib/claudeProxy";
import { useState, useEffect, useCallback } from "react";
import { Sparkles, Plus, RefreshCw, ChevronDown, ChevronUp, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { getShoppingEmoji } from "@/lib/shoppingEmoji";
import { CalendarEvent, MealPlan, ShoppingItem } from "@/types/planner";
import { generateUUID } from "@/lib/uuid";

interface ShoppingAISuggestionsProps {
  familyId:  string | null;
  history:   { name: string; completed_at: string; day_of_week: number }[];
  meals:     MealPlan[];
  events:    CalendarEvent[];
  items:     ShoppingItem[];
  onAddItem: (item: ShoppingItem) => void;
}

interface AISuggestion {
  name:     string;
  reason:   string;
  urgent:   boolean;
  category?: string;
}

const DISMISSED_KEY = "shopping-ai-dismissed";
const ENABLED_KEY   = "shopping-ai-enabled";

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
  familyId, history, meals, events, items, onAddItem
}: ShoppingAISuggestionsProps) {
  const [suggestions, setSuggestions]   = useState<AISuggestion[]>([]);
  const [loading, setLoading]           = useState(false);
  const [collapsed, setCollapsed]       = useState(false);
  const [lastFetched, setLastFetched]   = useState<Date | null>(null);
  const [error, setError]               = useState<string | null>(null);
  const [enabled, setEnabled]           = useState(
    localStorage.getItem(ENABLED_KEY) !== "false"
  );

  const toggleEnabled = () => {
    const next = !enabled;
    setEnabled(next);
    localStorage.setItem(ENABLED_KEY, String(next));
  };

  const currentNames = items.map((i) => i.name.toLowerCase());
  const dismissed    = getDismissed();

  const fetchSuggestions = useCallback(async () => {
    if (!familyId || history.length < 3) return;
    setLoading(true);
    setError(null);

    try {
      const today     = new Date();
      const dayNames  = ["Sonntag","Montag","Dienstag","Mittwoch","Donnerstag","Freitag","Samstag"];
      const todayName = dayNames[today.getDay()];

      // ── History analysis with purchase frequency ───────────────────────
      const historyMap: Record<string, string[]> = {};
      history.forEach((h) => {
        if (!historyMap[h.name]) historyMap[h.name] = [];
        historyMap[h.name].push(h.completed_at.slice(0, 10));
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
        .map((m) => `${m.date}: ${[m.title].filter(Boolean).join(", ")}`)
        .join("\n");

      // ── Upcoming events ────────────────────────────────────────────────
      const upcomingEvents = events
        .filter((e) => {
          const d = new Date(e.date);
          const diff = (d.getTime() - today.getTime()) / 86400000;
          return diff >= 0 && diff <= 7 && e.eventType !== "birthday";
        })
        .map((e) => `${e.date}: ${e.title}`)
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

      const clean = await callClaude(prompt, 600);
      const parsed: AISuggestion[] = JSON.parse(clean);

      const filtered = parsed.filter(
        (s) => !currentNames.includes(s.name.toLowerCase()) &&
               !dismissed.includes(s.name)
      );

      setSuggestions(filtered);
      setLastFetched(new Date());
    } catch (err) {
      console.error("[ShoppingAI] error:", err);
      setError("KI-Vorschläge konnten nicht geladen werden.");
    } finally {
      setLoading(false);
    }
  }, [familyId, history, meals, events, currentNames, dismissed]);

  useEffect(() => {
    if (enabled && history.length >= 3 && !lastFetched) {
      fetchSuggestions();
    }
  }, [history.length, enabled]);

  const handleAdd = (suggestion: AISuggestion) => {
    onAddItem({
      id:         generateUUID(),
      name:       suggestion.name,
      checked:    false,
      assignedTo: undefined,
    });
    setSuggestions((s) => s.filter((x) => x.name !== suggestion.name));
  };

  const handleDismiss = (suggestion: AISuggestion) => {
    addDismissed(suggestion.name);
    setSuggestions((s) => s.filter((x) => x.name !== suggestion.name));
  };

  if (!enabled) {
    return (
      <div className="rounded-xl border border-muted overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 bg-muted/30">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm font-medium text-muted-foreground">KI-Vorschläge</span>
            <span className="text-xs text-muted-foreground">(deaktiviert)</span>
          </div>
          <button onClick={toggleEnabled} className="text-xs text-primary hover:underline">
            Aktivieren
          </button>
        </div>
      </div>
    );
  }

  if (history.length < 3 && !loading) return null;
  if (!loading && suggestions.length === 0 && !error) return null;

  return (
    <div className="rounded-xl border bg-gradient-to-br from-violet-50 to-indigo-50 dark:from-violet-950/30 dark:to-indigo-950/30 border-violet-200 dark:border-violet-800 overflow-hidden">
      {/* Header */}
      <button
        onClick={() => setCollapsed(!collapsed)}
        className="w-full flex items-center justify-between px-4 py-3"
      >
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-violet-500" />
          <span className="text-sm font-semibold text-violet-700 dark:text-violet-300">
            KI-Vorschläge
          </span>
          {suggestions.length > 0 && (
            <span className="h-5 w-5 rounded-full bg-violet-500 text-white text-xs flex items-center justify-center font-bold">
              {suggestions.length}
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={(e) => { e.stopPropagation(); clearDismissed(); fetchSuggestions(); }}
            className="p-1 rounded-lg hover:bg-violet-100 dark:hover:bg-violet-900/40 transition-colors"
            title="Neu analysieren"
          >
            <RefreshCw className={cn("h-3.5 w-3.5 text-violet-500", loading && "animate-spin")} />
          </button>
          <button
            onClick={(e) => { e.stopPropagation(); toggleEnabled(); }}
            className="p-1 rounded-lg hover:bg-violet-100 dark:hover:bg-violet-900/40 transition-colors"
            title="KI-Vorschläge deaktivieren"
          >
            <X className="h-3.5 w-3.5 text-violet-400" />
          </button>
          {collapsed
            ? <ChevronDown className="h-4 w-4 text-violet-400" />
            : <ChevronUp   className="h-4 w-4 text-violet-400" />
          }
        </div>
      </button>

      {/* Content */}
      {!collapsed && (
        <div className="px-4 pb-4 space-y-2">
          {loading && (
            <div className="flex items-center gap-2 text-sm text-violet-500 py-2">
              <RefreshCw className="h-4 w-4 animate-spin" />
              Analysiere Einkaufsgewohnheiten...
            </div>
          )}

          {error && !loading && (
            <p className="text-xs text-destructive">{error}</p>
          )}

          {!loading && suggestions.map((s) => (
            <div
              key={s.name}
              className={cn(
                "flex items-center gap-3 p-2.5 rounded-lg bg-white/70 dark:bg-white/5",
                s.urgent && "ring-1 ring-orange-300 dark:ring-orange-700"
              )}
            >
              <span className="text-xl shrink-0">{getShoppingEmoji(s.name)}</span>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-foreground truncate">
                  {s.urgent && <span className="text-orange-500 mr-1">⚡</span>}
                  {s.name}
                </p>
                <p className="text-xs text-muted-foreground truncate">{s.reason}</p>
                {s.category && (
                  <p className="text-[0.6rem] text-violet-400 truncate">{s.category}</p>
                )}
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  onClick={() => handleDismiss(s)}
                  className="p-1.5 rounded-lg hover:bg-muted transition-colors text-muted-foreground"
                  title="Ignorieren"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
                <button
                  onClick={() => handleAdd(s)}
                  className="p-1.5 rounded-lg bg-violet-500 hover:bg-violet-600 transition-colors text-white"
                  title="Zur Liste hinzufügen"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}

          {!loading && suggestions.length === 0 && !error && (
            <p className="text-xs text-violet-500 py-1">
              Alle Vorschläge bereits erledigt. Super! 🎉
            </p>
          )}

          <p className="text-[0.6rem] text-violet-400 pt-1">
            Basiert auf {history.length} Einkäufen der letzten 90 Tage
          </p>
        </div>
      )}
    </div>
  );
}
