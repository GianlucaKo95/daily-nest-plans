/**
 * Maps shopping item names to fitting emojis.
 * Matches German and common terms via keyword lookup.
 * Falls back to a category icon if no specific match found.
 */

const EMOJI_MAP: Array<{ keywords: string[]; emoji: string }> = [
  // Gemüse
  { keywords: ["tomate", "tomaten"], emoji: "🍅" },
  { keywords: ["karotte", "karotten", "möhre", "möhren"], emoji: "🥕" },
  { keywords: ["gurke", "gurken"], emoji: "🥒" },
  { keywords: ["salat", "eisberg", "rucola", "feldsalat"], emoji: "🥗" },
  { keywords: ["paprika"], emoji: "🫑" },
  { keywords: ["zwiebel", "zwiebeln", "schalotte"], emoji: "🧅" },
  { keywords: ["knoblauch"], emoji: "🧄" },
  { keywords: ["kartoffel", "kartoffeln", "knolle"], emoji: "🥔" },
  { keywords: ["brokkoli"], emoji: "🥦" },
  { keywords: ["mais"], emoji: "🌽" },
  { keywords: ["erbsen", "erbse"], emoji: "🟢" },
  { keywords: ["spinat"], emoji: "🌿" },
  { keywords: ["champignon", "pilz", "pilze", "pilzen"], emoji: "🍄" },
  { keywords: ["avocado"], emoji: "🥑" },
  { keywords: ["aubergine"], emoji: "🍆" },
  { keywords: ["zucchini"], emoji: "🥒" },
  { keywords: ["sellerie"], emoji: "🌿" },
  { keywords: ["lauch", "porree"], emoji: "🌿" },
  { keywords: ["kohlrabi", "blumenkohl", "kohl", "rotkohl", "weißkohl"], emoji: "🥬" },
  { keywords: ["kürbis"], emoji: "🎃" },
  { keywords: ["ingwer"], emoji: "🫚" },

  // Obst
  { keywords: ["apfel", "äpfel"], emoji: "🍎" },
  { keywords: ["birne", "birnen"], emoji: "🍐" },
  { keywords: ["banane", "bananen"], emoji: "🍌" },
  { keywords: ["erdbeere", "erdbeeren"], emoji: "🍓" },
  { keywords: ["kirsche", "kirschen"], emoji: "🍒" },
  { keywords: ["traube", "trauben", "weintraube"], emoji: "🍇" },
  { keywords: ["orange", "orangen", "mandarine", "clementine"], emoji: "🍊" },
  { keywords: ["zitrone", "zitronen"], emoji: "🍋" },
  { keywords: ["limette", "limetten"], emoji: "🍋" },
  { keywords: ["ananas"], emoji: "🍍" },
  { keywords: ["mango", "mangos"], emoji: "🥭" },
  { keywords: ["melone", "wassermelone", "honigmelone"], emoji: "🍈" },
  { keywords: ["heidelbeere", "blaubeere"], emoji: "🫐" },
  { keywords: ["kiwi"], emoji: "🥝" },
  { keywords: ["pfirsich", "nektarine"], emoji: "🍑" },
  { keywords: ["pflaume", "zwetschge"], emoji: "🍑" },

  // Fleisch & Fisch
  { keywords: ["hähnchen", "hühnchen", "huhn", "chicken", "geflügel"], emoji: "🍗" },
  { keywords: ["rind", "rindfleisch", "steak", "hackfleisch", "hack"], emoji: "🥩" },
  { keywords: ["schwein", "schweinefleisch", "schnitzel", "kotelett"], emoji: "🥩" },
  { keywords: ["wurst", "würstchen", "bratwurst", "salami"], emoji: "🌭" },
  { keywords: ["speck", "bacon"], emoji: "🥓" },
  { keywords: ["schinken"], emoji: "🍖" },
  { keywords: ["lachs", "fisch", "thunfisch", "forelle", "kabeljau"], emoji: "🐟" },
  { keywords: ["garnele", "garnelen", "shrimp"], emoji: "🍤" },
  { keywords: ["ei", "eier"], emoji: "🥚" },

  // Milchprodukte
  { keywords: ["milch"], emoji: "🥛" },
  { keywords: ["käse", "parmesan", "mozzarella", "gouda", "emmentaler"], emoji: "🧀" },
  { keywords: ["butter"], emoji: "🧈" },
  { keywords: ["joghurt", "yoghurt"], emoji: "🥛" },
  { keywords: ["sahne", "schlagsahne", "crème"], emoji: "🥛" },
  { keywords: ["quark", "frischkäse"], emoji: "🧀" },

  // Backwaren & Getreide
  { keywords: ["brot", "brötchen", "toast", "baguette"], emoji: "🍞" },
  { keywords: ["mehl"], emoji: "🌾" },
  { keywords: ["reis"], emoji: "🍚" },
  { keywords: ["nudel", "nudeln", "pasta", "spaghetti", "penne"], emoji: "🍝" },
  { keywords: ["haferflocken", "müsli", "cornflakes", "cerealien"], emoji: "🥣" },

  // Gewürze & Öle
  { keywords: ["salz"], emoji: "🧂" },
  { keywords: ["pfeffer"], emoji: "🌶️" },
  { keywords: ["öl", "olivenöl", "sonnenblumenöl"], emoji: "🫙" },
  { keywords: ["essig"], emoji: "🫙" },
  { keywords: ["zucker"], emoji: "🍬" },
  { keywords: ["ketchup", "senf", "mayo", "mayonnaise", "soße"], emoji: "🍶" },
  { keywords: ["honig"], emoji: "🍯" },
  { keywords: ["marmelade", "konfitüre"], emoji: "🍓" },
  { keywords: ["nutella", "aufstrich", "nussnougatcreme"], emoji: "🍫" },

  // Getränke
  { keywords: ["wasser", "mineralwasser"], emoji: "💧" },
  { keywords: ["saft", "orangensaft", "apfelsaft"], emoji: "🧃" },
  { keywords: ["kaffee"], emoji: "☕" },
  { keywords: ["tee"], emoji: "🍵" },
  { keywords: ["bier"], emoji: "🍺" },
  { keywords: ["wein"], emoji: "🍷" },
  { keywords: ["cola", "limonade", "limo", "fanta", "sprite"], emoji: "🥤" },
  { keywords: ["smoothie"], emoji: "🥤" },

  // Tiefkühl & Konserven
  { keywords: ["tiefkühl", "gefroren", "tk-"], emoji: "❄️" },
  { keywords: ["dose", "konserve", "bohnen", "linsen", "kichererbsen"], emoji: "🥫" },

  // Haushalt & Hygiene
  { keywords: ["toilettenpapier", "klopapier"], emoji: "🧻" },
  { keywords: ["waschmittel", "spülmittel", "putzmittel"], emoji: "🧴" },
  { keywords: ["zahnpasta", "zahnbürste"], emoji: "🪥" },
  { keywords: ["shampoo", "duschgel", "seife"], emoji: "🧼" },
  { keywords: ["taschentuch", "tempotaschentuch"], emoji: "🤧" },
  { keywords: ["müllbeutel", "mülltüte"], emoji: "🗑️" },
  { keywords: ["alufolie", "frischhaltefolie", "backpapier"], emoji: "📦" },
  { keywords: ["schwamm"], emoji: "🧽" },

  // Süßes & Snacks
  { keywords: ["schokolade", "schoki"], emoji: "🍫" },
  { keywords: ["chips", "flips", "snack"], emoji: "🍟" },
  { keywords: ["keks", "kekse", "gebäck", "kuchen"], emoji: "🍪" },
  { keywords: ["eis", "eiscreme"], emoji: "🍦" },
  { keywords: ["gummibär", "gummibärchen", "süßigkeit"], emoji: "🍬" },
  { keywords: ["nuss", "nüsse", "mandel", "cashew", "erdnuss"], emoji: "🥜" },
];

export function getShoppingEmoji(name: string): string {
  const lower = name.toLowerCase().trim();

  for (const entry of EMOJI_MAP) {
    for (const keyword of entry.keywords) {
      if (lower.includes(keyword)) return entry.emoji;
    }
  }

  // Category fallback based on broad patterns
  if (/gemüse|kraut|kresse/.test(lower)) return "🥬";
  if (/obst|frucht/.test(lower)) return "🍎";
  if (/fleisch|filet|braten/.test(lower)) return "🥩";
  if (/fisch|meeresfrüchte/.test(lower)) return "🐟";
  if (/milch|molke|käse/.test(lower)) return "🥛";
  if (/brot|back/.test(lower)) return "🍞";
  if (/getränk|drink/.test(lower)) return "🥤";

  // Generic fallback
  return "🛒";
}
