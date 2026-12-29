/**
 * Three helpers for the meal plan, all answered by Claude through the proxy:
 * plan a week, cook from leftovers, look at the balance of the last weeks.
 */
import { useState, type ReactNode } from "react";
import { addDays, format, startOfWeek } from "date-fns";
import { de } from "date-fns/locale";
import { CalendarDays, Loader2, Plus, Refrigerator, Salad } from "lucide-react";
import { toast } from "sonner";
import type { FamilyMember, MealPlan, MealType, Updater } from "@/types/planner";
import { messageOf } from "@/lib/api";
import { askClaude } from "@/lib/claude";
import { toLocalDate } from "@/lib/eventUtils";
import { generateUUID } from "@/lib/uuid";
import type { NewItem } from "@/hooks/useShoppingActions";
import { useWall } from "@/lib/wall";
import { Button } from "@/components/ui/button";
import { Dialog, DialogBody, DialogContent } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Field, Section } from "./parts";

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

interface HelperProps {
  meals: MealPlan[]; setMeals: Updater<MealPlan[]>; members: FamilyMember[];
  onAddShopping: (items: NewItem[]) => void; onDone: () => void; familyId: string | null;
}

const HELPERS = [
  { id: "week", label: "Woche planen", icon: CalendarDays },
  { id: "leftovers", label: "Reste verwerten", icon: Refrigerator },
  { id: "balance", label: "Ernährung auswerten", icon: Salad },
] as const;
type HelperId = (typeof HELPERS)[number]["id"];

export function MealHelpers(props: Omit<HelperProps, "onDone">) {
  const [active, setActive] = useState<HelperId>("week");
  const [open, setOpen] = useState(false);
  const all = { ...props, onDone: () => setOpen(false) };
  // The evaluation is nothing for everybody who walks past
  const wall = useWall();
  const helpers = wall ? HELPERS.filter((h) => h.id !== "balance") : HELPERS;
  return (
    <>
      <Section title="KI-Küchenhilfe" className="mb-4">
        <div className="grid auto-cols-fr grid-flow-col gap-2">
          {helpers.map(({ id, label, icon: Icon }) => (
            <button
              key={id} type="button" onClick={() => { setActive(id); setOpen(true); }}
              className="flex min-h-20 flex-col items-start justify-between gap-2 rounded-lg border p-3 text-left text-sm leading-snug transition-colors hover:bg-muted lg:min-h-0 lg:flex-row lg:items-center lg:justify-start"
            >
              <Icon className="!size-5 text-primary" />{label}
            </button>
          ))}
        </div>
      </Section>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent title={HELPERS.find((h) => h.id === active)!.label}>
          <DialogBody className="pb-[max(20px,env(safe-area-inset-bottom))]">
            {active === "week" && <WeekPlanner {...all} />}
            {active === "leftovers" && <Leftovers {...all} />}
            {active === "balance" && <Balance {...all} />}
          </DialogBody>
        </DialogContent>
      </Dialog>
    </>
  );
}

export function Ask({ loading, busy, disabled, onClick, children }: {
  loading: boolean; busy: string; disabled?: boolean; onClick: () => void; children: ReactNode;
}) {
  return (
    <Button className="w-full" disabled={loading || disabled} onClick={onClick}>
      {loading ? <><Loader2 className="animate-spin" />{busy}</> : children}
    </Button>
  );
}

function WeekPlanner({ meals, setMeals, members, onDone, familyId }: HelperProps) {
  const [prefs, setPrefs]     = useState("");
  const [loading, setLoading] = useState(false);
  const [plan, setPlan]       = useState<WeekPlan[] | null>(null);
  const [error, setError]     = useState<string | null>(null);

  const weekStart = startOfWeek(new Date(), { weekStartsOn: 1 });
  const days = Array.from({ length: 7 }, (_, i) => ({
    label: format(addDays(weekStart, i), "EEEE", { locale: de }),
    date:  format(addDays(weekStart, i), "yyyy-MM-dd"),
  }));

  const generate = async () => {
    setLoading(true); setError(null); setPlan(null);
    try {
      const memberNames = members.map((m) => m.name).join(", ") || "Familie";
      const hasKids = members.some((m) => m.isChild);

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
      const shuffled = [...cuisines].sort(() => Math.random() - 0.5).slice(0, 4);

      // Current season
      const month = new Date().getMonth();
      const season = month >= 2 && month <= 4 ? "Frühling" :
                     month >= 5 && month <= 7 ? "Sommer" :
                     month >= 8 && month <= 10 ? "Herbst" : "Winter";

      const answer = await askClaude<WeekPlan[]>(familyId, `Du bist ein kreativer Familienkoch. Erstelle einen abwechslungsreichen Wochenplan für: ${memberNames}.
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
- Snack kann null sein`);

      setPlan(answer);
    } catch (e) {
      setError(messageOf(e));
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
        const date = toLocalDate(day.date);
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

    setMeals((prev) => [...prev, ...newMeals]);
    toast(`${newMeals.length} Mahlzeiten übernommen`);
    onDone();
  };

  return (
    <>
      <Field label="Vorlieben und Einschränkungen" hint="Schon geplante Mahlzeiten bleiben stehen">
        {(id) => <Textarea id={id} value={prefs} onChange={(e) => setPrefs(e.target.value)} placeholder="Kein Fisch, die Kinder mögen nichts Scharfes" />}
      </Field>
      <Ask loading={loading} busy="Plan wird erstellt" onClick={generate}>{plan ? "Neu vorschlagen" : "Vorschlagen"}</Ask>
      {error && <p className="text-destructive">{error}</p>}
      {plan && !loading && (
        <>
          <ul className="divide-y">
            {plan.map((day) => {
              const kcal = [day.nutritionBreakfast, day.nutritionLunch, day.nutritionDinner, day.nutritionSnack]
                .reduce((sum, n) => sum + (n?.kcal ?? 0), 0);
              return (
                <li key={day.date} className="space-y-1 py-3">
                  <div className="flex items-baseline justify-between">
                    <span className="font-medium">{day.day}</span>
                    {kcal > 0 && <span className="text-sm tabular-nums text-muted-foreground">etwa {kcal} kcal</span>}
                  </div>
                  {[["Früh", day.breakfast], ["Mittag", day.lunch], ["Abend", day.dinner], ["Snack", day.snack]].map(([label, title]) => title && (
                    <p key={label} className="grid grid-cols-[56px_1fr]"><span className="text-muted-foreground">{label}</span>{title}</p>
                  ))}
                </li>
              );
            })}
          </ul>
          <Button className="w-full" onClick={applyPlan}>In den Essensplan übernehmen</Button>
        </>
      )}
    </>
  );
}

function Leftovers({ onAddShopping, familyId }: HelperProps) {
  const [input, setInput]     = useState("");
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<ResteSuggestion[] | null>(null);
  const [added, setAdded]     = useState<string[]>([]);
  const [error, setError]     = useState<string | null>(null);

  const generate = async () => {
    if (!input.trim()) return;
    setLoading(true); setError(null); setResults(null); setAdded([]);
    try {
      const answer = await askClaude<ResteSuggestion[]>(familyId, `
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
Auf Deutsch. Maximal 3 Vorschläge.`);
      setResults(answer);
    } catch (e) {
      setError(messageOf(e));
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Field label="Was ist noch da?">
        {(id) => <Textarea id={id} value={input} onChange={(e) => setInput(e.target.value)} placeholder="Hähnchen, Paprika, Reis, zwei Zwiebeln" />}
      </Field>
      <Ask loading={loading} busy="Rezepte werden gesucht" disabled={!input.trim()} onClick={generate}>Rezepte finden</Ask>
      {error && <p className="text-destructive">{error}</p>}
      {results && !loading && (
        <ul className="divide-y">
          {results.map((s) => (
            <li key={s.title} className="space-y-2 py-4">
              <div className="flex items-baseline justify-between gap-3">
                <span className="font-medium">{s.title}</span>
                <span className="shrink-0 text-sm text-muted-foreground">{s.duration}</span>
              </div>
              <p className="text-soft">{s.usedIngredients.join(", ")}</p>
              {s.missingIngredients.length > 0 && <p className="text-soft">Fehlt noch: {s.missingIngredients.join(", ")}</p>}
              <details>
                <summary className="cursor-pointer py-1 text-primary">Zubereitung</summary>
                <ol className="list-decimal space-y-1 pl-5 pt-1">{s.steps.map((step, i) => <li key={i}>{step}</li>)}</ol>
              </details>
              {s.missingIngredients.length > 0 && (
                <Button
                  variant="outline" size="sm" disabled={added.includes(s.title)}
                  onClick={() => { onAddShopping(s.missingIngredients.map((name) => ({ name }))); setAdded((a) => [...a, s.title]); }}
                >
                  {added.includes(s.title) ? "Steht auf der Liste" : <><Plus />Fehlendes auf die Einkaufsliste</>}
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

function Balance({ meals, members, familyId }: HelperProps) {
  const [loading, setLoading] = useState(false);
  const [insight, setInsight] = useState<NutritionInsight | null>(null);
  const [error, setError]     = useState<string | null>(null);

  const analyse = async () => {
    if (meals.length < 5) {
      setError("Für eine Auswertung braucht es mindestens 5 geplante Mahlzeiten");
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
      const answer = await askClaude<NutritionInsight>(familyId, `
Analysiere folgende Mahlzeiten einer Familie (${members.map(m => m.name).join(", ") || "Familie"}) der letzten Wochen:

${recent || "Keine Mahlzeiten vorhanden"}

Gib eine Ernährungsanalyse auf Deutsch. Antworte NUR mit diesem JSON (kein Markdown):
{
  "score": 7,
  "summary": "Kurze Gesamtbewertung in 1-2 Sätzen",
  "positives": ["Positiver Aspekt 1", "Positiver Aspekt 2", "Positiver Aspekt 3"],
  "improvements": ["Verbesserung 1", "Verbesserung 2"],
  "tips": ["Konkreter Tipp 1", "Konkreter Tipp 2", "Konkreter Tipp 3"]
}
Score von 1-10 (10 = sehr ausgewogen). Sei konkret und hilfreich, nicht zu streng.`);

      setInsight(answer);
    } catch (e) {
      setError(messageOf(e));
    } finally {
      setLoading(false);
    }
  };

  const lists = insight && [
    { title: "Das klappt gut", items: insight.positives },
    { title: "Da geht noch was", items: insight.improvements },
    { title: "Zum Ausprobieren", items: insight.tips },
  ];

  return (
    <>
      <p className="text-soft">Schaut auf die Mahlzeiten der letzten vier Wochen und wie ausgewogen sie waren.</p>
      <Ask loading={loading} busy="Mahlzeiten werden ausgewertet" onClick={analyse}>Auswerten</Ask>
      {error && <p className="text-destructive">{error}</p>}
      {insight && lists && !loading && (
        <div className="space-y-5">
          <div className="flex items-center gap-4">
            <p className="shrink-0"><span className="text-4xl font-medium tabular-nums">{insight.score}</span><span className="text-muted-foreground"> von 10</span></p>
            <p className="text-soft">{insight.summary}</p>
          </div>
          {lists.map((l) => (
            <div key={l.title}>
              <h3 className="mb-1">{l.title}</h3>
              <ul className="list-disc space-y-1 pl-5 text-soft marker:text-muted-foreground">{l.items.map((t, i) => <li key={i}>{t}</li>)}</ul>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
