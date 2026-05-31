import { generateUUID } from "@/lib/uuid";
import { useState, useMemo, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Plus, Trash2, ShoppingCart, Package, Pencil } from "lucide-react";
import { ShoppingItem, FamilyMember, MealPlan, CalendarEvent } from "@/types/planner";
import { cn } from "@/lib/utils";
import { getShoppingEmoji } from "@/lib/shoppingEmoji";
import { detectCategory, CATEGORY_ORDER, ShoppingCategory } from "@/lib/shoppingCategory";
import { MemberSelect, MemberAvatar } from "./MemberSelect";
import { ShoppingItemEditDialog } from "./ShoppingItemEditDialog";
import { ShoppingAISuggestions } from "./ShoppingAISuggestions";
import { useShoppingHistory } from "@/hooks/useShoppingHistory";
import { useBringSync } from "@/hooks/useBringSync";

const SHOPPING_SUGGESTIONS: { name: string; aliases?: string[] }[] = [
  // ── Milchprodukte ──────────────────────────────────────────────────────
  { name: "Milch" }, { name: "H-Milch" }, { name: "Hafermilch", aliases: ["hafer"] },
  { name: "Mandelmilch", aliases: ["mandel"] }, { name: "Sojamilch", aliases: ["soja"] },
  { name: "Kokosmilch", aliases: ["kokos"] }, { name: "Butter" }, { name: "Margarine" },
  { name: "Eier" }, { name: "Käse" }, { name: "Gouda" }, { name: "Emmentaler" },
  { name: "Mozzarella" }, { name: "Parmesan" }, { name: "Feta" }, { name: "Brie" },
  { name: "Camembert" }, { name: "Frischkäse" }, { name: "Hüttenkäse" },
  { name: "Mascarpone" }, { name: "Ricotta" }, { name: "Joghurt" },
  { name: "Griechischer Joghurt" }, { name: "Skyr" }, { name: "Kefir" },
  { name: "Quark" }, { name: "Sahne" }, { name: "Schlagsahne" },
  { name: "Crème fraîche", aliases: ["creme fraiche"] }, { name: "Schmand" },
  { name: "Saure Sahne" }, { name: "Pudding" }, { name: "Milchreis" },

  // ── Brot & Backwaren ───────────────────────────────────────────────────
  { name: "Brot" }, { name: "Vollkornbrot", aliases: ["vollkorn"] },
  { name: "Roggenbrot", aliases: ["roggen"] }, { name: "Dinkelbrot", aliases: ["dinkel"] },
  { name: "Sauerteigbrot", aliases: ["sauerteig"] }, { name: "Brötchen" },
  { name: "Laugenbrötchen", aliases: ["lauge"] }, { name: "Körnerbrötchen" },
  { name: "Toast" }, { name: "Toastbrot" }, { name: "Baguette" },
  { name: "Ciabatta" }, { name: "Fladenbrot" }, { name: "Croissant" },
  { name: "Bagel" }, { name: "Pita" },

  // ── Grundnahrungsmittel ────────────────────────────────────────────────
  { name: "Mehl" }, { name: "Weizenmehl" }, { name: "Dinkelmehl" },
  { name: "Zucker" }, { name: "Puderzucker" }, { name: "Rohrzucker" },
  { name: "Salz" }, { name: "Meersalz" }, { name: "Pfeffer" },
  { name: "Backpulver" }, { name: "Hefe" }, { name: "Natron" },
  { name: "Speisestärke" }, { name: "Vanillezucker" },
  { name: "Spaghetti" }, { name: "Penne" }, { name: "Fusilli" },
  { name: "Tagliatelle" }, { name: "Rigatoni" }, { name: "Farfalle" },
  { name: "Lasagneplatten", aliases: ["lasagne"] },
  { name: "Nudeln", aliases: ["pasta"] }, { name: "Reis" },
  { name: "Basmatireis", aliases: ["basmati"] }, { name: "Risottoreis", aliases: ["risotto"] },
  { name: "Wildreis" }, { name: "Quinoa" }, { name: "Couscous" },
  { name: "Bulgur" }, { name: "Hirse" }, { name: "Haferflocken", aliases: ["hafer"] },
  { name: "Müsli" }, { name: "Granola" }, { name: "Cornflakes" },

  // ── Gemüse ─────────────────────────────────────────────────────────────
  { name: "Tomaten", aliases: ["tomate"] }, { name: "Cherrytomaten" },
  { name: "Gurke" }, { name: "Paprika" }, { name: "Rote Paprika" },
  { name: "Gelbe Paprika" }, { name: "Chili" }, { name: "Peperoni" },
  { name: "Karotten", aliases: ["karotte", "mohre", "möhre"] },
  { name: "Zwiebeln", aliases: ["zwiebel"] }, { name: "Rote Zwiebeln" },
  { name: "Frühlingszwiebeln" }, { name: "Schalotten" },
  { name: "Knoblauch" }, { name: "Kartoffeln", aliases: ["kartoffel"] },
  { name: "Süßkartoffeln", aliases: ["susskartoffel"] },
  { name: "Brokkoli" }, { name: "Blumenkohl" }, { name: "Rosenkohl" },
  { name: "Rotkohl" }, { name: "Spitzkohl" }, { name: "Kohlrabi" },
  { name: "Spinat" }, { name: "Feldsalat" }, { name: "Rucola" },
  { name: "Kopfsalat", aliases: ["salat"] }, { name: "Eisbergsalat" },
  { name: "Mais" }, { name: "Erbsen" }, { name: "Bohnen" },
  { name: "Kidneybohnen" }, { name: "Kichererbsen" }, { name: "Linsen" },
  { name: "Avocado" }, { name: "Aubergine" }, { name: "Zucchini" },
  { name: "Kürbis" }, { name: "Champignons", aliases: ["pilze"] },
  { name: "Lauch", aliases: ["porree"] }, { name: "Sellerie" },
  { name: "Fenchel" }, { name: "Spargel" }, { name: "Rote Bete" },
  { name: "Radieschen" }, { name: "Rettich" }, { name: "Ingwer" },
  { name: "Pak Choi" }, { name: "Tofu" }, { name: "Tempeh" },
  { name: "Mangold" },

  // ── Obst ───────────────────────────────────────────────────────────────
  { name: "Äpfel", aliases: ["apfel"] }, { name: "Birnen", aliases: ["birne"] },
  { name: "Bananen", aliases: ["banane"] }, { name: "Orangen", aliases: ["orange"] },
  { name: "Zitronen", aliases: ["zitrone"] }, { name: "Limetten", aliases: ["limette"] },
  { name: "Mandarinen", aliases: ["mandarine"] }, { name: "Grapefruit" },
  { name: "Erdbeeren", aliases: ["erdbeere"] }, { name: "Himbeeren", aliases: ["himbeere"] },
  { name: "Blaubeeren", aliases: ["blaubeere", "heidelbeere"] },
  { name: "Brombeeren", aliases: ["brombeere"] },
  { name: "Kirschen", aliases: ["kirsche"] }, { name: "Trauben", aliases: ["traube"] },
  { name: "Mango" }, { name: "Ananas" }, { name: "Kiwi" },
  { name: "Wassermelone" }, { name: "Honigmelone" },
  { name: "Pfirsiche", aliases: ["pfirsich"] }, { name: "Nektarinen", aliases: ["nektarine"] },
  { name: "Pflaumen", aliases: ["pflaume"] }, { name: "Aprikosen", aliases: ["aprikose"] },
  { name: "Avocado" }, { name: "Kokosnuss", aliases: ["kokos"] },
  { name: "Granatapfel" }, { name: "Papaya" }, { name: "Feigen", aliases: ["feige"] },

  // ── Fleisch ────────────────────────────────────────────────────────────
  { name: "Hähnchen", aliases: ["hahnchen", "chicken"] },
  { name: "Hähnchenbrust", aliases: ["huhner"] }, { name: "Putenbrust" },
  { name: "Hackfleisch" }, { name: "Rinderhack" }, { name: "Gemischtes Hack" },
  { name: "Rindfleisch" }, { name: "Schweinefleisch" }, { name: "Lammfleisch" },
  { name: "Steak" }, { name: "Schnitzel" }, { name: "Kotelett" },
  { name: "Speck", aliases: ["bacon"] }, { name: "Schinken" },
  { name: "Salami" }, { name: "Aufschnitt" }, { name: "Würstchen", aliases: ["wurst"] },
  { name: "Bratwurst" }, { name: "Weißwurst" }, { name: "Leberwurst" },
  { name: "Chorizo" }, { name: "Mortadella" },

  // ── Fisch ──────────────────────────────────────────────────────────────
  { name: "Lachs" }, { name: "Räucherlachs" }, { name: "Thunfisch" },
  { name: "Forelle" }, { name: "Kabeljau" }, { name: "Garnelen" },
  { name: "Fischstäbchen", aliases: ["fischstabchen"] },
  { name: "Sardinen" }, { name: "Makrele" }, { name: "Hering" },

  // ── Öle & Saucen ───────────────────────────────────────────────────────
  { name: "Olivenöl", aliases: ["ol"] }, { name: "Rapsöl" },
  { name: "Sonnenblumenöl" }, { name: "Kokosöl" }, { name: "Essig" },
  { name: "Balsamico" }, { name: "Senf" }, { name: "Ketchup" },
  { name: "Mayonnaise", aliases: ["mayo"] }, { name: "Sojasauce" },
  { name: "Tomatenmark" }, { name: "Passata" }, { name: "Pesto" },
  { name: "Tabasco" }, { name: "Sriracha" }, { name: "Worcestersauce" },
  { name: "Hummus" }, { name: "Tzatziki" }, { name: "Brühwürfel", aliases: ["bruhe"] },

  // ── Gewürze ────────────────────────────────────────────────────────────
  { name: "Paprikapulver" }, { name: "Currypulver", aliases: ["curry"] },
  { name: "Zimt" }, { name: "Oregano" }, { name: "Basilikum" },
  { name: "Rosmarin" }, { name: "Thymian" }, { name: "Koriander" },
  { name: "Kreuzkümmel", aliases: ["kumin"] }, { name: "Muskatnuss" },
  { name: "Chilipulver" }, { name: "Cayennepfeffer" }, { name: "Dill" },

  // ── Süßes & Snacks ─────────────────────────────────────────────────────
  { name: "Schokolade", aliases: ["schoko"] },
  { name: "Zartbitterschokolade" }, { name: "Vollmilchschokolade" },
  { name: "Nutella" }, { name: "Honig" }, { name: "Ahornsirup" },
  { name: "Marmelade" }, { name: "Erdnussbutter", aliases: ["erdnuss"] },
  { name: "Kekse" }, { name: "Chips" }, { name: "Popcorn" },
  { name: "Gummibärchen", aliases: ["gummibar"] }, { name: "Riegel" },
  { name: "Müsliriegel" }, { name: "Salzstangen" }, { name: "Reiswaffeln" },
  { name: "Mandeln" }, { name: "Cashews" }, { name: "Walnüsse" },
  { name: "Haselnüsse" }, { name: "Nussmix" },

  // ── Getränke ───────────────────────────────────────────────────────────
  { name: "Kaffee" }, { name: "Espresso" }, { name: "Tee" },
  { name: "Grüntee" }, { name: "Kamillentee" }, { name: "Pfefferminztee" },
  { name: "Orangensaft", aliases: ["saft"] }, { name: "Apfelsaft" },
  { name: "Mineralwasser", aliases: ["wasser", "sprudel"] },
  { name: "Stilles Wasser" }, { name: "Cola" }, { name: "Limonade", aliases: ["limo"] },
  { name: "Bier" }, { name: "Wein" }, { name: "Sekt" },
  { name: "Smoothie" }, { name: "Energy Drink", aliases: ["energydrink"] },

  // ── Tiefkühl ───────────────────────────────────────────────────────────
  { name: "Tiefkühlpizza", aliases: ["pizza", "tiefkuhl"] },
  { name: "Tiefkühlgemüse" }, { name: "Pommes frites", aliases: ["pommes"] },
  { name: "Speiseeis", aliases: ["eis", "eiscreme"] },
  { name: "Fischstäbchen (TK)" },

  // ── Konserven ──────────────────────────────────────────────────────────
  { name: "Dosentomaten", aliases: ["tomaten", "dosen"] },
  { name: "Thunfisch (Dose)", aliases: ["thunfisch"] },
  { name: "Kichererbsen (Dose)" }, { name: "Kidneybohnen (Dose)" },
  { name: "Mais (Dose)" }, { name: "Erbsen (Dose)" },
  { name: "Kokosmilch (Dose)" }, { name: "Sardinen (Dose)" },

  // ── Haushalt & Hygiene ─────────────────────────────────────────────────
  { name: "Toilettenpapier", aliases: ["klopapier", "klo"] },
  { name: "Küchenpapier" }, { name: "Taschentücher", aliases: ["taschentuch"] },
  { name: "Müllbeutel", aliases: ["mullsack", "mull"] },
  { name: "Spülmittel", aliases: ["spulmittel"] },
  { name: "Spülmaschinentabs", aliases: ["tabs", "spulmaschine"] },
  { name: "Waschmittel", aliases: ["wasche"] }, { name: "Weichspüler" },
  { name: "Allzweckreiniger" }, { name: "Badreiniger" }, { name: "WC-Reiniger" },
  { name: "Shampoo" }, { name: "Duschgel" }, { name: "Zahnpasta" },
  { name: "Zahnbürste" }, { name: "Deodorant", aliases: ["deo"] },
  { name: "Bodylotion" }, { name: "Gesichtscreme" }, { name: "Sonnencreme" },
  { name: "Seife" }, { name: "Handseife" }, { name: "Rasierer" },
  { name: "Rasierschaum" }, { name: "Windeln" }, { name: "Feuchttücher" },
  { name: "Frischhaltefolie" }, { name: "Alufolie" }, { name: "Backpapier" },
  { name: "Gefrierbeutel" }, { name: "Schwamm" },

  // ── Tierfutter ─────────────────────────────────────────────────────────
  { name: "Katzenfutter", aliases: ["katze"] },
  { name: "Hundefutter", aliases: ["hund"] },
  { name: "Katzentrockenfutter" }, { name: "Hundetrockenfutter" },
  { name: "Katzensnack" }, { name: "Hundesnack" },
];

// Search function — matches name AND aliases, case-insensitive
function matchesSuggestion(item: { name: string; aliases?: string[] }, query: string): boolean {
  const q = query.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const nameNorm = item.name.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  if (nameNorm.includes(q)) return true;
  if (item.aliases?.some((a) => a.toLowerCase().includes(q))) return true;
  return false;
}

interface ShoppingTabProps {
  members: FamilyMember[];
  items: ShoppingItem[];
  onItemsChange: (items: ShoppingItem[]) => void;
  familyId?: string | null;
  meals?: MealPlan[];
  events?: CalendarEvent[];
}

export function ShoppingTab({ members, items, onItemsChange, familyId, meals = [], events = [] }: ShoppingTabProps) {
  const [newItemName, setNewItemName] = useState("");
  const [newItemAssignee, setNewItemAssignee] = useState<string | undefined>();
  const [showSuggestions, setShowSuggestions] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  // Shopping history for AI
  const { recordPurchase, loadHistory } = useShoppingHistory(familyId ?? null);
  const { pushItem, completeItem, enabled: bringEnabled, toggleSync } = useBringSync(familyId ?? null);
  const [history, setHistory] = useState<{ name: string; completed_at: string; day_of_week: number }[]>([]);

  useEffect(() => {
    loadHistory(90).then(setHistory);
  }, [loadHistory]);

  // Filter suggestions based on input
  const suggestions = useMemo(() => {
    const query = newItemName.trim().toLowerCase();
    if (!query || query.length < 1) return [];
    const existingNames = items.map((i) => i.name.toLowerCase());
    return SHOPPING_SUGGESTIONS
      .filter((s) =>
        matchesSuggestion(s, query) &&
        !existingNames.includes(s.name.toLowerCase())
      )
      .map((s) => s.name)
      .slice(0, 6);
  }, [newItemName, items]);
  const [editingItem, setEditingItem] = useState<ShoppingItem | null>(null);

  const addItem = () => {
    if (newItemName.trim()) {
      const newItem: ShoppingItem = {
        id: generateUUID(),
        name: newItemName.trim(),
        checked: false,
        assignedTo: newItemAssignee,
        source: "manual",
        addedAt: new Date().toISOString(),
      };
      onItemsChange([newItem, ...items]);
      setNewItemName("");
      setNewItemAssignee(undefined);
      // Push to Bring! automatically
      pushItem(newItem);
    }
  };

  const [flashingIds, setFlashingIds] = useState<Set<string>>(new Set());

  const toggleItem = (id: string) => {
    const item = items.find((i) => i.id === id);
    const wasChecked = item?.checked ?? false;

    if (!wasChecked) {
      // Flash green then remove
      setFlashingIds((prev) => new Set([...prev, id]));
      setTimeout(() => {
        onItemsChange(items.filter((i) => i.id !== id));
        setFlashingIds((prev) => { const next = new Set(prev); next.delete(id); return next; });
        if (item) {
          recordPurchase(item.name);
          setHistory((h) => [{ name: item.name, completed_at: new Date().toISOString(), day_of_week: new Date().getDay() }, ...h]);
          completeItem(item);
        }
      }, 600);
    } else {
      // Un-check: just restore to list
      onItemsChange(items.map((i) => i.id === id ? { ...i, checked: false } : i));
    }
  };

  const removeItem = (id: string) => {
    onItemsChange(items.filter((item) => item.id !== id));
  };

  const updateItem = (updatedItem: ShoppingItem) => {
    onItemsChange(
      items.map((item) => (item.id === updatedItem.id ? updatedItem : item))
    );
  };

  const clearChecked = () => {
    onItemsChange(items.filter((item) => !item.checked));
  };

  const clearAll = () => {
    onItemsChange([]);
  };

  const getMemberById = (id: string | undefined) => {
    return members.find((m) => m.id === id);
  };

  const [filterMemberId, setFilterMemberId] = useState<string | undefined>(undefined);

  const filteredItems = filterMemberId
    ? filterMemberId === "__unassigned__"
      ? items.filter((item) => !item.assignedTo)
      : items.filter((item) => item.assignedTo === filterMemberId)
    : items;

  const checkedCount = filteredItems.filter((item) => item.checked).length;
  const uncheckedItems = filteredItems.filter((item) => !item.checked);
  const checkedItems = filteredItems.filter((item) => item.checked);

  return (
    <div className="space-y-6 animate-fade-in">
      {/* AI Suggestions */}
      <ShoppingAISuggestions
        familyId={familyId ?? null}
        history={history}
        meals={meals}
        events={events}
        items={items}
        onAddItem={(item) => onItemsChange([item, ...items])}
      />

      <Card className="card-hover">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center justify-between gap-2 text-lg font-semibold">
            <div className="flex items-center gap-2">
              <ShoppingCart className="h-5 w-5 text-primary" />
              Einkaufsliste
            </div>
            <button
              onClick={() => toggleSync(!bringEnabled)}
              title={bringEnabled ? "Bring! Sync aktiv — klicken zum Deaktivieren" : "Bring! Sync aktivieren"}
              className={`flex items-center gap-1.5 px-2 py-1 rounded-full text-xs font-medium transition-colors ${
                bringEnabled
                  ? "bg-orange-100 dark:bg-orange-900/30 text-orange-600 dark:text-orange-400"
                  : "bg-muted text-muted-foreground hover:bg-orange-50 hover:text-orange-500"
              }`}
            >
              <span className="text-sm">🛍️</span>
              {bringEnabled ? "Bring! aktiv" : "Bring! sync"}
            </button>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap gap-2">
            <div className="relative flex-1 min-w-[200px]">
              <Input
                ref={inputRef}
                placeholder="Artikel hinzufügen..."
                value={newItemName}
                onChange={(e) => {
                  setNewItemName(e.target.value);
                  setShowSuggestions(true);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") { addItem(); setShowSuggestions(false); }
                  if (e.key === "Escape") setShowSuggestions(false);
                }}
                onFocus={() => setShowSuggestions(true)}
                onBlur={() => setTimeout(() => setShowSuggestions(false), 150)}
              />
              {/* Autocomplete dropdown */}
              {showSuggestions && suggestions.length > 0 && (
                <div className="absolute top-full left-0 right-0 z-50 mt-1 bg-card border rounded-xl shadow-lg overflow-hidden">
                  {suggestions.map((suggestion) => (
                    <button
                      key={suggestion}
                      className="w-full flex items-center gap-3 px-3 py-2 text-sm hover:bg-muted transition-colors text-left"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        setNewItemName(suggestion);
                        setShowSuggestions(false);
                        inputRef.current?.focus();
                      }}
                    >
                      <span className="text-lg shrink-0">{getShoppingEmoji(suggestion)}</span>
                      <span className="flex-1">{suggestion}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
            <MemberSelect
              members={members}
              value={newItemAssignee}
              onValueChange={setNewItemAssignee}
            />
            <Button onClick={addItem} className="gap-1">
              <Plus className="h-4 w-4" />
              Hinzufügen
            </Button>
          </div>

          {items.length > 0 && (
            <div className="space-y-3">
              {/* Member filter chips */}
              {members.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => setFilterMemberId(undefined)}
                    className={cn(
                      "px-3 py-1 rounded-full text-xs font-medium border transition-colors",
                      !filterMemberId
                        ? "bg-primary text-primary-foreground border-primary"
                        : "bg-muted border-transparent hover:border-primary/50"
                    )}
                  >
                    Alle
                  </button>
                  {members.map((member) => {
                    const count = items.filter((i) => i.assignedTo === member.id && !i.checked).length;
                    if (count === 0 && filterMemberId !== member.id) return null;
                    return (
                      <button
                        key={member.id}
                        onClick={() => setFilterMemberId(filterMemberId === member.id ? undefined : member.id)}
                        className={cn(
                          "flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium border transition-colors",
                          filterMemberId === member.id
                            ? "bg-primary text-primary-foreground border-primary"
                            : "bg-muted border-transparent hover:border-primary/50"
                        )}
                      >
                        <MemberAvatar member={member} size="xs" />
                        {member.name}
                        {count > 0 && (
                          <span className={cn(
                            "rounded-full px-1.5 text-[10px]",
                            filterMemberId === member.id ? "bg-white/20" : "bg-primary/20"
                          )}>
                            {count}
                          </span>
                        )}
                      </button>
                    );
                  })}
                  {/* Also show "Nicht zugewiesen" if any unassigned items */}
                  {items.some((i) => !i.assignedTo && !i.checked) && (
                    <button
                      onClick={() => setFilterMemberId(filterMemberId === "__unassigned__" ? undefined : "__unassigned__")}
                      className={cn(
                        "px-3 py-1 rounded-full text-xs font-medium border transition-colors",
                        filterMemberId === "__unassigned__"
                          ? "bg-primary text-primary-foreground border-primary"
                          : "bg-muted border-transparent hover:border-primary/50"
                      )}
                    >
                      Nicht zugewiesen
                    </button>
                  )}
                </div>
              )}
            </div>
          )}

          {items.length > 0 && (
            <div className="flex items-center justify-between text-sm text-muted-foreground border-b pb-3">
              <span>
                {filteredItems.length - checkedCount} zu kaufen, {checkedCount} im Warenkorb
                {filterMemberId && filterMemberId !== "__unassigned__" && members.find(m => m.id === filterMemberId) && (
                  <span className="ml-1 text-primary font-medium">
                    · {members.find(m => m.id === filterMemberId)!.name}
                  </span>
                )}
              </span>
              <div className="flex gap-2">
                {checkedCount > 0 && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={clearChecked}
                    className="text-muted-foreground"
                  >
                    Erledigte löschen
                  </Button>
                )}
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={clearAll}
                  className="text-muted-foreground hover:text-destructive"
                >
                  Alles löschen
                </Button>
              </div>
            </div>
          )}

          {items.length === 0 ? (
            <div className="text-center py-12">
              <Package className="h-12 w-12 text-muted-foreground/40 mx-auto mb-3" />
              <p className="text-muted-foreground">
                Deine Einkaufsliste ist leer
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Unchecked — grouped by category */}
              {uncheckedItems.length > 0 && (() => {
                // Group by category
                const grouped = new Map<ShoppingCategory, ShoppingItem[]>();
                uncheckedItems.forEach((item) => {
                  const cat = detectCategory(item.name);
                  if (!grouped.has(cat)) grouped.set(cat, []);
                  grouped.get(cat)!.push(item);
                });
                // Sort categories by canonical order
                const sortedEntries = CATEGORY_ORDER
                  .filter((cat) => grouped.has(cat))
                  .map((cat) => [cat, grouped.get(cat)!] as [ShoppingCategory, ShoppingItem[]]);

                return (
                  <div className="space-y-5">
                    {sortedEntries.map(([category, catItems]) => (
                      <div key={category}>
                        <p className="text-xs font-semibold text-muted-foreground mb-2 px-1">
                          {category}
                        </p>
                        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-3">
                          {catItems.map((item, index) => (
                        <div
                              key={item.id}
                              className={`relative group flex flex-col items-center gap-2 p-3 rounded-xl transition-all duration-300 cursor-pointer animate-slide-in ${
                                flashingIds.has(item.id)
                                  ? "bg-green-400 dark:bg-green-600 scale-95 opacity-75"
                                  : "bg-muted hover:bg-primary/10"
                              }`}
                              style={{ animationDelay: `${index * 30}ms` }}
                              onClick={() => toggleItem(item.id)}
                            >
                              {/* Neu Badge */}
                              {item.addedAt && (() => {
                                const addedTime = item.addedAt instanceof Date
                                  ? (item.addedAt as Date).getTime()
                                  : new Date(item.addedAt as string).getTime();
                                return (new Date().getTime() - addedTime) < 24 * 60 * 60 * 1000;
                              })() && (
                                <span className="absolute top-1.5 left-1.5 text-[0.55rem] font-bold px-1 py-0.5 rounded bg-green-500 text-white leading-none z-10">
                                  NEU
                                </span>
                              )}
                              <span className="text-4xl select-none leading-none">
                                {getShoppingEmoji(item.name)}
                              </span>
                              <span className="text-xs font-medium text-center leading-tight w-full break-words hyphens-auto">
                                {item.name}
                                {item.quantity && (
                                  <span className="block text-muted-foreground">
                                    x{item.quantity}
                                  </span>
                                )}
                              </span>
                              {getMemberById(item.assignedTo) && (
                                <div className="absolute top-1 right-1">
                                  <MemberAvatar member={getMemberById(item.assignedTo)!} size="xs" />
                                </div>
                              )}
                              <div className="absolute bottom-1 right-1 hidden group-hover:flex gap-0.5" onClick={(e) => e.stopPropagation()}>
                                <button
                                  className="w-5 h-5 rounded flex items-center justify-center bg-background/80 hover:bg-primary/20"
                                  onClick={() => setEditingItem(item)}
                                >
                                  <Pencil className="h-3 w-3" />
                                </button>
                                <button
                                  className="w-5 h-5 rounded flex items-center justify-center bg-background/80 hover:bg-destructive/20 hover:text-destructive"
                                  onClick={() => removeItem(item.id)}
                                >
                                  <Trash2 className="h-3 w-3" />
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                );
              })()}

              {/* Checked — compact tile grid with opacity */}
              {checkedItems.length > 0 && (
                <div className="space-y-2">
                  <p className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                    <ShoppingCart className="h-4 w-4" />
                    Im Warenkorb
                  </p>
                  <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-3">
                    {checkedItems.map((item, index) => (
                      <div
                        key={item.id}
                        className="relative group flex flex-col items-center gap-2 p-3 rounded-xl bg-secondary/40 opacity-50 hover:opacity-80 transition-opacity cursor-pointer animate-slide-in"
                        style={{ animationDelay: `${index * 30}ms` }}
                        onClick={() => toggleItem(item.id)}
                      >
                        <span className="text-4xl select-none leading-none grayscale">
                          {getShoppingEmoji(item.name)}
                        </span>
                        <span className="text-xs font-medium text-center leading-tight line-clamp-2 w-full line-through text-muted-foreground">
                          {item.name}
                          {item.quantity && (
                            <span className="block">x{item.quantity}</span>
                          )}
                        </span>
                        <div className="absolute top-1 right-1 hidden group-hover:flex gap-0.5" onClick={(e) => e.stopPropagation()}>
                          <button
                            className="w-5 h-5 rounded flex items-center justify-center bg-background/80 hover:bg-destructive/20 hover:text-destructive"
                            onClick={() => removeItem(item.id)}
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      <ShoppingItemEditDialog
        item={editingItem}
        members={members}
        open={!!editingItem}
        onOpenChange={(open) => !open && setEditingItem(null)}
        onSave={updateItem}
      />
    </div>
  );
}
