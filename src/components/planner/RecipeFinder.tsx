/** Finds a recipe with Claude and hands it to the meal that is being edited. */
import { useState } from "react";
import { ChevronDown } from "lucide-react";
import type { MealIngredient, MealNutrition } from "@/types/planner";
import { parseAmount } from "@/lib/bringMerge";
import { messageOf } from "@/lib/api";
import { askClaude } from "@/lib/claude";
import { cn } from "@/lib/utils";
import { generateUUID } from "@/lib/uuid";
import type { NewItem } from "@/hooks/useShoppingActions";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Ask } from "./MealHelpers";

interface RecipeResult {
  title:       string;
  servings:    number;
  prepTime:    string;
  cookTime:    string;
  rating?:     string;
  ingredients: { name: string; quantity: string }[];
  steps:       string[];
  tips?:       string;
  nutrition:   { kcal: number; protein: number; carbs: number; fat: number; fiber: number };
}

interface RecipeFinderProps {
  onApply: (recipe: { title: string; notes: string; ingredients: MealIngredient[]; nutrition?: MealNutrition }) => void;
  onAddShopping: (items: NewItem[]) => void;
  familyId: string | null;
  currentServings?: number;
}

export function RecipeFinder({ onApply, onAddShopping, familyId, currentServings = 4 }: RecipeFinderProps) {
  const [open,    setOpen]    = useState(false);
  const [prompt,  setPrompt]  = useState("");
  const [loading, setLoading] = useState(false);
  const [recipe,  setRecipe]  = useState<RecipeResult | null>(null);
  const [error,   setError]   = useState<string | null>(null);
  const [addedToList, setAddedToList] = useState(false);

  const generateRecipe = async () => {
    if (!prompt.trim()) return;
    setLoading(true);
    setError(null);
    setRecipe(null);
    setAddedToList(false);

    try {
      const recipePrompt = `Suche nach dem besten und am höchsten bewerteten Rezept für: "${prompt}"

Suche im Web nach populären, gut bewerteten Rezepten auf bekannten Koch-Websites (Chefkoch, Kitchen Stories, AllRecipes, BBC Good Food etc.).
Für ${currentServings} Personen.

Wähle das Rezept das:
- Die besten Bewertungen hat (4+ Sterne, viele Bewertungen)
- Bewährt und zuverlässig ist
- Guten Geschmack und Abwechslung bietet

Antworte NUR mit einem JSON-Objekt (kein Markdown, keine Erklärung außerhalb):
{
  "title": "Vollständiger Gerichtsname",
  "servings": ${currentServings},
  "prepTime": "15 Min",
  "cookTime": "30 Min",
  "rating": "4.8/5 (Chefkoch, 2.400 Bewertungen)",
  "ingredients": [
    { "name": "Zutat", "quantity": "200g" }
  ],
  "steps": [
    "Schritt 1: ...",
    "Schritt 2: ..."
  ],
  "tips": "Optionaler Tipp basierend auf Nutzerfeedback (oder null)",
  "nutrition": {
    "kcal": 520,
    "protein": 28,
    "carbs": 45,
    "fat": 18,
    "fiber": 6
  }
}

- Alle Mengenangaben für ${currentServings} Personen
- Schritte detailliert und klar
- Auf Deutsch
- nutrition = realistische Nährwerte PRO PORTION
- rating = nur eine Bewertung, die du bei der Suche wirklich gefunden hast (sonst weglassen)
- Bei veganen/vegetarischen Gerichten keine tierischen Produkte`;

      setRecipe(await askClaude<RecipeResult>(familyId, recipePrompt, true));
    } catch (err) {
      console.error("[RecipeAI] error:", err);
      setError(messageOf(err));
    } finally {
      setLoading(false);
    }
  };

  const apply = () => {
    if (!recipe) return;
    onApply({
      title: recipe.title,
      notes: [
        `Vorbereitung ${recipe.prepTime}, Kochen ${recipe.cookTime}, ${recipe.servings} Portionen`,
        "",
        ...recipe.steps.map((step, i) => `${i + 1}. ${step}`),
        ...(recipe.tips ? ["", `Tipp: ${recipe.tips}`] : []),
      ].join("\n"),
      ingredients: recipe.ingredients.map((ing) => ({ id: generateUUID(), name: ing.name, quantity: ing.quantity })),
      nutrition: recipe.nutrition,
    });
    setOpen(false);
    setRecipe(null);
  };

  return (
    <div className="rounded-lg border">
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="flex h-11 w-full items-center justify-between px-3 text-sm font-medium">
        Rezept mit KI finden
        <ChevronDown className={cn("!size-4 text-muted-foreground transition-transform", open && "rotate-180")} />
      </button>
      {open && (
        <div className="space-y-4 px-3 pb-3">
          <Textarea aria-label="Welches Gericht?" placeholder="Schnelles Curry mit Kokosmilch, nicht scharf" value={prompt} onChange={(e) => setPrompt(e.target.value)} />
          <Ask loading={loading} busy="Rezept wird gesucht" disabled={!prompt.trim()} onClick={generateRecipe}>Suchen</Ask>
          {error && <p className="text-destructive">{error}</p>}
          {recipe && !loading && (
            <div className="space-y-4">
              <div>
                <h3 className="text-base">{recipe.title}</h3>
                <p className="text-sm text-muted-foreground">
                  {recipe.prepTime} Vorbereitung, {recipe.cookTime} Kochen, {recipe.servings} Portionen
                </p>
                {recipe.rating && <p className="text-sm text-muted-foreground">Bewertung laut KI: {recipe.rating}</p>}
              </div>
              {recipe.nutrition && <Nutrition value={recipe.nutrition} />}
              <ul className="divide-y">
                {recipe.ingredients.map((ing, i) => (
                  <li key={i} className="flex justify-between gap-4 py-1.5"><span>{ing.name}</span><span className="text-muted-foreground">{ing.quantity}</span></li>
                ))}
              </ul>
              <ol className="list-decimal space-y-2 pl-5 text-soft">{recipe.steps.map((s, i) => <li key={i}>{s}</li>)}</ol>
              {recipe.tips && <p className="text-soft">Tipp: {recipe.tips}</p>}
              <div className="flex flex-wrap gap-2">
                <Button onClick={apply}>Übernehmen</Button>
                <Button variant="outline" disabled={addedToList} onClick={() => {
                  onAddShopping(recipe.ingredients.map((ing) => ({ name: ing.name, ...parseAmount(ing.quantity ?? "") })));
                  setAddedToList(true);
                }}>{addedToList ? "Steht auf der Liste" : "Zutaten auf die Liste"}</Button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function Nutrition({ value }: { value: MealNutrition }) {
  const parts = [
    ["kcal", value.kcal, ""], ["Eiweiß", value.protein, " g"], ["Kohlenhydrate", value.carbs, " g"], ["Fett", value.fat, " g"],
  ] as const;
  return (
    <dl className="grid grid-cols-4 gap-2 rounded-lg bg-muted p-3 text-center" aria-label="Nährwerte pro Portion, geschätzt">
      {parts.map(([label, n, unit]) => (
        <div key={label} className="flex min-w-0 flex-col-reverse">
          <dt className="truncate text-xs text-muted-foreground">{label}</dt>
          <dd className="font-medium tabular-nums">{n}{unit}</dd>
        </div>
      ))}
    </dl>
  );
}
