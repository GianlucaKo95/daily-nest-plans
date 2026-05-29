/**
 * RecipeAI
 *
 * AI-powered recipe generator using Claude API.
 * User describes a dish → Claude generates full recipe with:
 *   - Ingredients (added to MealPlan)
 *   - Step-by-step instructions (saved as notes)
 *   - Shopping list items (optional: add to shopping list)
 *
 * Embedded in MealEditDialog as a collapsible section.
 */

import { useState } from "react";
import { Sparkles, ChevronDown, ChevronUp, Loader2, ShoppingCart, Check, UtensilsCrossed } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { MealIngredient, ShoppingItem } from "@/types/planner";
import { generateUUID } from "@/lib/uuid";

interface RecipeResult {
  title:       string;
  servings:    number;
  prepTime:    string;
  cookTime:    string;
  ingredients: { name: string; quantity: string }[];
  steps:       string[];
  tips?:       string;
}

interface RecipeAIProps {
  onApply: (data: {
    title:       string;
    notes:       string;
    ingredients: MealIngredient[];
  }) => void;
  onAddToShoppingList?: (items: ShoppingItem[]) => void;
  currentServings?: number;
}

export function RecipeAI({ onApply, onAddToShoppingList, currentServings = 4 }: RecipeAIProps) {
  const [open,    setOpen]    = useState(false);
  const [prompt,  setPrompt]  = useState("");
  const [loading, setLoading] = useState(false);
  const [recipe,  setRecipe]  = useState<RecipeResult | null>(null);
  const [error,   setError]   = useState<string | null>(null);
  const [applied, setApplied] = useState(false);
  const [addedToList, setAddedToList] = useState(false);

  const generateRecipe = async () => {
    if (!prompt.trim()) return;
    setLoading(true);
    setError(null);
    setRecipe(null);
    setApplied(false);
    setAddedToList(false);

    try {
      const response = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model:      "claude-sonnet-4-20250514",
          max_tokens: 1500,
          messages: [{
            role: "user",
            content: `Erstelle ein detailliertes Rezept für: "${prompt}"

Für ${currentServings} Personen.

Antworte NUR mit einem JSON-Objekt (kein Markdown, keine Erklärung außerhalb):
{
  "title": "Vollständiger Gerichtsname",
  "servings": ${currentServings},
  "prepTime": "15 Min",
  "cookTime": "30 Min",
  "ingredients": [
    { "name": "Zutat", "quantity": "200g" }
  ],
  "steps": [
    "Schritt 1: ...",
    "Schritt 2: ..."
  ],
  "tips": "Optionaler Tipp (oder null)"
}

Wichtig:
- Alle Mengenangaben für ${currentServings} Personen
- Schritte detailliert und klar formuliert
- Auf Deutsch
- Bei veganen/vegetarischen Gerichten alle tierischen Produkte weglassen`
          }],
        }),
      });

      const data  = await response.json();
      const text  = data.content?.[0]?.text ?? "";
      const clean = text.replace(/```json|```/g, "").trim();
      const parsed: RecipeResult = JSON.parse(clean);
      setRecipe(parsed);
    } catch (err) {
      console.error("[RecipeAI] error:", err);
      setError("Rezept konnte nicht generiert werden. Bitte versuche es erneut.");
    } finally {
      setLoading(false);
    }
  };

  const handleApply = () => {
    if (!recipe) return;

    // Format recipe as notes
    const notes = [
      `⏱ Vorbereitung: ${recipe.prepTime} | Kochen: ${recipe.cookTime} | Portionen: ${recipe.servings}`,
      "",
      "📋 ZUBEREITUNG:",
      ...recipe.steps.map((step, i) => `${i + 1}. ${step}`),
      ...(recipe.tips ? ["", `💡 Tipp: ${recipe.tips}`] : []),
    ].join("\n");

    const ingredients: MealIngredient[] = recipe.ingredients.map((ing) => ({
      id:       generateUUID(),
      name:     ing.name,
      quantity: ing.quantity,
    }));

    onApply({ title: recipe.title, notes, ingredients });
    setApplied(true);
  };

  const handleAddToShoppingList = () => {
    if (!recipe || !onAddToShoppingList) return;
    const items: ShoppingItem[] = recipe.ingredients.map((ing) => ({
      id:        generateUUID(),
      name:      `${ing.name}${ing.quantity ? ` (${ing.quantity})` : ""}`,
      completed: false,
    }));
    onAddToShoppingList(items);
    setAddedToList(true);
  };

  return (
    <div className="rounded-xl border border-violet-200 dark:border-violet-800 overflow-hidden">
      {/* Toggle header */}
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between px-4 py-3 bg-gradient-to-r from-violet-50 to-indigo-50 dark:from-violet-950/30 dark:to-indigo-950/30"
      >
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-violet-500" />
          <span className="text-sm font-semibold text-violet-700 dark:text-violet-300">
            KI-Rezept generieren
          </span>
        </div>
        {open
          ? <ChevronUp   className="h-4 w-4 text-violet-400" />
          : <ChevronDown className="h-4 w-4 text-violet-400" />
        }
      </button>

      {open && (
        <div className="p-4 space-y-4 bg-white/50 dark:bg-black/10">
          {/* Input */}
          <div className="space-y-2">
            <Textarea
              placeholder='z.B. "Spaghetti Bolognese vegan" oder "Schnelles Hühnchen-Curry mit Kokosmilch, nicht zu scharf"'
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              className="resize-none text-sm min-h-[80px]"
              onKeyDown={(e) => {
                if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) generateRecipe();
              }}
            />
            <Button
              type="button"
              onClick={generateRecipe}
              disabled={loading || !prompt.trim()}
              className="w-full gap-2 bg-violet-500 hover:bg-violet-600"
            >
              {loading
                ? <><Loader2 className="h-4 w-4 animate-spin" /> Rezept wird erstellt...</>
                : <><Sparkles className="h-4 w-4" /> Rezept generieren</>
              }
            </Button>
          </div>

          {error && (
            <p className="text-sm text-destructive">{error}</p>
          )}

          {/* Recipe result */}
          {recipe && (
            <div className="space-y-4 animate-fade-in">
              {/* Header */}
              <div className="p-3 rounded-xl bg-violet-50 dark:bg-violet-950/30 border border-violet-100 dark:border-violet-900">
                <h3 className="font-bold text-foreground text-base">{recipe.title}</h3>
                <p className="text-xs text-muted-foreground mt-1">
                  ⏱ Vorbereitung: {recipe.prepTime} · Kochen: {recipe.cookTime} · {recipe.servings} Portionen
                </p>
              </div>

              {/* Ingredients */}
              <div>
                <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">
                  Zutaten ({recipe.ingredients.length})
                </h4>
                <div className="space-y-1">
                  {recipe.ingredients.map((ing, i) => (
                    <div key={i} className="flex items-center justify-between text-sm py-1 border-b border-dashed border-muted last:border-0">
                      <span className="text-foreground">{ing.name}</span>
                      <span className="text-muted-foreground font-medium">{ing.quantity}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Steps preview (collapsed) */}
              <div>
                <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">
                  Zubereitung ({recipe.steps.length} Schritte)
                </h4>
                <div className="space-y-1.5 max-h-40 overflow-y-auto">
                  {recipe.steps.map((step, i) => (
                    <div key={i} className="flex gap-2 text-sm">
                      <span className="shrink-0 h-5 w-5 rounded-full bg-violet-100 dark:bg-violet-900/40 text-violet-600 dark:text-violet-400 text-xs flex items-center justify-center font-bold">
                        {i + 1}
                      </span>
                      <span className="text-muted-foreground leading-snug">{step}</span>
                    </div>
                  ))}
                </div>
                {recipe.tips && (
                  <p className="text-xs text-amber-600 dark:text-amber-400 mt-2 flex gap-1">
                    <span>💡</span><span>{recipe.tips}</span>
                  </p>
                )}
              </div>

              {/* Action buttons */}
              <div className="flex flex-col gap-2 pt-2">
                <Button
                  type="button"
                  onClick={handleApply}
                  disabled={applied}
                  className={cn("w-full gap-2", applied && "bg-green-500 hover:bg-green-500")}
                >
                  {applied
                    ? <><Check className="h-4 w-4" /> Rezept übernommen!</>
                    : <><UtensilsCrossed className="h-4 w-4" /> Rezept übernehmen</>
                  }
                </Button>
                {onAddToShoppingList && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleAddToShoppingList}
                    disabled={addedToList}
                    className={cn("w-full gap-2", addedToList && "border-green-500 text-green-500")}
                  >
                    {addedToList
                      ? <><Check className="h-4 w-4" /> Zur Einkaufsliste hinzugefügt!</>
                      : <><ShoppingCart className="h-4 w-4" /> Zutaten zur Einkaufsliste</>
                    }
                  </Button>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
