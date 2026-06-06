/**
 * Maps shopping item names to fitting emojis.
 * Word-boundary aware matching — longer/more-specific keywords first.
 */

const EMOJI_MAP: Array<{ keywords: string[]; emoji: string }> = [
  // ── Getränke (spezifisch zuerst) ─────────────────────────────────────────
  { keywords: ["eistee", "ice tea", "icetea"], emoji: "🧋" },
  { keywords: ["eiskaffee"], emoji: "☕" },
  { keywords: ["orangensaft", "apfelsaft", "traubensaft", "multivitaminsaft", "maracujasaft", "ananassaft", "tomatensaft", "kirschsaft", "grapefruitsaft"], emoji: "🧃" },
  { keywords: ["saft", "nektar", "fruchtsaft"], emoji: "🧃" },
  { keywords: ["mineralwasser", "sprudelwasser", "tafelwasser", "quellwasser", "stilleswater"], emoji: "💧" },
  { keywords: ["wasser"], emoji: "💧" },
  { keywords: ["espresso", "cappuccino", "latte macchiato", "americano", "filterkaffee", "instantkaffee", "kaffeepads", "kaffeekapseln"], emoji: "☕" },
  { keywords: ["kaffee"], emoji: "☕" },
  { keywords: ["grüntee", "kamillentee", "pfefferminztee", "schwarztee", "früchtetee", "chai", "matcha", "rooibos", "ingwertee"], emoji: "🍵" },
  { keywords: ["tee"], emoji: "🍵" },
  { keywords: ["pils", "weizenbier", "radler", "alkoholfreies bier", "craftbeer", "ipa"], emoji: "🍺" },
  { keywords: ["bier"], emoji: "🍺" },
  { keywords: ["rotwein", "weißwein", "rosé", "sekt", "prosecco", "champagner", "cava", "glühwein"], emoji: "🍷" },
  { keywords: ["wein "], emoji: "🍷" }, // trailing space prevents matching "weingummi"
  { keywords: ["cola", "fanta", "sprite", "limonade", "limo", "energy drink", "energydrink", "isotonisch", "sportgetränk", "eistee-dose"], emoji: "🥤" },
  { keywords: ["smoothie", "shake", "protein shake", "proteinshake"], emoji: "🥤" },
  { keywords: ["hafermilch", "mandelmilch", "sojamilch", "kokosmilch", "reismilch", "erbsenmilch", "oatmilk"], emoji: "🥛" },
  { keywords: ["milch", "vollmilch", "fettarme milch", "h-milch"], emoji: "🥛" },
  { keywords: ["kakao", "trinkschokolade", "hot chocolate"], emoji: "🍫" },

  // ── Milchprodukte ─────────────────────────────────────────────────────────
  { keywords: ["frischkäse", "doppelrahmfrischkäse", "philadelphia"], emoji: "🧀" },
  { keywords: ["parmesan", "mozzarella", "gouda", "emmentaler", "cheddar", "camembert", "brie", "feta", "gorgonzola", "gruyère", "manchego", "ricotta", "mascarpone", "hüttenkäse"], emoji: "🧀" },
  { keywords: ["käse", "schmelzkäse", "scheibenkäse"], emoji: "🧀" },
  { keywords: ["schlagsahne", "sahne", "crème fraîche", "schmand", "sauerrahm", "saure sahne"], emoji: "🥛" },
  { keywords: ["griechischer joghurt", "naturjoghurt", "fruchtjoghurt", "skyr", "ayran", "kefir"], emoji: "🥛" },
  { keywords: ["joghurt", "yoghurt", "jogurt"], emoji: "🥛" },
  { keywords: ["quark", "magerquark", "speisequark"], emoji: "🧀" },
  { keywords: ["butter", "margarine", "pflanzenbutter", "ghee", "butterschmalz"], emoji: "🧈" },
  { keywords: ["milchreis", "pudding", "wackelpudding", "panna cotta"], emoji: "🍮" },

  // ── Eier ──────────────────────────────────────────────────────────────────
  { keywords: ["hühnerei", "wachtelei", "freilandeier", "bioeier"], emoji: "🥚" },
  { keywords: ["eier"], emoji: "🥚" },
  { keywords: ["ei"], emoji: "🥚" },

  // ── Eis & Dessert ─────────────────────────────────────────────────────────
  { keywords: ["speiseeis", "eiscreme", "frozen yogurt", "sorbet", "gelato", "magnum", "cornetto"], emoji: "🍦" },
  { keywords: ["eis"], emoji: "🍦" },
  { keywords: ["schokolade", "schokoladenriegel", "schoki", "vollmilchschokolade", "zartbitterschokolade", "weisse schokolade"], emoji: "🍫" },
  { keywords: ["nutella", "nussnougatcreme", "aufstrich"], emoji: "🍫" },
  { keywords: ["gummibär", "gummibärchen", "weingummi", "fruchtgummi", "lakritz", "salzstangen", "haribo", "trolli", "katjes", "picco", "balla", "starmix", "goldbären", "colorado", "nimm2", "mamba"], emoji: "🍬" },
  { keywords: ["bonbon", "karamell", "lutschbonbon", "toffee", "fudge", "brause"], emoji: "🍬" },
  { keywords: ["keks", "kekse", "gebäck", "plätzchen", "waffel", "leibniz", "oreo", "butterkeks", "zuckeraugen", "spritzgebäck", "shortbread", "amaretti", "kipferl", "makrone"], emoji: "🍪" },
  { keywords: ["kuchen", "torte", "muffin", "brownie", "cheesecake", "tiramisu", "strudel", "gugelhupf", "baumkuchen"], emoji: "🎂" },
  { keywords: ["marzipan", "fondant", "zuckerguss", "glasur", "tortenguss", "blütenpaste", "zuckerperlen", "zuckerstreusel", "schokostreusel", "backdeko", "lebensmittelfarbe", "esspapier"], emoji: "🎂" },
  { keywords: ["trinkpäckchen", "trinkpäckcher", "capri sun", "capri-sun", "kindersaft", "fruchtsaftgetränk"], emoji: "🧃" },
  { keywords: ["chips", "flips", "pringles", "erdnussflips", "popcorn", "salzstange", "cracker", "reiswaffel", "maiswaffel"], emoji: "🍟" },
  { keywords: ["marmelade", "konfitüre", "gelee", "hagebuttenmarmelade"], emoji: "🍓" },
  { keywords: ["honig", "ahornsirup", "agavendicksaft", "zuckerrübensirup"], emoji: "🍯" },
  { keywords: ["puderzucker", "vanillezucker", "kandiszucker", "rohrzucker", "kokosblütenzucker"], emoji: "🍬" },
  { keywords: ["zucker"], emoji: "🍬" },
  { keywords: ["schokostreusel", "zuckerstreusel", "backdeko"], emoji: "🎂" },

  // ── Nüsse & Trockenfrüchte ────────────────────────────────────────────────
  { keywords: ["erdnussbutter", "erdnusspaste"], emoji: "🥜" },
  { keywords: ["erdnuss", "erdnüsse"], emoji: "🥜" },
  { keywords: ["mandel", "mandeln", "cashew", "walnuss", "haselnuss", "pistazie", "pekan", "macadamia", "paranuss", "kokosnuss", "kokosraspel"], emoji: "🥜" },
  { keywords: ["nuss", "nüsse", "mixed nuts", "nussmix"], emoji: "🥜" },
  { keywords: ["rosinen", "sultaninen", "cranberry", "datteln", "feigen", "aprikose getrocknet", "pflaume getrocknet", "mango getrocknet"], emoji: "🍇" },
  { keywords: ["trockenfrüchte", "dörrfrüchte"], emoji: "🍇" },
  { keywords: ["samen", "leinsamen", "chiasamen", "sonnenblumenkerne", "kürbiskerne", "sesam", "mohn", "hanfsamen", "flohsamenschalen"], emoji: "🌱" },

  // ── Gemüse ────────────────────────────────────────────────────────────────
  { keywords: ["cherrytomaten", "rispentomaten", "flaschentomaten", "eiertomaten", "cocktailtomaten"], emoji: "🍅" },
  { keywords: ["tomate", "tomaten"], emoji: "🍅" },
  { keywords: ["baby-karotten", "karotten", "möhren", "pastinake"], emoji: "🥕" },
  { keywords: ["karotte", "möhre"], emoji: "🥕" },
  { keywords: ["salatgurke", "snackgurke", "einlegegurke", "gurken"], emoji: "🥒" },
  { keywords: ["gurke"], emoji: "🥒" },
  { keywords: ["paprika", "peperoni", "chili", "jalapeno", "habanero"], emoji: "🫑" },
  { keywords: ["rote zwiebel", "frühlingszwiebel", "schalotte", "zwiebeln"], emoji: "🧅" },
  { keywords: ["zwiebel"], emoji: "🧅" },
  { keywords: ["knoblauchzehe", "knoblauchpaste", "knoblauchpulver"], emoji: "🧄" },
  { keywords: ["knoblauch"], emoji: "🧄" },
  { keywords: ["süßkartoffel", "yam", "kartoffeln"], emoji: "🥔" },
  { keywords: ["kartoffel"], emoji: "🥔" },
  { keywords: ["brokkoli", "broccoli"], emoji: "🥦" },
  { keywords: ["maiskolben", "babymais", "popcornmais"], emoji: "🌽" },
  { keywords: ["mais"], emoji: "🌽" },
  { keywords: ["aubergine", "zucchini", "zucchinis"], emoji: "🍆" },
  { keywords: ["avocados"], emoji: "🥑" },
  { keywords: ["avocado"], emoji: "🥑" },
  { keywords: ["champignon", "pfifferling", "steinpilz", "shiitake", "austernpilz", "enoki", "kräuterseitling", "pilze"], emoji: "🍄" },
  { keywords: ["pilz"], emoji: "🍄" },
  { keywords: ["feldsalat", "rucola", "mangold", "spinat", "blattspinat", "tiefkühlspinat"], emoji: "🥬" },
  { keywords: ["eisberg", "romano", "lollo", "kopfsalat", "blattsalat", "endivie", "radicchio"], emoji: "🥗" },
  { keywords: ["salat"], emoji: "🥗" },
  { keywords: ["hokkaido", "butternut", "spaghettikusis", "kürbis"], emoji: "🎃" },
  { keywords: ["staudensellerie", "knollensellerie", "sellerie"], emoji: "🌿" },
  { keywords: ["lauch", "porree"], emoji: "🌿" },
  { keywords: ["blumenkohl", "romanesco", "kohlrabi", "rotkohl", "weißkohl", "spitzkohl", "wirsing", "rosenkohl", "pak choi", "chinakohl"], emoji: "🥬" },
  { keywords: ["grüner spargel", "weißer spargel", "spargel"], emoji: "🌿" },
  { keywords: ["zuckerschoten", "kichererbsen", "linsen", "erbsen", "bohnen", "kidneybohnen", "schwarze bohnen", "weiße bohnen", "mungobohnen"], emoji: "🫘" },
  { keywords: ["ingwer", "galgant"], emoji: "🫚" },
  { keywords: ["kurkuma", "gewürzgurken", "kapern", "artischocke", "fenchel", "rote bete", "rübe", "radieschen", "rettich", "meerrettich"], emoji: "🥕" },
  { keywords: ["maistortilla", "wraps", "tortilla"], emoji: "🌮" },
  { keywords: ["tofu", "tempeh", "seitan", "jackfruit"], emoji: "🌱" },
  { keywords: ["sprossen", "kresse", "microgreens", "alfalfa"], emoji: "🌱" },

  // ── Obst ──────────────────────────────────────────────────────────────────
  { keywords: ["erdbeeren"], emoji: "🍓" },
  { keywords: ["erdbeere"], emoji: "🍓" },
  { keywords: ["himbeeren", "brombeeren", "johannisbeeren", "stachelbeeren"], emoji: "🍓" },
  { keywords: ["himbeere", "brombeere"], emoji: "🍓" },
  { keywords: ["heidelbeeren", "blaubeeren", "aroniabeeren"], emoji: "🫐" },
  { keywords: ["heidelbeere", "blaubeere"], emoji: "🫐" },
  { keywords: ["kirschen", "sauerkirschen", "schattenmorellen"], emoji: "🍒" },
  { keywords: ["kirsche"], emoji: "🍒" },
  { keywords: ["weintrauben", "trauben", "kernlose trauben"], emoji: "🍇" },
  { keywords: ["traube"], emoji: "🍇" },
  { keywords: ["wassermelone", "honigmelone", "cantaloupe", "galia-melone"], emoji: "🍈" },
  { keywords: ["melone"], emoji: "🍈" },
  { keywords: ["nektarine", "pfirsich"], emoji: "🍑" },
  { keywords: ["zwetschge", "zwetschgen", "pflaumen"], emoji: "🍑" },
  { keywords: ["aprikosen"], emoji: "🍑" },
  { keywords: ["aprikose"], emoji: "🍑" },
  { keywords: ["mangos"], emoji: "🥭" },
  { keywords: ["mango"], emoji: "🥭" },
  { keywords: ["ananas"], emoji: "🍍" },
  { keywords: ["kiwi", "kiwis", "kiwi gelb"], emoji: "🥝" },
  { keywords: ["clementine", "mandarine", "satsuma", "tangerine"], emoji: "🍊" },
  { keywords: ["orangen", "blutorangen"], emoji: "🍊" },
  { keywords: ["orange"], emoji: "🍊" },
  { keywords: ["zitronen", "bio-zitronen"], emoji: "🍋" },
  { keywords: ["zitrone"], emoji: "🍋" },
  { keywords: ["limetten"], emoji: "🍋" },
  { keywords: ["limette"], emoji: "🍋" },
  { keywords: ["grapefruit", "pomelo"], emoji: "🍊" },
  { keywords: ["bananen", "reife bananen"], emoji: "🍌" },
  { keywords: ["banane"], emoji: "🍌" },
  { keywords: ["birnen", "williams birne", "conference birne"], emoji: "🍐" },
  { keywords: ["birne"], emoji: "🍐" },
  { keywords: ["äpfel", "braeburn", "granny smith", "gala", "pink lady", "jonagold", "cox"], emoji: "🍎" },
  { keywords: ["apfel"], emoji: "🍎" },
  { keywords: ["feige", "feigen", "granatapfel", "sternfrucht", "lychee", "longan", "drachenfrucht", "physalis", "passionsfrucht", "guave", "papaya", "jackfrucht"], emoji: "🍎" },
  { keywords: ["kokosnuss", "kokos"], emoji: "🥥" },

  // ── Fleisch & Wurst ───────────────────────────────────────────────────────
  { keywords: ["hähnchenbrustfilet", "hühnerbrust", "chicken breast", "putenbrust", "putenfilet"], emoji: "🍗" },
  { keywords: ["hähnchen", "hühnchen", "huhn", "geflügel", "poularde", "ente", "gans", "truthahn", "wachtel"], emoji: "🍗" },
  { keywords: ["hackfleisch", "gehacktes", "gemischtes hack", "rinderhack", "schweinehack"], emoji: "🥩" },
  { keywords: ["rindersteak", "entrecôte", "rumpsteak", "t-bone", "ribeye", "rinderbraten", "tafelspitz", "rindergulasch"], emoji: "🥩" },
  { keywords: ["schweinekotelett", "schweineschnitzel", "schweinebauch", "schweinelende", "spanferkel"], emoji: "🥩" },
  { keywords: ["steak", "filet", "kotelett", "schnitzel", "braten", "gulasch", "ragout"], emoji: "🥩" },
  { keywords: ["lammfleisch", "lammkoteletts", "lammkeule", "lammrack"], emoji: "🥩" },
  { keywords: ["fleisch", "rindfleisch", "schweinefleisch"], emoji: "🥩" },
  { keywords: ["speck", "bacon", "pancetta", "bauchspeck"], emoji: "🥓" },
  { keywords: ["kochschinken", "serrano", "prosciutto", "parmaschinken", "schwarzwälder schinken"], emoji: "🍖" },
  { keywords: ["schinken"], emoji: "🍖" },
  { keywords: ["bratwurst", "currywurst", "weißwurst", "knackwurst", "bockwurst", "wiener würstchen", "frankfurter"], emoji: "🌭" },
  { keywords: ["salami", "pepperoni", "chorizo", "mettwurst", "leberwurst", "blutwurst", "mortadella"], emoji: "🌭" },
  { keywords: ["wurst", "würstchen", "aufschnitt", "lyoner", "bierwurst"], emoji: "🌭" },
  { keywords: ["patty", "burger patty", "veggie burger", "beyond meat"], emoji: "🍔" },

  // ── Fisch & Meeresfrüchte ─────────────────────────────────────────────────
  { keywords: ["räucherlachs", "lachsfilet", "lachsforelle"], emoji: "🐟" },
  { keywords: ["lachs"], emoji: "🐟" },
  { keywords: ["thunfischdose", "thunfisch in öl", "thunfisch in wasser"], emoji: "🐟" },
  { keywords: ["thunfisch"], emoji: "🐟" },
  { keywords: ["forelle", "kabeljau", "tilapia", "pangasius", "seelachs", "dorsch", "zander", "barsch", "wolfsbarsch", "dorade", "heilbutt", "scholle", "hering", "makrele", "sardine", "sardellen"], emoji: "🐟" },
  { keywords: ["fischstäbchen", "fischfilet", "fischburger"], emoji: "🐟" },
  { keywords: ["fisch"], emoji: "🐟" },
  { keywords: ["garnele", "garnelen", "shrimps", "crevetten", "scampi", "hummer", "languste"], emoji: "🍤" },
  { keywords: ["muscheln", "miesmuscheln", "jakobsmuscheln", "austern"], emoji: "🦑" },
  { keywords: ["tintenfisch", "calamari", "oktopus", "krake", "kalmar"], emoji: "🦑" },
  { keywords: ["kaviar", "rogen", "surimi", "krabben"], emoji: "🦞" },

  // ── Backwaren & Getreide ──────────────────────────────────────────────────
  { keywords: ["vollkornbrot", "körnerbrot", "roggenbrot", "sauerteigbrot", "dinkelbrot", "mischbrot", "schwarzbrot", "pumpernickel"], emoji: "🍞" },
  { keywords: ["toastbrot", "weißbrot", "sandwichbrot"], emoji: "🍞" },
  { keywords: ["toast"], emoji: "🍞" },
  { keywords: ["baguette", "ciabatta", "fladenbrot", "pita", "naan", "focaccia", "laugenstange", "breze"], emoji: "🥖" },
  { keywords: ["brötchen", "semmel", "croissant", "bagel", "laugenbrötchen", "körnerbrötchen", "mehrkornbrötchen"], emoji: "🥐" },
  { keywords: ["brot"], emoji: "🍞" },
  { keywords: ["weizenmehl", "dinkelmehl", "roggenmehl", "vollkornmehl", "mandelmehl", "kokosmehl", "reismehl"], emoji: "🌾" },
  { keywords: ["mehl"], emoji: "🌾" },
  { keywords: ["haferflocken", "oats", "porridge"], emoji: "🥣" },
  { keywords: ["müsli", "granola", "birchermüsli", "overnight oats"], emoji: "🥣" },
  { keywords: ["cornflakes", "cerealien", "flakes", "knuspermüsli"], emoji: "🥣" },
  { keywords: ["spaghetti", "penne", "fusilli", "rigatoni", "tagliatelle", "farfalle", "orecchiette", "tortellini", "gnocchi", "lasagneplatten"], emoji: "🍝" },
  { keywords: ["nudel", "nudeln", "pasta", "lasagne"], emoji: "🍝" },
  { keywords: ["jasminreis", "basmatireis", "risotto", "wildreis", "vollkornreis", "parboiled reis", "klebreis"], emoji: "🍚" },
  { keywords: ["reis"], emoji: "🍚" },
  { keywords: ["quinoa", "couscous", "bulgur", "hirse", "amaranth", "buchweizen", "dinkelkörner", "gerste", "hafer"], emoji: "🌾" },
  { keywords: ["wrap", "wraps", "tortillafladen"], emoji: "🌮" },
  { keywords: ["pfannkuchenmix", "waffelteig", "backmischung"], emoji: "🥞" },

  // ── Gewürze & Öle ─────────────────────────────────────────────────────────
  { keywords: ["olivenöl extra vergine", "rapsöl", "sonnenblumenöl", "kokosöl", "sesamöl", "trüffelöl", "leinöl", "walnussöl", "avocadoöl"], emoji: "🫙" },
  { keywords: ["olivenöl"], emoji: "🫙" },
  { keywords: ["öl"], emoji: "🫙" },
  { keywords: ["balsamico", "apfelessig", "weißweinessig", "rotweinessig", "reisessig"], emoji: "🫙" },
  { keywords: ["essig"], emoji: "🫙" },
  { keywords: ["meersalz", "himalayasalz", "kräutersalz", "knoblauchsalz", "fleur de sel"], emoji: "🧂" },
  { keywords: ["salz"], emoji: "🧂" },
  { keywords: ["schwarzer pfeffer", "weißer pfeffer", "paprikapulver", "cayennepfeffer", "chilipulver", "currypulver", "kumin", "kreuzkümmel", "zimt", "koriander", "oregano", "thymian", "basilikum", "rosmarin", "majoran", "lorbeer", "muskatnuss", "kardamom", "nelken", "sternanis", "fenchelsamen", "dill", "petersilie", "schnittlauch", "ras el hanout", "garam masala", "za'atar", "berbere"], emoji: "🌶️" },
  { keywords: ["pfeffer"], emoji: "🌶️" },
  { keywords: ["tomatenmark", "passata", "stückige tomaten", "dosentomaten", "tomatenpüree"], emoji: "🍅" },
  { keywords: ["ketchup", "tomatensauce"], emoji: "🍅" },
  { keywords: ["dijonsenf", "mittelscharfer senf", "süßer senf"], emoji: "🫙" },
  { keywords: ["senf"], emoji: "🫙" },
  { keywords: ["mayonnaise", "mayo", "aioli", "remoulade"], emoji: "🫙" },
  { keywords: ["sojasoße", "sojasauce", "worcestersauce", "fischsauce", "teriyakisauce", "hoisinsauce", "oystersauce", "tabasco", "sriracha", "chipotle"], emoji: "🫙" },
  { keywords: ["backpulver", "hefe", "trockenhefe", "natron", "speisestärke", "gelatine", "agar agar", "pfeilwurzelstärke"], emoji: "🌾" },
  { keywords: ["vanillezucker", "vanilleextrakt", "vanilleschote", "vanillearoma"], emoji: "🫙" },
  { keywords: ["vanille"], emoji: "🫙" },
  { keywords: ["brühwürfel", "gemüsebrühe", "hühnerbrühe", "rinderbrühe", "dashi"], emoji: "🫙" },
  { keywords: ["pesto", "pesto rosso", "pesto verde"], emoji: "🌿" },
  { keywords: ["hummus", "tzatziki", "guacamole", "babaganoush"], emoji: "🫙" },
  { keywords: ["tahini", "sesammus"], emoji: "🫙" },
  { keywords: ["senfkörner", "wacholderbeeren", "gewürzmischung"], emoji: "🌶️" },

  // ── Tiefkühl ──────────────────────────────────────────────────────────────
  { keywords: ["tiefkühlpizza", "tk-pizza", "steinofenpizza"], emoji: "🍕" },
  { keywords: ["tiefkühlgemüse", "tk-gemüse", "erbsen tiefkühl", "spinat tiefkühl"], emoji: "❄️" },
  { keywords: ["fischstäbchen tiefkühl", "tk-fisch"], emoji: "❄️" },
  { keywords: ["pommes frites", "tiefkühlpommes", "tk-pommes"], emoji: "🍟" },
  { keywords: ["tiefkühl", "tk-", "gefroren", "frozen"], emoji: "❄️" },

  // ── Konserven & Fertigprodukte ────────────────────────────────────────────
  { keywords: ["dosenerbsen", "dosenmais", "dosenspargel", "dosenbohnen", "dosenlinsen"], emoji: "🥫" },
  { keywords: ["sardinen dose", "thunfisch dose", "lachs dose"], emoji: "🥫" },
  { keywords: ["dose", "konserve"], emoji: "🥫" },
  { keywords: ["instantnudeln", "ramen", "cup noodles"], emoji: "🍜" },
  { keywords: ["fertigsupppe", "suppendose", "tomatensuppe", "linsensuppe"], emoji: "🥣" },
  { keywords: ["pizza"], emoji: "🍕" },
  { keywords: ["burger bun", "hamburgerbrötchen"], emoji: "🍔" },

  // ── Milchersatz & Vegan ───────────────────────────────────────────────────
  { keywords: ["veganer aufschnitt", "vegane wurst", "vegane salami"], emoji: "🌱" },
  { keywords: ["veganer käse", "vegane butter", "vegane sahne"], emoji: "🌱" },
  { keywords: ["soja joghurt", "kokos joghurt", "hafermilch joghurt", "veganer joghurt"], emoji: "🌱" },
  { keywords: ["sojaquark", "frischkäse vegan"], emoji: "🌱" },
  { keywords: ["vegan", "veggie", "vegetarisch", "plant-based"], emoji: "🌱" },

  // ── Hygiene ───────────────────────────────────────────────────────────────
  { keywords: ["toilettenpapier", "klopapier"], emoji: "🧻" },
  { keywords: ["küchenpapier", "küchenrolle", "papiertücher", "taschentücher", "tempos"], emoji: "🧻" },
  { keywords: ["waschmittel", "colorwaschmittel", "feinwaschmittel", "wollwaschmittel", "vanish", "fleckentferner", "weichspüler", "calgon", "persil", "ariel", "lenor", "fa"], emoji: "🧴" },
  { keywords: ["weichspüler", "wäscheparfüm"], emoji: "🧴" },
  { keywords: ["spülmittel", "geschirrspülmittel"], emoji: "🧴" },
  { keywords: ["spültabs", "spülmaschinentabs", "spülmaschinenreiniger", "maschinespüler"], emoji: "🧴" },
  { keywords: ["allzweckreiniger", "badreiniger", "wc-reiniger", "küchenreiniger", "glasreiniger", "entkalker"], emoji: "🧴" },
  { keywords: ["putzmittel", "reinigungsmittel"], emoji: "🧴" },
  { keywords: ["zahnpasta", "zahnpaste", "zahncreme"], emoji: "🪥" },
  { keywords: ["zahnbürste", "elektrische zahnbürste", "zahnbürstenköpfe"], emoji: "🪥" },
  { keywords: ["zahnseide", "interdentalbürste", "mundwasser"], emoji: "🪥" },
  { keywords: ["shampoo", "haarspülung", "conditioner", "haarkur", "haarmaske"], emoji: "🧴" },
  { keywords: ["duschgel", "duschlotion", "shower gel"], emoji: "🧴" },
  { keywords: ["bodylotion", "körpermilch", "körpercreme", "feuchtigkeitscreme", "gesichtscreme", "sonnencreme", "lsf"], emoji: "🧴" },
  { keywords: ["deodorant", "deo", "antitranspirant"], emoji: "🧴" },
  { keywords: ["handseife", "flüssigseife", "seifenspender"], emoji: "🧼" },
  { keywords: ["seife", "stückseife", "glycerinseife"], emoji: "🧼" },
  { keywords: ["rasierer", "nassrasierer", "trockenrasierer", "rasierklinge", "rasierschaum", "rasiergel"], emoji: "🪒" },
  { keywords: ["damenbinde", "tampon", "menstruationsbecher", "slipeinlagen"], emoji: "🩸" },
  { keywords: ["windel", "windeln", "babywindel", "höschenwindeln", "schwimmwindeln"], emoji: "👶" },
  { keywords: ["feuchttücher", "babyfeuchttücher", "reinigungstücher", "desinfektionstücher"], emoji: "🧻" },
  { keywords: ["wattestäbchen", "wattepads", "watte", "baumwollpads"], emoji: "🧴" },
  { keywords: ["kondom", "verhütungsmittel"], emoji: "💊" },
  { keywords: ["pflaster", "verbandsmaterial", "erste hilfe"], emoji: "🩹" },
  { keywords: ["schmerzmittel", "ibuprofen", "aspirin", "paracetamol", "nasenspray"], emoji: "💊" },
  { keywords: ["vitamine", "nahrungsergänzung", "omega 3", "magnesium", "zink", "vitamin c", "vitamin d"], emoji: "💊" },

  // ── Haushalt ──────────────────────────────────────────────────────────────
  { keywords: ["müllbeutel", "mülltüte", "abfallsäcke", "bio-müllbeutel"], emoji: "🗑️" },
  { keywords: ["alufolie"], emoji: "📦" },
  { keywords: ["frischhaltefolie", "klarsichtfolie"], emoji: "📦" },
  { keywords: ["backpapier", "pergamentpapier", "dauerbackfolie"], emoji: "📦" },
  { keywords: ["gefrierbeutel", "ziploc", "zip-beutel", "einmachgläser", "twist-off-deckel"], emoji: "📦" },
  { keywords: ["schwamm", "spülschwamm", "scheuertuch", "reinigungstuch", "mikrofasertuch"], emoji: "🧽" },
  { keywords: ["batterien", "aa batterien", "aaa batterien", "knopfzellen"], emoji: "🔋" },
  { keywords: ["glühbirne", "led", "leuchtmittel"], emoji: "💡" },
  { keywords: ["klebeband", "tesa", "scotch tape", "paketband"], emoji: "📦" },
  { keywords: ["streichhölzer", "feuerzeug"], emoji: "🔥" },
  { keywords: ["kerze", "kerzen", "teelichter", "stumpenkerze"], emoji: "🕯️" },
  { keywords: ["blumenerde", "pflanzerde", "kompost", "dünger"], emoji: "🌱" },
  { keywords: ["waschlappen", "handtuch", "küchentuch", "geschirrtuch"], emoji: "🧺" },
  { keywords: ["wäschenetz", "wäschekorb"], emoji: "🧺" },

  // ── Baby & Kinder ─────────────────────────────────────────────────────────
  { keywords: ["babynahrung", "babybrei", "quetschbeutel"], emoji: "🍼" },
  { keywords: ["babymilch", "anfangsmilch", "folgenahrung"], emoji: "🍼" },
  { keywords: ["kinderschokolade", "kinderriegel", "kindersnack"], emoji: "🍫" },
  { keywords: ["schulranzensnack", "lunchbox", "müsliriegel", "fruchtriegel"], emoji: "🍎" },

  // ── Tierfutter ────────────────────────────────────────────────────────────
  { keywords: ["katzenfutter", "katzentrockenfutter", "katzennaßfutter", "katzenmilch", "katzensnack"], emoji: "🐱" },
  { keywords: ["hundefutter", "hundetrockenfutter", "hundenassfutter", "hundeknochen", "hundesnack"], emoji: "🐶" },
  { keywords: ["vogelfutter", "hasenfutter", "meerschweinchenfutter", "hamsterfutter"], emoji: "🐹" },
  { keywords: ["tierfutter", "hundeleckerli", "katzenspielzeug"], emoji: "🐾" },

  // ── Backen & Backkurs ─────────────────────────────────────────────────────
  { keywords: ["schokoladendrops", "schokotropfen", "schokostückchen"], emoji: "🍫" },
  { keywords: ["marzipan", "fondant", "zuckerguss", "glasur", "tortenguss"], emoji: "🎂" },
  { keywords: ["backform", "muffinform", "springform"], emoji: "🎂" },

  // ── Sonstiges ─────────────────────────────────────────────────────────────
  { keywords: ["eiswürfel", "eiswürfelbeutel"], emoji: "🧊" },
  { keywords: ["trinkhalm", "strohhalm", "papierstrohhalm"], emoji: "🥤" },
  { keywords: ["serviette", "servietten", "papierservietten"], emoji: "🧻" },
  { keywords: ["teller", "becher", "plastikbecher", "einweggeschirr"], emoji: "🍽️" },
  { keywords: ["aluschale", "transportbehälter", "lunchbox"], emoji: "📦" },
];

export function getShoppingEmoji(name: string): string {
  const lower = name.toLowerCase().trim()
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "");

  // Try exact and includes matching — simpler and more reliable
  for (const entry of EMOJI_MAP) {
    for (const keyword of entry.keywords) {
      const kw = keyword.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
      if (lower === kw || lower.includes(kw) || kw.includes(lower) && lower.length > 3) {
        return entry.emoji;
      }
    }
  }

  // Broad fallbacks
  if (/gemüse|kraut|kresse|sprossen|gemu/.test(lower))  return "🥬";
  if (/obst|frucht|beere/.test(lower))                   return "🍎";
  if (/fleisch|filet|braten/.test(lower))                return "🥩";
  if (/fisch|meeresfrüchte|meeresfruchte/.test(lower))  return "🐟";
  if (/back|bäcker|backer/.test(lower))                  return "🍞";
  if (/getränk|getrãnk|drink/.test(lower))               return "🥤";
  if (/snack/.test(lower))                               return "🍿";
  if (/bio|organic/.test(lower))                         return "🌱";
  if (/reinig|putz/.test(lower))                         return "🧴";
  if (/hygiene|pflege/.test(lower))                      return "🧴";

  return "🛒";
}
