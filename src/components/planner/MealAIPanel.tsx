/**
 * MealAIPanel
 *
 * Three AI features for the meals tab:
 * 1. Wochenplanung — AI plans a full week of meals
 * 2. Resteverwertung — AI suggests recipes from fridge contents
 * 3. Ernährungsanalyse — AI analyzes nutritional patterns
 */

import { useState } from "react";
import { callClaude } from "@/lib/claudeProxy";
import {
  Sparkles, ChevronDown, ChevronUp, Loader2,
  Calendar, Refrigerator, BarChart3, Plus, Check, X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { MealPlan, MealType, ShoppingItem } from "@/types/planner";
import { generateUUID } from "@/lib/uuid";
import { format, addDays, startOfWeek } from "date-fns";
import { de } from "date-fns/locale";

// ── Types ─────────────────────────────────────────────────────────────────────

interface MealNutrition {
  kcal: number; protein: number; carbs: number; fat: number; fiber: number;
}

interface WeekPlan {
  day: string;
  date: string;
  breakfast?: string;
  lunch?: string;
  dinner?: string;
  snack?: string;
  nutritionBreakfast?: MealNutrition;
  nutritionLunch?:     MealNutrition;
  nutritionDinner?:    MealNutrition;
  nutritionSnack?:     MealNutrition;
}

interface ResteSuggestion {
  title: string;
  usedIngredients: string[];
  missingIngredients: string[];
  steps: string[];
  duration: string;
}

interface NutritionInsight {
  score: number; // 1-10
  summary: string;
  positives: string[];
  improvements: string[];
  tips: string[];
}

interface MealAIPanelProps {
  meals: MealPlan[];
  onMealsChange: (meals: MealPlan[]) => void;
  onAddShoppingItems?: (items: ShoppingItem[]) => void;
  members?: { name: string }[];
}

type ActiveFeature = "week" | "reste" | "analyse" | null;

// ── Main component ────────────────────────────────────────────────────────────

export function MealAIPanel({ meals, onMealsChange, onAddShoppingItems, members = [] }: MealAIPanelProps) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState<ActiveFeature>(null);

  return (
    <div className="rounded-xl border border-violet-200 dark:border-violet-800 overflow-hidden">
      {/* Header */}
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between px-4 py-3 bg-gradient-to-r from-violet-50 to-indigo-50 dark:from-violet-950/30 dark:to-indigo-950/30"
      >
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-violet-500" />
          <span className="text-sm font-semibold text-violet-700 dark:text-violet-300">
            KI-Mahlzeitenassistent
          </span>
        </div>
        {open ? <ChevronUp className="h-4 w-4 text-violet-400" /> : <ChevronDown className="h-4 w-4 text-violet-400" />}
      </button>

      {open && (
        <div className="p-4 space-y-3 bg-white/50 dark:bg-black/10">
          {/* Feature buttons */}
          <div className="grid grid-cols-3 gap-2">
            {[
              { id: "week" as const, icon: Calendar, label: "Woche planen" },
              { id: "reste" as const, icon: Refrigerator, label: "Reste verwerten" },
              { id: "analyse" as const, icon: BarChart3, label: "Ernährung analysieren" },
            ].map(({ id, icon: Icon, label }) => (
              <button
                key={id}
                onClick={() => setActive(active === id ? null : id)}
                className={cn(
                  "flex flex-col items-center gap-1.5 p-3 rounded-xl border-2 text-xs font-medium transition-all",
                  active === id
                    ? "border-violet-500 bg-violet-50 dark:bg-violet-950/40 text-violet-700 dark:text-violet-300"
                    : "border-border hover:border-violet-300 text-muted-foreground"
                )}
              >
                <Icon className="h-5 w-5" />
                {label}
              </button>
            ))}
          </div>

          {/* Feature panels */}
          {active === "week" && (
            <WeekPlanFeature
              meals={meals}
              onMealsChange={onMealsChange}
              onAddShoppingItems={onAddShoppingItems}
              members={members}
            />
          )}
          {active === "reste" && (
            <ResteFeature
              onAddShoppingItems={onAddShoppingItems}
            />
          )}
          {active === "analyse" && (
            <AnalyseFeature meals={meals} members={members} />
          )}
        </div>
      )}
    </div>
  );
}

// ── 1. Wochenplanung ──────────────────────────────────────────────────────────

function WeekPlanFeature({ meals, onMealsChange, onAddShoppingItems, members }: MealAIPanelProps) {
  const [prefs, setPrefs]     = useState("");
  const [loading, setLoading] = useState(false);
  const [plan, setPlan]       = useState<WeekPlan[] | null>(null);
  const [applied, setApplied] = useState(false);
  const [error, setError]     = useState<string | null>(null);

  const weekStart = startOfWeek(new Date(), { weekStartsOn: 1 });
  const days = Array.from({ length: 7 }, (_, i) => ({
    label: format(addDays(weekStart, i), "EEEE", { locale: de }),
    date:  format(addDays(weekStart, i), "yyyy-MM-dd"),
  }));

  const generate = async () => {
    setLoading(true); setError(null); setPlan(null); setApplied(false);
    try {
      const memberNames = members.map((m) => m.name).join(", ") || "Familie";
      const hasKids = members.some((m) => (m as { role?: string }).role === "Kind");

      // Get already planned meals to avoid repetition
      const recentMeals = meals
        .slice(-21)
        .map((m) => m.title)
        .filter(Boolean)
        .join(", ");

      // Random cuisine rotation for variety
      const cuisines = [
        "Mediterran", "Asiatisch", "Mexikanisch", "Deutsch/Österreichisch",
        "Indisch", "Italienisch", "Griechisch", "Nordisch", "Amerikanisch", "Türkisch"
      ];
      const shuffled = cuisines.sort(() => Math.random() - 0.5).slice(0, 4);

      // Current season
      const month = new Date().getMonth();
      const season = month >= 2 && month <= 4 ? "Frühling" :
                     month >= 5 && month <= 7 ? "Sommer" :
                     month >= 8 && month <= 10 ? "Herbst" : "Winter";

      const text = await callClaude(`Du bist ein kreativer Familienkoch. Erstelle einen abwechslungsreichen Wochenplan für: ${memberNames}.
${prefs ? `Besondere Wünsche/Einschränkungen: ${prefs}` : ""}
${hasKids ? "Achtung: Es sind Kinder dabei — Gerichte sollten familienfreundlich und nicht zu scharf sein." : ""}

WICHTIGE REGELN FÜR ABWECHSLUNG:
- Jedes Abendessen muss eine ANDERE Küche / ein anderes Thema haben
- Bevorzuge diese Küchen diese Woche: ${shuffled.join(", ")}
- Aktuelle Saison: ${season} → saisonale Zutaten bevorzugen
- KEINE dieser Gerichte wiederholen (bereits geplant): ${recentMeals || "keine"}
- Nicht zweimal dasselbe Protein in Folge (z.B. nicht Mo+Di Hähnchen)
- Mix aus: Fleisch, Fisch, vegetarisch, vegan über die Woche verteilt
- Frühstück: abwechselnd warm/kalt, herzhaft/süß
- Mittagessen: leicht und schnell zubereitet

Antworte NUR mit diesem JSON-Array (kein Markdown):
[
  {
    "day": "Montag",
    "date": "${days[0].date}",
    "breakfast": "Konkreter Name z.B. Rührei mit Vollkornbrot und Tomaten",
    "lunch": "Konkreter Name z.B. Linsensuppe mit Fladenbrot",
    "dinner": "Konkreter Name z.B. Teriyaki-Lachs mit Jasminreis und Edamame",
    "snack": "z.B. Apfelscheiben mit Mandelbutter (oder null)",
    "nutritionBreakfast": { "kcal": 320, "protein": 10, "carbs": 55, "fat": 7, "fiber": 6 },
    "nutritionLunch":     { "kcal": 480, "protein": 18, "carbs": 60, "fat": 12, "fiber": 8 },
    "nutritionDinner":    { "kcal": 620, "protein": 28, "carbs": 65, "fat": 18, "fiber": 5 },
    "nutritionSnack":     { "kcal": 150, "protein": 3, "carbs": 20, "fat": 5, "fiber": 3 }
  },
  ... (alle 7 Tage: ${days.map(d => `${d.label} ${d.date}`).join(", ")})
]
- Gerichte mit konkreten Namen, nicht generisch ("Pasta" → "Penne Arrabbiata mit Parmesan")
- nutrition = realistische Nährwerte PRO PORTION
- Snack kann null sein`, 3500);

      setPlan(JSON.parse(text));
    } catch {
      setError("Wochenplan konnte nicht erstellt werden.");
    } finally {
      setLoading(false);
    }
  };

  const applyPlan = () => {
    if (!plan) return;
    const mealTypeMap: { key: keyof WeekPlan; type: MealType; nutritionKey: keyof WeekPlan }[] = [
      { key: "breakfast", type: "breakfast", nutritionKey: "nutritionBreakfast" },
      { key: "lunch",     type: "lunch",     nutritionKey: "nutritionLunch" },
      { key: "dinner",    type: "dinner",    nutritionKey: "nutritionDinner" },
      { key: "snack",     type: "snack",     nutritionKey: "nutritionSnack" },
    ];

    const newMeals: MealPlan[] = [];
    plan.forEach((day) => {
      mealTypeMap.forEach(({ key, type, nutritionKey }) => {
        const title = day[key] as string | undefined;
        if (!title) return;
        const date = new Date(day.date);
        const exists = meals.some(
          (m) => format(new Date(m.date), "yyyy-MM-dd") === day.date && m.mealType === type
        );
        if (!exists) {
          const nutrition = day[nutritionKey] as MealNutrition | undefined;
          newMeals.push({
            id: generateUUID(), title, date, mealType: type,
            assignedTo: undefined, notes: undefined, ingredients: [],
            nutrition: nutrition || undefined,
          });
        }
      });
    });

    onMealsChange([...meals, ...newMeals]);
    setApplied(true);
  };

  return (
    <div className="space-y-3 pt-1">
      <p className="text-xs text-muted-foreground">
        KI plant eine vollständige Woche mit Frühstück, Mittag, Abendessen und Snack.
        Beschreibe optional eure Vorlieben oder Einschränkungen.
      </p>
      <Textarea
        placeholder="z.B. Wir mögen kein Fisch, vegetarisch bevorzugt, Kinder mögen keine scharfen Gerichte..."
        value={prefs}
        onChange={(e) => setPrefs(e.target.value)}
        className="resize-none text-sm min-h-[70px]"
      />
      <Button onClick={generate} disabled={loading} className="w-full gap-2 bg-violet-500 hover:bg-violet-600">
        {loading ? <><Loader2 className="h-4 w-4 animate-spin" />Plane Woche...</> : <><Calendar className="h-4 w-4" />Woche planen</>}
      </Button>

      {error && <p className="text-xs text-destructive">{error}</p>}

      {plan && !loading && (
        <div className="space-y-2 animate-fade-in">
          <div className="max-h-80 overflow-y-auto space-y-2 pr-1">
            {plan.map((day) => {
              // Sum up daily nutrition
              const dayNutrition = [
                day.nutritionBreakfast,
                day.nutritionLunch,
                day.nutritionDinner,
                day.nutritionSnack,
              ].filter(Boolean).reduce(
                (acc, n) => ({
                  kcal:    acc.kcal    + (n?.kcal    ?? 0),
                  protein: acc.protein + (n?.protein ?? 0),
                  carbs:   acc.carbs   + (n?.carbs   ?? 0),
                  fat:     acc.fat     + (n?.fat     ?? 0),
                }),
                { kcal: 0, protein: 0, carbs: 0, fat: 0 }
              );
              const hasNutrition = dayNutrition.kcal > 0;

              return (
                <div key={day.date} className="p-3 rounded-xl bg-white/70 dark:bg-white/5 border space-y-1.5">
                  <p className="text-xs font-bold text-violet-600 dark:text-violet-400 uppercase tracking-wide">{day.day}</p>
                  {day.breakfast && <p className="text-xs text-foreground">🍳 {day.breakfast}</p>}
                  {day.lunch     && <p className="text-xs text-foreground">🥗 {day.lunch}</p>}
                  {day.dinner    && <p className="text-xs text-foreground">🍽️ {day.dinner}</p>}
                  {day.snack     && <p className="text-xs text-muted-foreground">🍎 {day.snack}</p>}
                  {hasNutrition && (
                    <div className="flex gap-2 pt-1 flex-wrap">
                      <span className="text-[0.6rem] px-1.5 py-0.5 rounded bg-orange-100 dark:bg-orange-900/30 text-orange-600 dark:text-orange-400 font-medium">
                        {dayNutrition.kcal} kcal
                      </span>
                      <span className="text-[0.6rem] px-1.5 py-0.5 rounded bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400">
                        {dayNutrition.protein}g Protein
                      </span>
                      <span className="text-[0.6rem] px-1.5 py-0.5 rounded bg-yellow-100 dark:bg-yellow-900/30 text-yellow-600 dark:text-yellow-400">
                        {dayNutrition.carbs}g Carbs
                      </span>
                      <span className="text-[0.6rem] px-1.5 py-0.5 rounded bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400">
                        {dayNutrition.fat}g Fett
                      </span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
          <Button
            onClick={applyPlan}
            disabled={applied}
            className={cn("w-full gap-2", applied && "bg-green-500 hover:bg-green-500")}
          >
            {applied ? <><Check className="h-4 w-4" />Übernommen!</> : <><Plus className="h-4 w-4" />In Kalender übernehmen</>}
          </Button>
        </div>
      )}
    </div>
  );
}

// ── 2. Resteverwertung ────────────────────────────────────────────────────────

function ResteFeature({ onAddShoppingItems }: Pick<MealAIPanelProps, "onAddShoppingItems">) {
  const [input, setInput]     = useState("");
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<ResteSuggestion[] | null>(null);
  const [added, setAdded]     = useState<string[]>([]);
  const [error, setError]     = useState<string | null>(null);

  const generate = async () => {
    if (!input.trim()) return;
    setLoading(true); setError(null); setResults(null); setAdded([]);
    try {
      const text = await callClaude(`
Ich habe folgende Zutaten im Kühlschrank/Vorrat: ${input}

Schlage 3 leckere Gerichte vor die ich damit kochen kann.
Antworte NUR mit diesem JSON-Array (kein Markdown):
[
  {
    "title": "Gerichtsname",
    "usedIngredients": ["Zutat1", "Zutat2"],
    "missingIngredients": ["Fehlendes1"],
    "steps": ["Schritt 1...", "Schritt 2..."],
    "duration": "30 Min"
  }
]
Auf Deutsch. Maximal 3 Vorschläge.`, 1500);
      setResults(JSON.parse(text));
    } catch {
      setError("Vorschläge konnten nicht erstellt werden.");
    } finally {
      setLoading(false);
    }
  };

  const addMissing = (suggestion: ResteSuggestion) => {
    if (!onAddShoppingItems || suggestion.missingIngredients.length === 0) return;
    onAddShoppingItems(suggestion.missingIngredients.map((name) => ({
      id: generateUUID(), name, completed: false,
    })));
    setAdded((a) => [...a, suggestion.title]);
  };

  return (
    <div className="space-y-3 pt-1">
      <p className="text-xs text-muted-foreground">
        Gib ein was du noch hast — KI schlägt Gerichte vor die genau diese Zutaten verwenden.
      </p>
      <Textarea
        placeholder="z.B. Hähnchen, Paprika, Zwiebeln, Tomaten, Reis, Knoblauch..."
        value={input}
        onChange={(e) => setInput(e.target.value)}
        className="resize-none text-sm min-h-[70px]"
      />
      <Button onClick={generate} disabled={loading || !input.trim()} className="w-full gap-2 bg-violet-500 hover:bg-violet-600">
        {loading ? <><Loader2 className="h-4 w-4 animate-spin" />Suche Rezepte...</> : <><Refrigerator className="h-4 w-4" />Rezepte finden</>}
      </Button>

      {error && <p className="text-xs text-destructive">{error}</p>}

      {results && !loading && (
        <div className="space-y-3 animate-fade-in">
          {results.map((s) => (
            <div key={s.title} className="p-3 rounded-xl bg-white/70 dark:bg-white/5 border space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-sm font-semibold text-foreground">{s.title}</p>
                  <p className="text-xs text-muted-foreground">⏱ {s.duration}</p>
                </div>
              </div>
              <div className="flex flex-wrap gap-1">
                {s.usedIngredients.map((i) => (
                  <span key={i} className="text-xs bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 px-2 py-0.5 rounded-full">{i}</span>
                ))}
                {s.missingIngredients.map((i) => (
                  <span key={i} className="text-xs bg-orange-100 dark:bg-orange-900/30 text-orange-700 dark:text-orange-400 px-2 py-0.5 rounded-full">+{i}</span>
                ))}
              </div>
              <details className="text-xs text-muted-foreground">
                <summary className="cursor-pointer hover:text-foreground">Zubereitung anzeigen</summary>
                <ol className="mt-2 space-y-1 list-decimal list-inside">
                  {s.steps.map((step, i) => <li key={i}>{step}</li>)}
                </ol>
              </details>
              {s.missingIngredients.length > 0 && onAddShoppingItems && (
                <Button
                  size="sm"
                  variant="outline"
                  disabled={added.includes(s.title)}
                  onClick={() => addMissing(s)}
                  className="w-full text-xs gap-1"
                >
                  {added.includes(s.title)
                    ? <><Check className="h-3 w-3" />Zur Liste hinzugefügt</>
                    : <><Plus className="h-3 w-3" />Fehlende Zutaten auf Liste</>
                  }
                </Button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ── 3. Ernährungsanalyse ──────────────────────────────────────────────────────

function AnalyseFeature({ meals, members }: Pick<MealAIPanelProps, "meals" | "members">) {
  const [loading, setLoading]   = useState(false);
  const [insight, setInsight]   = useState<NutritionInsight | null>(null);
  const [error, setError]       = useState<string | null>(null);

  const analyse = async () => {
    if (meals.length < 5) {
      setError("Mindestens 5 Mahlzeiten nötig für eine aussagekräftige Analyse.");
      return;
    }
    setLoading(true); setError(null); setInsight(null);

    // Build meal summary for the last 4 weeks
    const recent = meals
      .filter((m) => {
        const d = new Date(m.date);
        const diff = (Date.now() - d.getTime()) / 86400000;
        return diff >= 0 && diff <= 28;
      })
      .map((m) => `${format(new Date(m.date), "EEE dd.MM", { locale: de })} ${m.mealType}: ${m.title}`)
      .join("\n");

    try {
      const text = await callClaude(`
Analysiere folgende Mahlzeiten einer Familie (${members?.map(m => m.name).join(", ") || "Familie"}) der letzten Wochen:

${recent || "Keine Mahlzeiten vorhanden"}

Gib eine Ernährungsanalyse auf Deutsch. Antworte NUR mit diesem JSON (kein Markdown):
{
  "score": 7,
  "summary": "Kurze Gesamtbewertung in 1-2 Sätzen",
  "positives": ["Positiver Aspekt 1", "Positiver Aspekt 2", "Positiver Aspekt 3"],
  "improvements": ["Verbesserung 1", "Verbesserung 2"],
  "tips": ["Konkreter Tipp 1", "Konkreter Tipp 2", "Konkreter Tipp 3"]
}
Score von 1-10 (10 = sehr ausgewogen). Sei konkret und hilfreich, nicht zu streng.`, 1000);

      setInsight(JSON.parse(text));
    } catch {
      setError("Analyse konnte nicht durchgeführt werden.");
    } finally {
      setLoading(false);
    }
  };

  const scoreColor = insight
    ? insight.score >= 8 ? "text-green-500"
    : insight.score >= 6 ? "text-yellow-500"
    : "text-red-500"
    : "";

  const scoreEmoji = insight
    ? insight.score >= 8 ? "🥗" : insight.score >= 6 ? "🍽️" : "⚠️"
    : "";

  return (
    <div className="space-y-3 pt-1">
      <p className="text-xs text-muted-foreground">
        KI analysiert eure Mahlzeiten der letzten 4 Wochen und gibt Tipps für eine ausgewogenere Ernährung.
      </p>
      <Button onClick={analyse} disabled={loading} className="w-full gap-2 bg-violet-500 hover:bg-violet-600">
        {loading ? <><Loader2 className="h-4 w-4 animate-spin" />Analysiere...</> : <><BarChart3 className="h-4 w-4" />Ernährung analysieren</>}
      </Button>

      {error && <p className="text-xs text-destructive">{error}</p>}

      {insight && !loading && (
        <div className="space-y-3 animate-fade-in">
          {/* Score */}
          <div className="flex items-center gap-4 p-4 rounded-xl bg-white/70 dark:bg-white/5 border">
            <div className="text-center">
              <p className="text-4xl font-bold">{scoreEmoji}</p>
              <p className={cn("text-2xl font-bold", scoreColor)}>{insight.score}/10</p>
              <p className="text-xs text-muted-foreground">Score</p>
            </div>
            <p className="text-sm text-foreground flex-1 leading-relaxed">{insight.summary}</p>
          </div>

          {/* Positives */}
          <div className="p-3 rounded-xl bg-green-50 dark:bg-green-950/20 border border-green-200 dark:border-green-800 space-y-1.5">
            <p className="text-xs font-semibold text-green-700 dark:text-green-400 uppercase tracking-wide">✅ Das macht ihr gut</p>
            {insight.positives.map((p, i) => (
              <p key={i} className="text-xs text-foreground flex gap-2"><span>•</span>{p}</p>
            ))}
          </div>

          {/* Improvements */}
          <div className="p-3 rounded-xl bg-orange-50 dark:bg-orange-950/20 border border-orange-200 dark:border-orange-800 space-y-1.5">
            <p className="text-xs font-semibold text-orange-700 dark:text-orange-400 uppercase tracking-wide">📈 Verbesserungspotenzial</p>
            {insight.improvements.map((p, i) => (
              <p key={i} className="text-xs text-foreground flex gap-2"><span>•</span>{p}</p>
            ))}
          </div>

          {/* Tips */}
          <div className="p-3 rounded-xl bg-blue-50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-800 space-y-1.5">
            <p className="text-xs font-semibold text-blue-700 dark:text-blue-400 uppercase tracking-wide">💡 Konkrete Tipps</p>
            {insight.tips.map((t, i) => (
              <p key={i} className="text-xs text-foreground flex gap-2"><span>{i + 1}.</span>{t}</p>
            ))}
          </div>

          <p className="text-[0.6rem] text-muted-foreground text-center">
            Basiert auf {meals.filter(m => {
              const diff = (Date.now() - new Date(m.date).getTime()) / 86400000;
              return diff >= 0 && diff <= 28;
            }).length} Mahlzeiten der letzten 4 Wochen
          </p>
        </div>
      )}
    </div>
  );
}
