/**
 * shoppingCategory.ts
 *
 * Automatically detects the category of a shopping item based on its name.
 * Used for grouping items in the shopping list.
 */

export type ShoppingCategory =
  | "🥦 Obst & Gemüse"
  | "🥛 Milch & Käse"
  | "🥩 Fleisch & Fisch"
  | "🍞 Brot & Backwaren"
  | "🥣 Frühstück & Cerealien"
  | "🍝 Pasta, Reis & Körner"
  | "🧂 Gewürze & Öle"
  | "🥫 Konserven & Fertigprodukte"
  | "❄️ Tiefkühl"
  | "🧃 Getränke"
  | "🍫 Süßes & Snacks"
  | "🧴 Drogerie & Hygiene"
  | "🧹 Haushalt & Reinigung"
  | "👶 Baby & Kind"
  | "🐾 Tierbedarf"
  | "💊 Gesundheit"
  | "🛒 Sonstiges";

const CATEGORY_MAP: Array<{ keywords: string[]; category: ShoppingCategory }> = [
  // ── Obst & Gemüse ─────────────────────────────────────────────────────────
  {
    category: "🥦 Obst & Gemüse",
    keywords: [
      "apfel", "äpfel", "birne", "birnen", "banane", "bananen", "orange", "orangen",
      "zitrone", "zitronen", "limette", "limetten", "grapefruit", "mango", "mangos",
      "ananas", "kiwi", "erdbeere", "erdbeeren", "himbeere", "himbeeren", "brombeere",
      "heidelbeere", "blaubeere", "kirsche", "kirschen", "traube", "trauben", "weintraube",
      "weintrauben", "melone", "wassermelone", "honigmelone", "pfirsich", "nektarine",
      "pflaume", "zwetschge", "aprikose", "feige", "granatapfel", "avocado", "avocados",
      "kokosnuss", "kokos", "drachenfrucht", "papaya", "physalis", "passionsfrucht",
      "tomate", "tomaten", "cherrytomaten", "rispentomaten", "gurke", "gurken",
      "salatgurke", "paprika", "peperoni", "chili", "jalapeno", "karotte", "karotten",
      "möhre", "möhren", "zwiebel", "zwiebeln", "rote zwiebel", "frühlingszwiebel",
      "schalotte", "knoblauch", "kartoffel", "kartoffeln", "süßkartoffel", "yam",
      "brokkoli", "blumenkohl", "romanesco", "kohlrabi", "rotkohl", "weißkohl",
      "spitzkohl", "wirsing", "rosenkohl", "pak choi", "chinakohl", "salat", "feldsalat",
      "rucola", "mangold", "spinat", "eisberg", "romano", "kopfsalat", "blattsalat",
      "mais", "maiskolben", "zucchini", "aubergine", "champignon", "pilz", "pilze",
      "pfifferling", "steinpilz", "shiitake", "kürbis", "hokkaido", "butternut",
      "staudensellerie", "sellerie", "lauch", "porree", "spargel", "zuckerschoten",
      "erbsen", "bohnen", "kidneybohnen", "kichererbsen", "linsen", "radieschen",
      "rettich", "meerrettich", "rote bete", "fenchel", "artischocke", "ingwer",
      "kurkuma", "tofu", "tempeh", "sprossen", "kresse", "obst", "gemüse", "frisch",
      "bio-gemüse", "bio-obst", "saisongemüse", "tiefkühlgemüse",
    ],
  },

  // ── Milch & Käse ──────────────────────────────────────────────────────────
  {
    category: "🥛 Milch & Käse",
    keywords: [
      "milch", "vollmilch", "fettarme milch", "h-milch", "hafermilch", "mandelmilch",
      "sojamilch", "kokosmilch", "reismilch", "erbsenmilch", "käse", "gouda", "emmentaler",
      "cheddar", "parmesan", "mozzarella", "camembert", "brie", "feta", "gorgonzola",
      "gruyère", "manchego", "ricotta", "mascarpone", "hüttenkäse", "frischkäse",
      "philadelphia", "schmelzkäse", "joghurt", "yoghurt", "jogurt", "naturjoghurt",
      "fruchtjoghurt", "griechischer joghurt", "skyr", "kefir", "ayran", "quark",
      "magerquark", "butter", "margarine", "pflanzenbutter", "ghee", "butterschmalz",
      "sahne", "schlagsahne", "crème fraîche", "schmand", "sauerrahm", "pudding",
      "milchreis", "ei", "eier", "hühnerei", "freilandeier", "bioeier",
    ],
  },

  // ── Fleisch & Fisch ───────────────────────────────────────────────────────
  {
    category: "🥩 Fleisch & Fisch",
    keywords: [
      "hähnchen", "hühnchen", "huhn", "hähnchenbrustfilet", "putenbrust", "putenfilet",
      "ente", "gans", "hackfleisch", "rinderhack", "schweinehack", "steak", "rindersteak",
      "schweinebauch", "schweinekotelett", "kotelett", "schnitzel", "braten", "gulasch",
      "lammfleisch", "lammkeule", "fleisch", "rindfleisch", "schweinefleisch", "speck",
      "bacon", "schinken", "kochschinken", "serrano", "prosciutto", "bratwurst",
      "currywurst", "weißwurst", "knackwurst", "bockwurst", "würstchen", "frankfurter",
      "salami", "pepperoni", "chorizo", "mettwurst", "leberwurst", "wurst", "aufschnitt",
      "lachs", "räucherlachs", "lachsfilet", "thunfisch", "forelle", "kabeljau",
      "seelachs", "dorsch", "zander", "wolfsbarsch", "dorade", "heilbutt", "hering",
      "makrele", "sardine", "fischstäbchen", "fisch", "garnele", "garnelen", "shrimps",
      "muscheln", "meeresfrüchte", "tintenfisch", "calamari",
    ],
  },

  // ── Brot & Backwaren ──────────────────────────────────────────────────────
  {
    category: "🍞 Brot & Backwaren",
    keywords: [
      "brot", "vollkornbrot", "roggenbrot", "sauerteigbrot", "dinkelbrot", "mischbrot",
      "schwarzbrot", "pumpernickel", "toastbrot", "weißbrot", "toast", "baguette",
      "ciabatta", "fladenbrot", "pita", "naan", "focaccia", "laugenstange", "breze",
      "brötchen", "semmel", "croissant", "bagel", "laugenbrötchen", "körnerbrötchen",
      "mehl", "weizenmehl", "dinkelmehl", "roggenmehl", "vollkornmehl", "backpulver",
      "hefe", "trockenhefe", "natron", "speisestärke", "backmischung", "pfannkuchen",
      "waffelteig", "keks", "kekse", "plätzchen", "gebäck", "butterkeks", "waffel",
      "kuchen", "torte", "muffin", "brownie", "streusel", "tortenguss",
    ],
  },

  // ── Frühstück & Cerealien ─────────────────────────────────────────────────
  {
    category: "🥣 Frühstück & Cerealien",
    keywords: [
      "müsli", "granola", "birchermüsli", "haferflocken", "oats", "porridge",
      "cornflakes", "cerealien", "knuspermüsli", "flakes", "overnight oats",
      "marmelade", "konfitüre", "gelee", "honig", "ahornsirup", "agavendicksaft",
      "nutella", "nussnougatcreme", "erdnussbutter", "mandelbutter",
    ],
  },

  // ── Pasta, Reis & Körner ──────────────────────────────────────────────────
  {
    category: "🍝 Pasta, Reis & Körner",
    keywords: [
      "nudel", "nudeln", "pasta", "spaghetti", "penne", "fusilli", "rigatoni",
      "tagliatelle", "farfalle", "tortellini", "gnocchi", "lasagne", "lasagneplatten",
      "reis", "jasminreis", "basmatireis", "risotto", "wildreis", "vollkornreis",
      "parboiled reis", "klebreis", "quinoa", "couscous", "bulgur", "hirse", "amaranth",
      "buchweizen", "gerste", "hafer", "linsen", "rote linsen", "kichererbsen",
      "tortilla", "wraps",
    ],
  },

  // ── Gewürze & Öle ─────────────────────────────────────────────────────────
  {
    category: "🧂 Gewürze & Öle",
    keywords: [
      "salz", "meersalz", "himalayasalz", "fleur de sel", "pfeffer", "paprikapulver",
      "cayennepfeffer", "chilipulver", "currypulver", "kreuzkümmel", "zimt", "koriander",
      "oregano", "thymian", "basilikum", "rosmarin", "majoran", "muskatnuss", "kardamom",
      "nelken", "sternanis", "dill", "petersilie", "schnittlauch", "ras el hanout",
      "garam masala", "olivenöl", "rapsöl", "sonnenblumenöl", "kokosöl", "sesamöl",
      "leinöl", "avocadoöl", "öl", "essig", "balsamico", "apfelessig", "weißweinessig",
      "ketchup", "senf", "dijonsenf", "mayonnaise", "mayo", "sojasoße", "sojasauce",
      "worcestersauce", "tabasco", "sriracha", "tomatenmark", "passata", "tomatensauce",
      "pesto", "hummus", "tzatziki", "guacamole", "tahini", "brühwürfel", "gemüsebrühe",
      "hühnerbrühe", "rinderbrühe", "vanille", "zucker", "puderzucker", "rohrzucker",
      "gewürz", "gewürze",
    ],
  },

  // ── Konserven & Fertigprodukte ────────────────────────────────────────────
  {
    category: "🥫 Konserven & Fertigprodukte",
    keywords: [
      "dose", "konserve", "dosenerbsen", "dosenmais", "dosenspargel", "dosenbohnen",
      "dosenlinsen", "thunfisch dose", "sardinen dose", "lachs dose", "instantnudeln",
      "ramen", "cup noodles", "fertigsuppe", "suppendose", "tomatensuppe", "pizza",
      "tiefkühlpizza", "tk-pizza", "steinofenpizza", "fertiggericht", "tiefkühlgericht",
    ],
  },

  // ── Tiefkühl ──────────────────────────────────────────────────────────────
  {
    category: "❄️ Tiefkühl",
    keywords: [
      "tiefkühl", "tk-", "gefroren", "frozen", "tiefkühlgemüse", "tk-gemüse",
      "tiefkühlpizza", "pommes frites", "tiefkühlpommes", "tk-fisch", "fischstäbchen",
      "tiefkühlbeeren", "eiswürfel",
    ],
  },

  // ── Getränke ──────────────────────────────────────────────────────────────
  {
    category: "🧃 Getränke",
    keywords: [
      "wasser", "mineralwasser", "sprudelwasser", "saft", "orangensaft", "apfelsaft",
      "traubensaft", "multivitaminsaft", "kaffee", "espresso", "cappuccino",
      "latte macchiato", "kaffeepads", "kaffeekapseln", "tee", "grüntee", "schwarztee",
      "kamillentee", "pfefferminztee", "früchtetee", "chai", "matcha", "bier", "pils",
      "weizenbier", "radler", "wein", "rotwein", "weißwein", "rosé", "sekt", "prosecco",
      "champagner", "cola", "fanta", "sprite", "limonade", "energy drink", "smoothie",
      "shake", "milch", "hafermilch", "sojamilch", "kakao", "trinkschokolade", "eistee",
      "getränke", "softdrink", "isotonisch", "sportgetränk",
    ],
  },

  // ── Süßes & Snacks ────────────────────────────────────────────────────────
  {
    category: "🍫 Süßes & Snacks",
    keywords: [
      "schokolade", "schokoladenriegel", "schoki", "vollmilchschokolade",
      "zartbitterschokolade", "nutella", "gummibär", "gummibärchen", "weingummi",
      "fruchtgummi", "lakritz", "haribo", "bonbon", "karamell", "toffee", "keks",
      "plätzchen", "chips", "pringles", "popcorn", "salzstange", "cracker",
      "reiswaffel", "maiswaffel", "müsliriegel", "fruchtriegel", "kindersnack",
      "kinder bueno", "kinderschokolade", "kinderriegel", "nussschokolade",
      "marzipan", "eis", "speiseeis", "eiscreme", "sorbet", "gelato", "magnum",
      "snack", "süßigkeit", "süßigkeiten", "zucker",
    ],
  },

  // ── Drogerie & Hygiene ────────────────────────────────────────────────────
  {
    category: "🧴 Drogerie & Hygiene",
    keywords: [
      "shampoo", "haarspülung", "conditioner", "haarkur", "haarmaske", "duschgel",
      "bodylotion", "körpermilch", "gesichtscreme", "sonnencreme", "lsf", "deodorant",
      "deo", "antitranspirant", "handseife", "flüssigseife", "seife", "stückseife",
      "zahnpasta", "zahnbürste", "zahnseide", "mundwasser", "rasierer", "rasierklinge",
      "rasierschaum", "damenbinde", "tampon", "slipeinlagen", "wattestäbchen",
      "wattepads", "feuchttücher", "toilettenpapier", "klopapier", "küchenpapier",
      "papiertücher", "taschentücher", "tempos", "drogerie", "hygiene", "pflege",
      "kosmetik", "make-up", "lippenstift", "mascara", "foundation",
    ],
  },

  // ── Haushalt & Reinigung ──────────────────────────────────────────────────
  {
    category: "🧹 Haushalt & Reinigung",
    keywords: [
      "waschmittel", "colorwaschmittel", "feinwaschmittel", "weichspüler",
      "spülmittel", "spültabs", "spülmaschinentabs", "allzweckreiniger", "badreiniger",
      "wc-reiniger", "küchenreiniger", "glasreiniger", "entkalker", "putzmittel",
      "reinigungsmittel", "müllbeutel", "mülltüte", "alufolie", "frischhaltefolie",
      "backpapier", "pergamentpapier", "gefrierbeutel", "schwamm", "spülschwamm",
      "scheuertuch", "mikrofasertuch", "reinigungstuch", "batterien", "glühbirne",
      "led", "kerze", "teelichter", "klebeband", "streichhölzer", "feuerzeug",
      "blumenerde", "pflanzerde", "dünger", "handtuch", "geschirrtuch", "serviette",
      "haushalt", "reinigung",
    ],
  },

  // ── Baby & Kind ───────────────────────────────────────────────────────────
  {
    category: "👶 Baby & Kind",
    keywords: [
      "windel", "windeln", "babywindel", "höschenwindeln", "schwimmwindeln",
      "babynahrung", "babybrei", "quetschbeutel", "babymilch", "anfangsmilch",
      "folgenahrung", "babyfeuchttücher", "baby", "kind", "kinderzahncreme",
      "kindershampoo", "babybad", "spielzeug",
    ],
  },

  // ── Tierbedarf ────────────────────────────────────────────────────────────
  {
    category: "🐾 Tierbedarf",
    keywords: [
      "katzenfutter", "katzentrockenfutter", "katzennaßfutter", "katzenmilch",
      "katzensnack", "hundefutter", "hundetrockenfutter", "hundenassfutter",
      "hundeknochen", "hundesnack", "vogelfutter", "hasenfutter", "tierfutter",
      "hundeleckerli", "katzenspielzeug", "katze", "hund", "tier",
    ],
  },

  // ── Gesundheit ────────────────────────────────────────────────────────────
  {
    category: "💊 Gesundheit",
    keywords: [
      "schmerzmittel", "ibuprofen", "aspirin", "paracetamol", "nasenspray",
      "vitamine", "nahrungsergänzung", "omega 3", "magnesium", "zink", "vitamin c",
      "vitamin d", "pflaster", "verbandsmaterial", "erste hilfe", "kondom",
      "verhütungsmittel", "apotheke", "medikament", "tabletten",
    ],
  },
];

export function detectCategory(name: string): ShoppingCategory {
  const lower = name.toLowerCase().trim();

  for (const entry of CATEGORY_MAP) {
    for (const keyword of entry.keywords) {
      if (lower.includes(keyword) || keyword.includes(lower) && lower.length > 3) {
        return entry.category;
      }
    }
  }

  // Broad fallbacks
  if (/gemüse|kraut|salat|obst|frucht|beere/.test(lower)) return "🥦 Obst & Gemüse";
  if (/milch|käse|joghurt|sahne/.test(lower))             return "🥛 Milch & Käse";
  if (/fleisch|filet|wurst|fisch/.test(lower))            return "🥩 Fleisch & Fisch";
  if (/brot|back|mehl|kuchen/.test(lower))                return "🍞 Brot & Backwaren";
  if (/getränk|saft|wasser|kaffee|tee|bier|wein/.test(lower)) return "🧃 Getränke";
  if (/süß|schoko|snack|chips|keks/.test(lower))          return "🍫 Süßes & Snacks";
  if (/reinig|putz|wasch/.test(lower))                    return "🧹 Haushalt & Reinigung";
  if (/hygiene|pflege|deo|creme|shampoo/.test(lower))     return "🧴 Drogerie & Hygiene";

  return "🛒 Sonstiges";
}

// Sort order for categories in the shopping list
export const CATEGORY_ORDER: ShoppingCategory[] = [
  "🥦 Obst & Gemüse",
  "🥛 Milch & Käse",
  "🥩 Fleisch & Fisch",
  "🍞 Brot & Backwaren",
  "🥣 Frühstück & Cerealien",
  "🍝 Pasta, Reis & Körner",
  "🧂 Gewürze & Öle",
  "🥫 Konserven & Fertigprodukte",
  "❄️ Tiefkühl",
  "🧃 Getränke",
  "🍫 Süßes & Snacks",
  "🧴 Drogerie & Hygiene",
  "🧹 Haushalt & Reinigung",
  "👶 Baby & Kind",
  "🐾 Tierbedarf",
  "💊 Gesundheit",
  "🛒 Sonstiges",
];
