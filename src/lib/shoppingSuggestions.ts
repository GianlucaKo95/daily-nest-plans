const SUGGESTIONS: { name: string; aliases?: string[] }[] = [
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

const fold = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();

/** Known products for what has been typed so far, best matches first. */
export function suggestProducts(query: string, exclude: string[]): string[] {
  const q = fold(query);
  if (!q) return [];
  const taken = new Set(exclude.map(fold));
  const rank = (s: { name: string; aliases?: string[] }) => {
    const names = [s.name, ...(s.aliases ?? [])].map(fold);
    if (names.some((n) => n.startsWith(q))) return 0;
    return names.some((n) => n.includes(q)) ? 1 : 2;
  };
  const seen = new Set<string>();
  return SUGGESTIONS
    .map((s) => ({ name: s.name, rank: rank(s) }))
    .filter((s) => s.rank < 2 && !taken.has(fold(s.name)) && !seen.has(s.name) && !!seen.add(s.name))
    .sort((x, y) => x.rank - y.rank)
    .slice(0, 6)
    .map((s) => s.name);
}
