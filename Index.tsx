/**
 * Maps shopping item names to fitting emojis.
 * Uses word-boundary aware matching to avoid false positives (e.g. "Eistee" → 🥚).
 * More specific / longer keywords are checked before shorter ones.
 */

const EMOJI_MAP: Array<{ keywords: string[]; emoji: string }> = [
  // ── Getränke (vor Eis, Tee etc. damit Eistee, Eiskaffee korrekt matchen) ──
  { keywords: ["eistee", "ice tea", "icetea"], emoji: "🧋" },
  { keywords: ["eiskaffee"], emoji: "☕" },
  { keywords: ["orangensaft", "apfelsaft", "traubensaft", "multivitaminsaft"], emoji: "🧃" },
  { keywords: ["saft"], emoji: "🧃" },
  { keywords: ["mineralwasser", "sprudelwasser", "leitungswasser"], emoji: "💧" },
  { keywords: ["wasser"], emoji: "💧" },
  { keywords: ["kaffee", "espresso", "cappuccino", "latte"], emoji: "☕" },
  { keywords: ["tee", "grüntee", "kamillentee", "schwarztee"], emoji: "🍵" },
  { keywords: ["bier", "pils", "weizen", "radler"], emoji: "🍺" },
  { keywords: ["wein", "rotwein", "weißwein", "sekt", "prosecco"], emoji: "🍷" },
  { keywords: ["cola", "fanta", "sprite", "limonade", "limo"], emoji: "🥤" },
  { keywords: ["smoothie", "shake"], emoji: "🥤" },
  { keywords: ["milch", "hafermilch", "mandelmilch", "sojamilch", "oatmilk"], emoji: "🥛" },

  // ── Milchprodukte ──────────────────────────────────────────────────────────
  { keywords: ["frischkäse", "doppelrahmfrischkäse"], emoji: "🧀" },
  { keywords: ["parmesan", "mozzarella", "gouda", "emmentaler", "cheddar", "camembert", "brie"], emoji: "🧀" },
  { keywords: ["käse"], emoji: "🧀" },
  { keywords: ["schlagsahne", "sahne", "crème fraîche", "schmand"], emoji: "🥛" },
  { keywords: ["joghurt", "yoghurt", "skyr"], emoji: "🥛" },
  { keywords: ["quark"], emoji: "🧀" },
  { keywords: ["butter"], emoji: "🧈" },

  // ── Eier (nach Eistee, aber als Einzelwort) ────────────────────────────────
  { keywords: ["eier", "hühnerei", "wachtelei"], emoji: "🥚" },
  { keywords: ["ei"], emoji: "🥚" }, // nur noch als Fallback nach längeren

  // ── Eis & Süßes ───────────────────────────────────────────────────────────
  { keywords: ["speiseeis", "eiscreme", "frozen yogurt", "sorbet"], emoji: "🍦" },
  { keywords: ["eis"], emoji: "🍦" }, // nach eistee, eiskaffee, eier
  { keywords: ["schokolade", "schokoladenriegel", "schoki", "kakao"], emoji: "🍫" },
  { keywords: ["nutella", "nussnougatcreme"], emoji: "🍫" },
  { keywords: ["gummibär", "gummibärchen", "weingummi", "fruchtgummi"], emoji: "🍬" },
  { keywords: ["bonbon", "karamell", "lutschbonbon"], emoji: "🍬" },
  { keywords: ["keks", "kekse", "gebäck", "plätzchen", "waffel"], emoji: "🍪" },
  { keywords: ["kuchen", "torte", "muffin", "brownie"], emoji: "🎂" },
  { keywords: ["chips", "flips", "popcorn", "erdnussflips"], emoji: "🍟" },
  { keywords: ["marmelade", "konfitüre", "gelee"], emoji: "🍓" },
  { keywords: ["honig"], emoji: "🍯" },
  { keywords: ["zucker", "puderzucker", "vanillezucker"], emoji: "🍬" },

  // ── Nüsse & Trockenfrüchte ────────────────────────────────────────────────
  { keywords: ["erdnuss", "erdnüsse", "erdnussbutter"], emoji: "🥜" },
  { keywords: ["mandel", "mandeln", "cashew", "walnuss", "haselnuss", "pistazie"], emoji: "🥜" },
  { keywords: ["nuss", "nüsse", "mixed nuts"], emoji: "🥜" },
  { keywords: ["rosinen", "cranberry", "datteln", "feigen"], emoji: "🍇" },

  // ── Gemüse ────────────────────────────────────────────────────────────────
  { keywords: ["tomate", "tomaten", "cherrytomaten", "rispentomaten"], emoji: "🍅" },
  { keywords: ["karotte", "karotten", "möhre", "möhren", "baby-karotten"], emoji: "🥕" },
  { keywords: ["gurke", "gurken", "salatgurke", "einlegegurke"], emoji: "🥒" },
  { keywords: ["paprika", "peperoni", "chili"], emoji: "🫑" },
  { keywords: ["zwiebel", "zwiebeln", "rote zwiebel", "schalotte"], emoji: "🧅" },
  { keywords: ["knoblauch", "knoblauchzehe"], emoji: "🧄" },
  { keywords: ["kartoffel", "kartoffeln", "süßkartoffel", "yam"], emoji: "🥔" },
  { keywords: ["brokkoli", "broccoli"], emoji: "🥦" },
  { keywords: ["mais", "maiskolben", "babymais"], emoji: "🌽" },
  { keywords: ["aubergine"], emoji: "🍆" },
  { keywords: ["avocado", "avocados"], emoji: "🥑" },
  { keywords: ["champignon", "pilz", "pilze", "pfifferling", "steinpilz", "shiitake"], emoji: "🍄" },
  { keywords: ["spinat", "feldsalat", "rucola", "mangold"], emoji: "🥬" },
  { keywords: ["eisberg", "romana", "lollo"], emoji: "🥗" },
  { keywords: ["salat", "blattsalat", "kopfsalat"], emoji: "🥗" },
  { keywords: ["kürbis", "hokkaido", "butternut"], emoji: "🎃" },
  { keywords: ["zucchini", "zucchinis"], emoji: "🥒" },
  { keywords: ["sellerie", "staudensellerie"], emoji: "🌿" },
  { keywords: ["lauch", "porree"], emoji: "🌿" },
  { keywords: ["blumenkohl", "romanesco", "kohlrabi", "rotkohl", "weißkohl", "spitzkohl", "wirsing"], emoji: "🥬" },
  { keywords: ["spargel", "asparagus"], emoji: "🌿" },
  { keywords: ["erbse", "erbsen", "zuckerschoten", "bohne", "bohnen", "linsen", "kichererbsen"], emoji: "🫘" },
  { keywords: ["ingwer", "kurkuma"], emoji: "🫚" },
  { keywords: ["rote bete", "rübe", "pastinake"], emoji: "🥕" },

  // ── Obst ──────────────────────────────────────────────────────────────────
  { keywords: ["erdbeere", "erdbeeren"], emoji: "🍓" },
  { keywords: ["himbeere", "himbeeren", "brombeere", "brombeeren"], emoji: "🍓" },
  { keywords: ["heidelbeere", "heidelbeeren", "blaubeere", "blaubeeren"], emoji: "🫐" },
  { keywords: ["kirsche", "kirschen", "sauerkirsche"], emoji: "🍒" },
  { keywords: ["traube", "trauben", "weintraube", "weintrauben"], emoji: "🍇" },
  { keywords: ["wassermelone", "honigmelone", "cantaloupe"], emoji: "🍈" },
  { keywords: ["melone"], emoji: "🍈" },
  { keywords: ["pfirsich", "nektarine"], emoji: "🍑" },
  { keywords: ["pflaume", "zwetschge", "zwetschgen"], emoji: "🍑" },
  { keywords: ["aprikose", "aprikosen"], emoji: "🍑" },
  { keywords: ["mango", "mangos"], emoji: "🥭" },
  { keywords: ["ananas"], emoji: "🍍" },
  { keywords: ["kiwi", "kiwis"], emoji: "🥝" },
  { keywords: ["mandarine", "clementine", "satsuma"], emoji: "🍊" },
  { keywords: ["orange", "orangen"], emoji: "🍊" },
  { keywords: ["zitrone", "zitronen"], emoji: "🍋" },
  { keywords: ["limette", "limetten"], emoji: "🍋" },
  { keywords: ["grapefruit"], emoji: "🍊" },
  { keywords: ["banane", "bananen"], emoji: "🍌" },
  { keywords: ["birne", "birnen"], emoji: "🍐" },
  { keywords: ["apfel", "äpfel", "granny smith", "braeburn"], emoji: "🍎" },

  // ── Fleisch & Wurst ───────────────────────────────────────────────────────
  { keywords: ["hähnchenbrustfilet", "hühnerbrust", "chicken breast"], emoji: "🍗" },
  { keywords: ["hähnchen", "hühnchen", "huhn", "poularde", "geflügel"], emoji: "🍗" },
  { keywords: ["hackfleisch", "gehacktes", "bolognese"], emoji: "🥩" },
  { keywords: ["rindfleisch", "rindersteak", "entrecôte", "rumpsteak"], emoji: "🥩" },
  { keywords: ["schweinefleisch", "schweinekotelett", "schweineschnitzel"], emoji: "🥩" },
  { keywords: ["steak", "filet", "kotelett", "schnitzel", "braten"], emoji: "🥩" },
  { keywords: ["fleisch"], emoji: "🥩" },
  { keywords: ["speck", "bacon"], emoji: "🥓" },
  { keywords: ["schinken", "kochschinken", "serrano", "prosciutto"], emoji: "🍖" },
  { keywords: ["bratwurst", "currywurst", "weißwurst", "knackwurst"], emoji: "🌭" },
  { keywords: ["salami", "pepperoni", "chorizo"], emoji: "🌭" },
  { keywords: ["wurst", "würstchen", "aufschnitt"], emoji: "🌭" },

  // ── Fisch & Meeresfrüchte ─────────────────────────────────────────────────
  { keywords: ["lachs", "lachsfilet", "räucherlachs"], emoji: "🐟" },
  { keywords: ["thunfisch", "thunfischdose"], emoji: "🐟" },
  { keywords: ["forelle", "kabeljau", "tilapia", "pangasius", "seelachs"], emoji: "🐟" },
  { keywords: ["fischstäbchen", "fischfilet"], emoji: "🐟" },
  { keywords: ["fisch"], emoji: "🐟" },
  { keywords: ["garnele", "garnelen", "shrimps", "crevetten"], emoji: "🍤" },
  { keywords: ["muschel", "muscheln", "tintenfisch", "calamari"], emoji: "🦑" },

  // ── Backwaren & Getreide ──────────────────────────────────────────────────
  { keywords: ["vollkornbrot", "körnerbrot", "roggenbrot", "sauerteigbrot"], emoji: "🍞" },
  { keywords: ["toastbrot", "toast"], emoji: "🍞" },
  { keywords: ["baguette", "ciabatta", "fladenbrot", "pita"], emoji: "🥖" },
  { keywords: ["brötchen", "semmel", "croissant", "bagel"], emoji: "🥐" },
  { keywords: ["brot"], emoji: "🍞" },
  { keywords: ["mehl", "weizenmehl", "dinkelmehl"], emoji: "🌾" },
  { keywords: ["haferflocken", "oats", "porridge", "müsli", "granola"], emoji: "🥣" },
  { keywords: ["cornflakes", "cerealien", "flakes"], emoji: "🥣" },
  { keywords: ["spaghetti", "penne", "fusilli", "rigatoni", "tagliatelle", "lasagne"], emoji: "🍝" },
  { keywords: ["nudel", "nudeln", "pasta"], emoji: "🍝" },
  { keywords: ["reis", "jasminreis", "basmatireis", "risotto"], emoji: "🍚" },
  { keywords: ["quinoa", "couscous", "bulgur", "hirse"], emoji: "🌾" },

  // ── Gewürze & Öle ─────────────────────────────────────────────────────────
  { keywords: ["olivenöl", "rapsöl", "sonnenblumenöl", "kokosöl", "sesamöl"], emoji: "🫙" },
  { keywords: ["öl"], emoji: "🫙" },
  { keywords: ["balsamico", "weinessig", "apfelessig"], emoji: "🫙" },
  { keywords: ["essig"], emoji: "🫙" },
  { keywords: ["salz", "meersalz", "himalayasalz"], emoji: "🧂" },
  { keywords: ["pfeffer", "paprikapulver", "cayenne", "chilipulver", "curry", "kumin", "zimt", "koriander", "oregano", "thymian", "basilikum", "rosmarin"], emoji: "🌶️" },
  { keywords: ["ketchup", "tomatensauce", "tomatenmark", "passata"], emoji: "🍅" },
  { keywords: ["senf", "dijon"], emoji: "🫙" },
  { keywords: ["mayonnaise", "mayo"], emoji: "🫙" },
  { keywords: ["sojasoße", "sojasauce", "worcester"], emoji: "🫙" },
  { keywords: ["backpulver", "hefe", "natron", "speisestärke", "gelatine"], emoji: "🌾" },
  { keywords: ["vanille", "vanilleschote"], emoji: "🫙" },

  // ── Tiefkühl ──────────────────────────────────────────────────────────────
  { keywords: ["tiefkühl", "tk-", "gefroren", "frozen"], emoji: "❄️" },

  // ── Konserven & Gläser ────────────────────────────────────────────────────
  { keywords: ["dose", "konserve", "dosentomate", "dosenerbsen", "dosenmais"], emoji: "🥫" },

  // ── Hygiene & Haushalt ────────────────────────────────────────────────────
  { keywords: ["toilettenpapier", "klopapier", "tempos", "taschentuch"], emoji: "🧻" },
  { keywords: ["küchenpapier", "küchenrolle"], emoji: "🧻" },
  { keywords: ["waschmittel", "weichspüler"], emoji: "🧴" },
  { keywords: ["spülmittel", "spülmaschinenreiniger", "spültabs"], emoji: "🧴" },
  { keywords: ["putzmittel", "allzweckreiniger", "badreiniger", "wc-reiniger"], emoji: "🧴" },
  { keywords: ["zahnpasta", "zahnbürste", "zahnseide", "mundwasser"], emoji: "🪥" },
  { keywords: ["shampoo", "duschgel", "bodylotion", "deo", "deodorant"], emoji: "🧴" },
  { keywords: ["seife", "handseife", "flüssigseife"], emoji: "🧼" },
  { keywords: ["rasierer", "rasierklinge", "rasierschaum"], emoji: "🪒" },
  { keywords: ["damenbinde", "tampon", "menstruationsbecher"], emoji: "🩸" },
  { keywords: ["windel", "windeln", "babywindel"], emoji: "👶" },
  { keywords: ["müllbeutel", "mülltüte", "abfallsäcke"], emoji: "🗑️" },
  { keywords: ["alufolie", "frischhaltefolie", "backpapier", "pergamentpapier"], emoji: "📦" },
  { keywords: ["gefrierbeutel", "ziploc", "zip-beutel"], emoji: "📦" },
  { keywords: ["schwamm", "spülschwamm", "brillopad"], emoji: "🧽" },

  // ── Baby & Kinder ─────────────────────────────────────────────────────────
  { keywords: ["babynahrung", "brei", "babymilch", "anfangsmilch"], emoji: "🍼" },
];

/**
 * Returns the best-matching emoji for a shopping item name.
 * Checks longer/more-specific keywords first to avoid false positives.
 */
export function getShoppingEmoji(name: string): string {
  const lower = name.toLowerCase().trim();

  for (const entry of EMOJI_MAP) {
    for (const keyword of entry.keywords) {
      // Word-boundary aware match:
      // keyword must appear at start, after a space/hyphen, or as the full word
      const escaped = keyword.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const regex   = new RegExp(`(^|[\\s\\-/,])${escaped}($|[\\s\\-/,])`, "i");
      if (regex.test(lower) || lower === keyword) return entry.emoji;
    }
  }

  // Broad category fallbacks
  if (/gemüse|kraut|kresse|sprossen/.test(lower)) return "🥬";
  if (/obst|frucht|beere/.test(lower))             return "🍎";
  if (/fleisch|filet|braten/.test(lower))          return "🥩";
  if (/fisch|meeresfrüchte/.test(lower))           return "🐟";
  if (/back|bäcker/.test(lower))                   return "🍞";
  if (/getränk|drink/.test(lower))                 return "🥤";
  if (/snack/.test(lower))                         return "🍿";
  if (/bio|organic/.test(lower))                   return "🌱";

  return "🛒";
}
