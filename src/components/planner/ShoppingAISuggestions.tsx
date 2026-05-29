/**
 * ShoppingAISuggestions
 *
 * Uses Claude API to analyze shopping history, meals and calendar events
 * and suggest items that are likely needed soon.
 *
 * Shows as a collapsible section at the top of the shopping list.
 */

import { useState, useEffect, useCallback } from "react";
import { Sparkles, Plus, RefreshCw, ChevronDown, ChevronUp, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { getShoppingEmoji } from "@/lib/shoppingEmoji";
import { CalendarEvent, MealPlan, ShoppingItem } from "@/types/planner";
import { generateUUID } from "@/lib/uuid";

interface ShoppingAISuggestionsProps {
  familyId:  string | null;
  history:   { name: string; completed_at: string; day_of_week: number }[];
  meals:     MealPlan[];
  events:    CalendarEvent[];
  items:     ShoppingItem[];          // current list (to avoid duplicates)
  onAddItem: (item: ShoppingItem) => void;
}

interface AISuggestion {
  name:   string;
  reason: string;
  urgent: boolean;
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
      // Build context for Claude
      const today      = new Date();
      const dayNames   = ["Sonntag","Montag","Dienstag","Mittwoch","Donnerstag","Freitag","Samstag"];
      const todayName  = dayNames[today.getDay()];

      // Summarize history: name → [dates bought]
      const historyMap: Record<string, string[]> = {};
      history.forEach((h) => {
        if (!historyMap[h.name]) historyMap[h.name] = [];
        historyMap[h.name].push(h.completed_at.slice(0, 10));
      });

      // Upcoming meals (next 7 days)
      const upcomingMeals = meals
        .filter((m) => {
          const d = new Date(m.date);
          const diff = (d.getTime() - today.getTime()) / 86400000;
          return diff >= 0 && diff <= 7;
        })
        .map((m) => `${m.date}: ${[m.breakfast, m.lunch, m.dinner, m.snack].filter(Boolean).join(", ")}`)
        .join("\n");

      // Upcoming events (next 7 days)
      const upcomingEvents = events
        .filter((e) => {
          const d = new Date(e.date);
          const diff = (d.getTime() - today.getTime()) / 86400000;
          return diff >= 0 && diff <= 7 && e.eventType !== "holiday";
        })
        .map((e) => `${e.date}: ${e.title}`)
        .join("\n");

      const historyText = Object.entries(historyMap)
        .map(([name, dates]) => `- ${name}: ${dates.length}x gekauft, zuletzt ${dates[0]}`)
        .join("\n");

      const prompt = `Du bist ein intelligenter Einkaufsassistent für eine Familie.

Heute ist ${todayName}, ${today.toISOString().slice(0,10)}.

EINKAUFSHISTORIE DER LETZTEN 90 TAGE:
${historyText || "Keine Historie vorhanden"}

GEPLANTE MAHLZEITEN (nächste 7 Tage):
${upcomingMeals || "Keine geplant"}

KALENDER-EVENTS (nächste 7 Tage):
${upcomingEvents || "Keine"}

BEREITS AUF DER LISTE (NICHT VORSCHLAGEN):
${currentNames.join(", ") || "Nichts"}

BEREITS ABGELEHNT (NICHT VORSCHLAGEN):
${dismissed.join(", ") || "Nichts"}

Analysiere die Kaufmuster und plane vorausschauend:
- Welche Artikel werden regelmäßig gekauft und sind wahrscheinlich bald fällig?
- Welche Zutaten werden für die geplanten Mahlzeiten gebraucht?
- Gibt es Events die bestimmte Einkäufe nahelegen?

Antworte NUR mit einem JSON-Array (kein Markdown, keine Erklärung außerhalb):
[
  { "name": "Artikelname", "reason": "Kurze Begründung (max 8 Wörter)", "urgent": true/false },
  ...
]

Maximal 6 Vorschläge. Nur konkrete Lebensmittel/Haushaltsartikel. Keine Duplikate zur bestehenden Liste.`;

      const response = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model:      "claude-sonnet-4-20250514",
          max_tokens: 500,
          messages:   [{ role: "user", content: prompt }],
        }),
      });

      const data = await response.json();
      const text = data.content?.[0]?.text ?? "[]";

      // Parse JSON safely
      const clean  = text.replace(/```json|```/g, "").trim();
      const parsed: AISuggestion[] = JSON.parse(clean);

      // Filter out already on list or dismissed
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

  // Auto-fetch when history is available and feature is enabled
  useEffect(() => {
    if (enabled && history.length >= 3 && !lastFetched) {
      fetchSuggestions();
    }
  }, [history.length, enabled]);

  const handleAdd = (suggestion: AISuggestion) => {
    onAddItem({
      id:         generateUUID(),
      name:       suggestion.name,
      completed:  false,
      assignedTo: undefined,
    });
    setSuggestions((s) => s.filter((x) => x.name !== suggestion.name));
  };

  const handleDismiss = (suggestion: AISuggestion) => {
    addDismissed(suggestion.name);
    setSuggestions((s) => s.filter((x) => x.name !== suggestion.name));
  };

  // When disabled — show minimal toggle bar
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

  // Don't render if no history or no suggestions and not loading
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
