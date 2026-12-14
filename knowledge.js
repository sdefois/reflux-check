/* Knowledge base for reflux (GERD / LPR) and bloating.
   Each tag carries a severity for reflux (r) and bloating (b): 0 = neutral, 1 = mild, 2 = limit, 3 = avoid.
   Negative values are protective/helpful. Texts are bilingual (fr / en). */

const SOURCES = {
  acg: { title: "ACG Clinical Guideline: GERD (Am J Gastroenterol, 2022)", url: "https://journals.lww.com/ajg/fulltext/2022/01000/acg_clinical_guideline_for_the_diagnosis_and.14.aspx" },
  nice: { title: "NICE CG184: GORD and dyspepsia in adults", url: "https://www.nice.org.uk/guidance/cg184" },
  nhs_reflux: { title: "NHS: Heartburn and acid reflux", url: "https://www.nhs.uk/conditions/heartburn-and-acid-reflux/" },
  nhs_bloating: { title: "NHS: Bloating", url: "https://www.nhs.uk/conditions/bloating/" },
  nhs_esome: { title: "NHS: Esomeprazole (Nexium)", url: "https://www.nhs.uk/medicines/esomeprazole/" },
  mayo_gerd: { title: "Mayo Clinic: GERD, symptoms and causes", url: "https://www.mayoclinic.org/diseases-conditions/gerd/symptoms-causes/syc-20361940" },
  mayo_gerd_tx: { title: "Mayo Clinic: GERD, diagnosis and treatment (lifestyle)", url: "https://www.mayoclinic.org/diseases-conditions/gerd/diagnosis-treatment/drc-20361959" },
  niddk: { title: "NIH NIDDK: Eating, diet and nutrition for GER and GERD", url: "https://www.niddk.nih.gov/health-information/digestive-diseases/acid-reflux-ger-gerd-adults/eating-diet-nutrition" },
  monash: { title: "Monash University: FODMAPs and IBS", url: "https://www.monashfodmap.com/about-fodmap-and-ibs/" },
  medline_esome: { title: "MedlinePlus: Esomeprazole", url: "https://medlineplus.gov/druginfo/meds/a699054.html" },
  fda_mg: { title: "FDA: Low magnesium with long-term PPI use", url: "https://www.fda.gov/drugs/drug-safety-and-availability/fda-drug-safety-communication-low-magnesium-levels-can-be-associated-long-term-use-proton-pump" },
  ods_b12: { title: "NIH ODS: Vitamin B12 (PPIs reduce absorption)", url: "https://ods.od.nih.gov/factsheets/VitaminB12-HealthProfessional/" },
  koufman: { title: "Koufman JA. Low-acid diet for recalcitrant laryngopharyngeal reflux (Ann Otol Rhinol Laryngol, 2011)", url: "https://pubmed.ncbi.nlm.nih.gov/21675590/" },
  // French sources
  ciqual: { title: "ANSES : table de composition nutritionnelle des aliments Ciqual (2025)", url: "https://ciqual.anses.fr/" },
  off_fr: { title: "Open Food Facts France : composition des produits vendus en France", url: "https://fr.openfoodfacts.org/" },
  fmc_rgo: { title: "Zerbib F. Quelles recommandations diététiques dans le RGO ? (FMC-HGE / SNFGE, POST'U 2024)", url: "https://www.fmcgastro.org/?p=30441" },
  vidal_rgo: { title: "VIDAL : RGO de l'adulte, recommandations et prise en charge", url: "https://www.vidal.fr/maladies/recommandations/rgo-de-l-adulte-1661.html" },
};

const TAGS = {
  citrus: { r: 3, b: 0, src: ["mayo_gerd", "niddk", "koufman"],
    fr: "Agrume très acide : irrite directement l'œsophage et la gorge déjà enflammés (l'acidité réactive la pepsine dans la gorge).",
    en: "Very acidic citrus: directly irritates an inflamed oesophagus and throat (acidity re-activates pepsin in the throat)." },
  acidic: { r: 2, b: 0, src: ["koufman", "niddk"],
    fr: "Aliment acide (pH bas) : peut brûler la gorge en cas de reflux laryngé.",
    en: "Acidic food (low pH): can sting the throat in laryngopharyngeal reflux." },
  tomato: { r: 3, b: 0, src: ["mayo_gerd", "niddk"],
    fr: "Tomate et sauces tomate : acides, déclencheurs classiques de brûlures.",
    en: "Tomatoes and tomato sauces: acidic, a classic heartburn trigger." },
  fried: { r: 3, b: 1, src: ["mayo_gerd", "niddk", "nhs_reflux"],
    fr: "Gras / frit : relâche le sphincter de l'œsophage et ralentit la vidange de l'estomac, donc plus de reflux et de lourdeur.",
    en: "Fatty / fried: relaxes the lower oesophageal sphincter and slows stomach emptying, so more reflux and heaviness." },
  fatty: { r: 2, b: 1, src: ["mayo_gerd", "niddk"],
    fr: "Assez gras : ralentit la digestion et favorise les remontées si la portion est grosse.",
    en: "Fairly fatty: slows digestion and favours reflux in large portions." },
  chocolate: { r: 3, b: 0, src: ["mayo_gerd", "niddk"],
    fr: "Chocolat : contient théobromine, caféine et graisses qui relâchent le sphincter.",
    en: "Chocolate: theobromine, caffeine and fat relax the sphincter." },
  caffeine: { r: 2, b: 0, src: ["niddk", "nhs_reflux"],
    fr: "Caféine : peut relâcher le sphincter et augmenter l'acidité chez certaines personnes.",
    en: "Caffeine: can relax the sphincter and increase acid in some people." },
  coffee: { r: 3, b: 1, src: ["niddk", "nhs_reflux", "koufman"],
    fr: "Café : caféine + acidité, déclencheur fréquent de brûlures et d'irritation de la gorge.",
    en: "Coffee: caffeine plus acidity, a frequent trigger of heartburn and throat irritation." },
  mint: { r: 3, b: 0, src: ["mayo_gerd", "niddk"],
    fr: "Menthe : relâche le sphincter de l'œsophage (contrairement à l'idée reçue, elle aggrave le reflux).",
    en: "Mint: relaxes the oesophageal sphincter (despite its reputation, it worsens reflux)." },
  alcohol: { r: 3, b: 1, src: ["mayo_gerd_tx", "nhs_reflux", "acg"],
    fr: "Alcool : relâche le sphincter, irrite la muqueuse ; vin et bière sont aussi acides et/ou gazeux.",
    en: "Alcohol: relaxes the sphincter and irritates the lining; wine and beer are also acidic and/or fizzy." },
  carbonated: { r: 2, b: 3, src: ["niddk", "nhs_bloating"],
    fr: "Gazeux : le gaz distend l'estomac (ballonnement immédiat) et pousse l'acide vers le haut.",
    en: "Fizzy: gas distends the stomach (instant bloating) and pushes acid upwards." },
  spicy: { r: 3, b: 0, src: ["mayo_gerd", "niddk"],
    fr: "Épicé / pimenté : la capsaïcine irrite l'œsophage et la gorge.",
    en: "Spicy / chilli: capsaicin irritates the oesophagus and throat." },
  onion_garlic: { r: 2, b: 3, src: ["monash", "mayo_gerd"],
    fr: "Oignon / ail : riches en fructanes (FODMAP) qui fermentent, donc gaz et ballonnements ; l'oignon cru favorise aussi le reflux.",
    en: "Onion / garlic: rich in fructans (FODMAPs) that ferment into gas and bloating; raw onion also promotes reflux." },
  fructan: { r: 0, b: 2, src: ["monash"],
    fr: "Blé / seigle en quantité : fructanes fermentescibles, donc ballonnements.",
    en: "Wheat / rye in larger amounts: fermentable fructans, so bloating." },
  gos: { r: 0, b: 3, src: ["monash", "nhs_bloating"],
    fr: "Légumineuses : galacto-oligosaccharides (GOS) très fermentescibles, donc beaucoup de gaz.",
    en: "Legumes: galacto-oligosaccharides (GOS) are highly fermentable, so lots of gas." },
  lactose: { r: 1, b: 2, src: ["monash", "nhs_bloating"],
    fr: "Lactose : mal digéré par beaucoup d'adultes, d'où gaz et ballonnements. Préférez la version sans lactose.",
    en: "Lactose: poorly digested by many adults, causing gas and bloating. Prefer lactose-free." },
  polyol: { r: 0, b: 3, src: ["monash", "nhs_bloating"],
    fr: "Polyols (sorbitol, xylitol, maltitol, mannitol) : non absorbés, ils fermentent, d'où ballonnements rapides.",
    en: "Polyols (sorbitol, xylitol, maltitol, mannitol): unabsorbed and fermented, causing rapid bloating." },
  fructose: { r: 0, b: 2, src: ["monash"],
    fr: "Excès de fructose : mal absorbé, il attire l'eau et fermente.",
    en: "Excess fructose: poorly absorbed, draws water and ferments." },
  cruciferous: { r: 0, b: 2, src: ["nhs_bloating", "monash"],
    fr: "Chou et crucifères : produisent beaucoup de gaz, en petite quantité et bien cuits seulement.",
    en: "Cabbage family: produce a lot of gas; small, well-cooked portions only." },
  inulin: { r: 0, b: 3, src: ["monash"],
    fr: "Inuline / chicorée / FOS : fibres prébiotiques très fermentescibles, ballonnements fréquents.",
    en: "Inulin / chicory root / FOS: highly fermentable prebiotic fibres, common bloating cause." },
  gum: { r: 0, b: 2, src: ["nhs_bloating"],
    fr: "Mâcher du chewing-gum fait avaler de l'air (et contient souvent des polyols).",
    en: "Chewing gum makes you swallow air (and often contains polyols)." },
  highfat: { r: 3, b: 1, src: ["fmc_rgo", "mayo_gerd", "niddk"],
    fr: "Très riche en graisses (plus de 17,5 g / 100 g) : relâche le sphincter de l'œsophage et ralentit la vidange de l'estomac.",
    en: "Very high in fat (over 17.5 g per 100 g): relaxes the oesophageal sphincter and slows stomach emptying." },
  acid_high: { r: 3, b: 0, src: ["koufman", "ciqual"],
    fr: "Très acide (beaucoup d'acides organiques) : irrite fortement la gorge en cas de reflux laryngé.",
    en: "Very acidic (high in organic acids): strongly irritates the throat in laryngopharyngeal reflux." },
  acid_mild: { r: 1, b: 0, src: ["koufman", "ciqual"],
    fr: "Légèrement acide : en général bien supporté en petite quantité, à éviter si la gorge est irritée.",
    en: "Mildly acidic: usually fine in small amounts, avoid while the throat is irritated." },
  lactose_low: { r: 0, b: 1, src: ["monash", "ciqual"],
    fr: "Un peu de lactose : en général toléré en petite portion.",
    en: "A little lactose: usually tolerated in a small portion." },
  sugary: { r: 1, b: 1, src: ["niddk"],
    fr: "Très sucré : à limiter, souvent associé à des graisses ou du chocolat.",
    en: "Very sugary: limit it; often paired with fat or chocolate." },
  processed: { r: 1, b: 1, src: ["niddk"],
    fr: "Ultra-transformé / salé : souvent gras, épicé ou acide, à limiter.",
    en: "Ultra-processed / salty: often fatty, spicy or acidic; limit." },
  // Protective / helpful tags (negative)
  soothing: { r: -1, b: -1, src: ["niddk"],
    fr: "Doux pour la muqueuse, bien toléré en cas de reflux.",
    en: "Gentle on the lining, well tolerated with reflux." },
  lowacid: { r: -1, b: 0, src: ["koufman", "niddk"],
    fr: "Peu acide : convient à un régime anti-reflux laryngé.",
    en: "Low acid: suits a laryngopharyngeal-reflux diet." },
  lean: { r: -1, b: 0, src: ["niddk", "mayo_gerd_tx"],
    fr: "Protéine maigre : rassasie sans graisses qui relâchent le sphincter (cuisson vapeur, four, grill).",
    en: "Lean protein: filling without fat that relaxes the sphincter (steamed, baked, grilled)." },
  fiber: { r: -1, b: 0, src: ["niddk"],
    fr: "Fibres douces (avoine, riz complet) : associées à moins de symptômes de reflux.",
    en: "Gentle fibre (oats, brown rice): associated with fewer reflux symptoms." },
  lowfodmap: { r: 0, b: -1, src: ["monash"],
    fr: "Pauvre en FODMAP : peu fermentescible, limite les ballonnements.",
    en: "Low FODMAP: little fermentation, limits bloating." },
  ginger: { r: -1, b: -1, src: ["niddk"],
    fr: "Gingembre (petite quantité) : peut calmer l'estomac et les nausées.",
    en: "Ginger (small amounts): may settle the stomach and nausea." },
  hydrating: { r: -1, b: 0, src: ["niddk"],
    fr: "Hydratant et non acide.",
    en: "Hydrating and non-acidic." },
  // Nutrition helpful under long-term PPI (Nexium)
  b12: { r: 0, b: 0, src: ["ods_b12"], nexium: true,
    fr: "Source de vitamine B12 : utile car l'absorption de B12 baisse sous Nexium au long cours.",
    en: "Vitamin B12 source: helpful because long-term Nexium lowers B12 absorption." },
  calcium: { r: 0, b: 0, src: ["medline_esome"], nexium: true,
    fr: "Source de calcium : utile, l'usage prolongé d'IPP est associé à un risque de fracture.",
    en: "Calcium source: helpful, long-term PPI use is linked to fracture risk." },
  magnesium: { r: 0, b: 0, src: ["fda_mg"], nexium: true,
    fr: "Source de magnésium : utile, un IPP au long cours peut faire baisser le magnésium.",
    en: "Magnesium source: helpful, long-term PPIs can lower magnesium." },
  iron: { r: 0, b: 0, src: ["medline_esome"], nexium: true,
    fr: "Source de fer : moins bien absorbé quand l'estomac est peu acide ; associez à un légume riche en vitamine C non acide (poivron cuit, brocoli en petite quantité).",
    en: "Iron source: absorbed less when stomach acid is low; pair with a non-acidic vitamin C vegetable (cooked bell pepper, a little broccoli)." },
};

/* Food list. v: optional verdict override. Names include aliases separated by | */
const F = (id, emoji, fr, en, tags, v) => ({ id, emoji, fr, en, tags, v });
const FOODS = [
  // Drinks
  F("water", "💧", "eau plate|eau", "water|still water", ["hydrating", "lowfodmap"]),
  F("sparkling_water", "🫧", "eau gazeuse|eau pétillante|perrier|badoit|san pellegrino", "sparkling water|soda water|fizzy water", ["carbonated"]),
  F("coffee", "☕", "café|expresso|espresso|cappuccino|café au lait", "coffee|espresso|cappuccino|latte", ["coffee", "caffeine"]),
  F("decaf", "☕", "café décaféiné|déca", "decaf coffee|decaffeinated coffee", ["acidic"], "limit"),
  F("black_tea", "🫖", "thé noir|thé", "black tea|tea", ["caffeine"]),
  F("green_tea", "🍵", "thé vert|matcha", "green tea|matcha", ["caffeine"]),
  F("chamomile", "🌼", "camomille|tisane camomille", "chamomile tea|chamomile", ["soothing", "lowacid", "lowfodmap"]),
  F("ginger_tea", "🫚", "tisane gingembre|infusion gingembre", "ginger tea", ["ginger", "soothing"]),
  F("fennel_tea", "🌿", "tisane fenouil|fenouil infusion", "fennel tea", ["soothing", "lowacid"], "good"),
  F("mint_tea", "🌱", "thé à la menthe|tisane menthe|menthe poivrée", "mint tea|peppermint tea", ["mint"]),
  F("orange_juice", "🧃", "jus d'orange|jus de pamplemousse|jus d'agrumes", "orange juice|grapefruit juice|citrus juice", ["citrus", "fructose"]),
  F("apple_juice", "🧃", "jus de pomme", "apple juice", ["acidic", "fructose"]),
  F("cola", "🥤", "coca|coca-cola|cola|pepsi|soda", "cola|coke|pepsi|soda|soft drink", ["carbonated", "caffeine", "acidic", "sugary"]),
  F("diet_soda", "🥤", "soda light|coca zéro|soda zéro", "diet soda|diet coke|coke zero", ["carbonated", "caffeine", "acidic"]),
  F("beer", "🍺", "bière", "beer", ["alcohol", "carbonated", "fructan"]),
  F("wine", "🍷", "vin|vin rouge|vin blanc|rosé", "wine|red wine|white wine", ["alcohol", "acidic"]),
  F("champagne", "🥂", "champagne|crémant|prosecco", "champagne|prosecco|sparkling wine", ["alcohol", "carbonated", "acidic"]),
  F("spirits", "🥃", "whisky|vodka|rhum|gin|apéritif|pastis", "whisky|vodka|rum|gin|spirits", ["alcohol"]),
  F("milk", "🥛", "lait|lait entier|lait demi-écrémé", "milk|whole milk|cow's milk", ["lactose", "calcium", "b12"], "limit"),
  F("lf_milk", "🥛", "lait sans lactose", "lactose-free milk", ["lowfodmap", "calcium", "b12"], "good"),
  F("almond_milk", "🥛", "lait d'amande|boisson amande", "almond milk", ["lowfodmap", "lowacid"], "good"),
  F("oat_milk", "🥛", "lait d'avoine|boisson avoine", "oat milk", ["lowacid"], "good"),
  F("soy_milk", "🥛", "lait de soja|boisson soja", "soy milk", ["gos"], "limit"),
  F("hot_chocolate", "🍫", "chocolat chaud|cacao", "hot chocolate|cocoa", ["chocolate", "lactose", "sugary"]),
  F("smoothie", "🥤", "smoothie", "smoothie", ["fructose", "acidic"], "limit"),
  F("coconut_water", "🥥", "eau de coco", "coconut water", ["lowacid", "hydrating"], "good"),
  F("kombucha", "🍶", "kombucha", "kombucha", ["acidic", "carbonated"]),
  // Fruits
  F("banana", "🍌", "banane", "banana", ["lowacid", "soothing"], "good"),
  F("ripe_banana", "🍌", "banane très mûre", "very ripe banana|overripe banana", ["lowacid", "fructose"], "limit"),
  F("melon", "🍈", "melon|cantaloup", "melon|cantaloupe|honeydew", ["lowacid", "hydrating", "lowfodmap"], "good"),
  F("watermelon", "🍉", "pastèque", "watermelon", ["lowacid", "fructose", "polyol"]),
  F("apple", "🍎", "pomme", "apple", ["fructose", "polyol"], "limit"),
  F("pear", "🍐", "poire", "pear", ["fructose", "polyol"], "limit"),
  F("orange", "🍊", "orange|clémentine|mandarine|pamplemousse", "orange|clementine|mandarin|grapefruit", ["citrus"]),
  F("lemon", "🍋", "citron|citron vert|jus de citron", "lemon|lime|lemon juice", ["citrus"]),
  F("pineapple", "🍍", "ananas", "pineapple", ["acidic"], "limit"),
  F("kiwi", "🥝", "kiwi", "kiwi", ["acidic"], "limit"),
  F("strawberry", "🍓", "fraise|fraises", "strawberry|strawberries", ["acidic", "lowfodmap"], "limit"),
  F("blueberry", "🫐", "myrtille|myrtilles", "blueberry|blueberries", ["lowfodmap"], "good"),
  F("papaya", "🥭", "papaye", "papaya", ["lowacid", "lowfodmap", "soothing"], "good"),
  F("mango", "🥭", "mangue", "mango", ["fructose"], "limit"),
  F("grapes", "🍇", "raisin|raisins", "grapes", ["acidic"], "limit"),
  F("peach", "🍑", "pêche|nectarine|abricot|prune", "peach|nectarine|apricot|plum", ["polyol"], "limit"),
  F("cherry", "🍒", "cerise|cerises", "cherry|cherries", ["polyol", "fructose"]),
  F("dried_fruit", "🫐", "fruits secs|pruneaux|figues sèches|dattes", "dried fruit|prunes|dates|dried figs", ["polyol", "fructose"]),
  F("avocado", "🥑", "avocat", "avocado", ["fatty", "polyol", "magnesium"], "limit"),
  // Vegetables
  F("carrot", "🥕", "carotte|carottes", "carrot|carrots", ["lowacid", "lowfodmap"], "good"),
  F("zucchini", "🥒", "courgette|courgettes", "zucchini|courgette", ["lowacid", "lowfodmap"], "good"),
  F("cucumber", "🥒", "concombre", "cucumber", ["lowacid", "lowfodmap", "hydrating"], "good"),
  F("green_beans", "🫛", "haricots verts", "green beans", ["lowacid", "lowfodmap"], "good"),
  F("spinach", "🥬", "épinards", "spinach", ["lowacid", "lowfodmap", "iron", "magnesium"], "good"),
  F("lettuce", "🥬", "salade verte|laitue|mâche", "lettuce|green salad", ["lowacid", "lowfodmap"], "good"),
  F("potato", "🥔", "pomme de terre|pommes de terre|purée", "potato|potatoes|mashed potatoes", ["lowacid", "lowfodmap", "soothing"], "good"),
  F("sweet_potato", "🍠", "patate douce", "sweet potato", ["lowacid", "polyol"], "limit"),
  F("pumpkin", "🎃", "courge|potiron|butternut", "pumpkin|squash|butternut", ["lowacid"], "good"),
  F("fennel", "🌿", "fenouil", "fennel", ["lowacid", "soothing"], "good"),
  F("broccoli", "🥦", "brocoli", "broccoli", ["cruciferous", "iron", "calcium"], "limit"),
  F("cauliflower", "🥦", "chou-fleur", "cauliflower", ["cruciferous", "polyol"]),
  F("cabbage", "🥬", "chou|chou de bruxelles|choucroute", "cabbage|brussels sprouts|sauerkraut", ["cruciferous", "acidic"]),
  F("onion", "🧅", "oignon|oignons|échalote|poireau", "onion|onions|shallot|leek", ["onion_garlic"]),
  F("garlic", "🧄", "ail", "garlic", ["onion_garlic"]),
  F("tomato", "🍅", "tomate|tomates|sauce tomate|ketchup", "tomato|tomatoes|tomato sauce|ketchup", ["tomato", "acidic"]),
  F("bell_pepper", "🫑", "poivron", "bell pepper|capsicum", ["lowfodmap"], "limit"),
  F("chili", "🌶️", "piment|harissa|tabasco|curry fort", "chili|chilli|hot sauce|harissa|tabasco", ["spicy"]),
  F("mushroom", "🍄", "champignon|champignons", "mushroom|mushrooms", ["polyol"]),
  F("asparagus", "🥬", "asperge|asperges|artichaut", "asparagus|artichoke", ["fructan", "fructose"]),
  F("pickles", "🥒", "cornichons|vinaigre|vinaigrette", "pickles|vinegar|vinaigrette", ["acidic"]),
  // Legumes, grains
  F("lentils", "🫘", "lentilles|pois chiches|haricots rouges|haricots blancs|houmous|fèves", "lentils|chickpeas|beans|kidney beans|hummus", ["gos", "iron", "magnesium"]),
  F("oatmeal", "🥣", "flocons d'avoine|porridge|avoine", "oatmeal|porridge|oats", ["fiber", "soothing", "lowfodmap", "magnesium"], "good"),
  F("rice", "🍚", "riz|riz complet|riz basmati", "rice|brown rice|basmati", ["lowacid", "lowfodmap", "fiber"], "good"),
  F("quinoa", "🌾", "quinoa", "quinoa", ["lowfodmap", "fiber", "magnesium"], "good"),
  F("pasta", "🍝", "pâtes|spaghetti|nouilles", "pasta|spaghetti|noodles", ["fructan"], "limit"),
  F("bread", "🍞", "pain|baguette|pain de mie|tartine", "bread|baguette|toast", ["fructan"], "limit"),
  F("sourdough", "🥖", "pain au levain|pain d'épeautre au levain", "sourdough bread|spelt sourdough", ["lowfodmap"], "good"),
  F("gf_bread", "🍞", "pain sans gluten", "gluten-free bread", ["lowfodmap"], "good"),
  F("croissant", "🥐", "croissant|pain au chocolat|viennoiserie|brioche", "croissant|pastry|brioche", ["fatty", "fructan", "sugary"]),
  F("pizza", "🍕", "pizza", "pizza", ["tomato", "fatty", "fructan", "onion_garlic"]),
  F("cereal", "🥣", "céréales|corn flakes|muesli", "cereal|cornflakes|muesli", ["fructan", "sugary"], "limit"),
  // Proteins
  F("chicken", "🍗", "poulet|dinde|blanc de poulet", "chicken|turkey|chicken breast", ["lean", "lowfodmap", "b12"], "good"),
  F("fish", "🐟", "poisson|cabillaud|colin|merlu|sole|truite", "fish|cod|hake|sole|trout|white fish", ["lean", "lowfodmap", "b12"], "good"),
  F("salmon", "🍣", "saumon|sardine|maquereau", "salmon|sardines|mackerel", ["lean", "b12", "calcium"], "good"),
  F("egg", "🥚", "œuf|oeuf|oeufs|œufs|omelette", "egg|eggs|omelette", ["lowfodmap", "b12"], "good"),
  F("fried_egg", "🍳", "œuf au plat|oeuf frit|œufs brouillés au beurre", "fried egg|scrambled eggs with butter", ["fatty", "b12"], "limit"),
  F("tofu", "🧊", "tofu ferme", "firm tofu", ["lean", "lowfodmap", "calcium"], "good"),
  F("red_meat", "🥩", "bœuf|boeuf|steak|agneau|porc", "beef|steak|lamb|pork", ["fatty", "iron", "b12"], "limit"),
  F("sausage", "🌭", "saucisse|charcuterie|salami|chorizo|lardons|bacon|merguez", "sausage|salami|chorizo|bacon|cold cuts", ["fried", "spicy", "processed"]),
  F("ham", "🍖", "jambon blanc", "ham|cooked ham", ["lean", "processed"], "limit"),
  F("burger", "🍔", "burger|hamburger|fast-food", "burger|hamburger|fast food", ["fried", "fructan", "onion_garlic", "processed"]),
  F("fries", "🍟", "frites|chips|beignets|friture|nuggets", "fries|chips|crisps|nuggets|fried food", ["fried", "processed"]),
  // Dairy
  F("yogurt", "🥣", "yaourt|yaourt nature|fromage blanc", "yogurt|yoghurt|plain yogurt", ["lactose", "calcium", "b12"], "limit"),
  F("lf_yogurt", "🥣", "yaourt sans lactose|skyr", "lactose-free yogurt|skyr", ["lowfodmap", "calcium", "b12", "soothing"], "good"),
  F("hard_cheese", "🧀", "fromage|comté|emmental|parmesan|gruyère|cheddar", "cheese|parmesan|cheddar|swiss cheese|hard cheese", ["fatty", "calcium", "lowfodmap"], "limit"),
  F("soft_cheese", "🧀", "camembert|brie|fromage fondu|raclette|fondue|mozzarella", "brie|camembert|melted cheese|fondue|mozzarella", ["fatty", "lactose"]),
  F("cream", "🍦", "crème fraîche|crème|glace|crème glacée|chantilly", "cream|ice cream|whipped cream", ["fried", "lactose", "sugary"]),
  F("butter", "🧈", "beurre", "butter", ["fatty"], "limit"),
  // Fats, nuts, sweets
  F("olive_oil", "🫒", "huile d'olive", "olive oil", ["lowfodmap"], "good"),
  F("almonds", "🥜", "amandes|noix|noisettes|noix de pécan", "almonds|walnuts|hazelnuts|pecans", ["fatty", "magnesium"], "limit"),
  F("cashews", "🥜", "noix de cajou|pistaches", "cashews|pistachios", ["gos", "fatty"]),
  F("peanut_butter", "🥜", "beurre de cacahuète", "peanut butter", ["fatty"], "limit"),
  F("chocolate", "🍫", "chocolat|chocolat noir|chocolat au lait|nutella|pâte à tartiner", "chocolate|dark chocolate|milk chocolate|nutella|chocolate spread", ["chocolate", "fatty", "sugary"]),
  F("cake", "🍰", "gâteau|pâtisserie|tarte|biscuit|cookie", "cake|pastry|pie|biscuit|cookie", ["fatty", "sugary", "fructan"]),
  F("honey", "🍯", "miel|sirop d'agave", "honey|agave syrup", ["fructose"], "limit"),
  F("maple", "🍁", "sirop d'érable", "maple syrup", ["lowfodmap"], "good"),
  F("sugarfree_candy", "🍬", "bonbons sans sucre|chewing-gum|chewing gum", "sugar-free candy|chewing gum|sugar-free gum", ["polyol", "gum", "mint"]),
  F("candy", "🍬", "bonbons", "candy|sweets", ["sugary"], "limit"),
  F("ginger", "🫚", "gingembre", "ginger", ["ginger"], "good"),
  F("herbs", "🌿", "herbes|basilic|persil|thym|coriandre|aneth", "herbs|basil|parsley|thyme|coriander|dill", ["lowacid", "lowfodmap"], "good"),
  F("mustard", "🟡", "moutarde|mayonnaise", "mustard|mayonnaise", ["acidic", "fatty"], "limit"),
  F("soup", "🍲", "soupe de légumes|bouillon|velouté", "vegetable soup|broth", ["soothing"], "good"),
  F("sushi", "🍣", "sushi|maki", "sushi|maki", ["lean", "acidic"], "limit"),
  // Common dishes (classic recipe)
  F("lasagna", "🍝", "lasagnes|bolognaise|spaghetti bolognaise", "lasagne|lasagna|bolognese|spaghetti bolognese", ["tomato", "fatty", "fructan", "onion_garlic", "lactose"]),
  F("quiche", "🥧", "quiche|quiche lorraine|tarte salée", "quiche|savoury tart", ["fried", "fructan", "lactose"]),
  F("croque", "🥪", "croque-monsieur|croque monsieur|croque-madame", "croque monsieur|toasted ham and cheese", ["fatty", "fructan", "lactose", "processed"]),
  F("blanquette", "🍲", "blanquette|blanquette de veau", "blanquette|veal stew in cream", ["fatty", "lactose", "onion_garlic", "alcohol"]),
  F("bourguignon", "🍲", "bœuf bourguignon|boeuf bourguignon|coq au vin|daube", "beef bourguignon|coq au vin|beef stew in wine", ["fatty", "alcohol", "onion_garlic"]),
  F("pot_au_feu", "🍲", "pot-au-feu|pot au feu|poule au pot", "pot-au-feu|boiled beef and vegetables", ["lean", "onion_garlic"], "limit"),
  F("ratatouille", "🍆", "ratatouille|caponata", "ratatouille", ["tomato", "onion_garlic", "acidic"]),
  F("couscous", "🍲", "couscous|tajine", "couscous|tagine", ["spicy", "gos", "onion_garlic", "fructan"]),
  F("steak_frites", "🥩", "steak frites|steak-frites|entrecôte frites", "steak and fries|steak frites", ["fried", "iron", "b12"]),
  F("nicoise", "🥗", "salade niçoise|salade composée", "nicoise salad", ["acidic", "onion_garlic", "tomato", "b12"]),
  F("crepe", "🥞", "crêpe|crêpes|galette|galette de sarrasin", "crepe|pancake|buckwheat galette", ["fatty", "lactose"], "limit"),
  F("gratin", "🧀", "gratin|gratin dauphinois|tartiflette|hachis parmentier|moussaka", "gratin|potato gratin|tartiflette|shepherd's pie|moussaka", ["fried", "lactose", "onion_garlic"]),
  F("risotto", "🍚", "risotto", "risotto", ["fatty", "onion_garlic", "alcohol", "lactose"]),
  F("fish_steamed", "🐟", "poisson vapeur|poisson en papillote|cabillaud riz", "steamed fish|fish en papillote", ["lean", "lowfodmap", "b12", "soothing"], "good"),
  F("chicken_rice", "🍗", "poulet riz|blanc de poulet riz|poulet haricots verts", "chicken and rice|chicken with green beans", ["lean", "lowfodmap", "soothing"], "good"),
  F("curry", "🍛", "curry|chili con carne|plat épicé", "curry|chili con carne|spicy dish", ["spicy", "onion_garlic", "fatty"]),
];

/* Ingredient keyword rules for packaged products (Open Food Facts) */
const W = alt => new RegExp("(?<![\\p{L}\\p{N}])(" + alt + ")(?![\\p{L}\\p{N}])", "iu");
const INGREDIENT_RULES = [
  [W("caf[ée]ine|caffeine|caf[ée]|coffee|guarana"), "caffeine"],
  [W("cacao|cocoa|chocolat|chocolate"), "chocolate"],
  [W("menthe|mint|peppermint|menthol"), "mint"],
  [W("alcool|alcohol|vin|wine|bi[èe]re|beer|rhum|rum|liqueur"), "alcohol"],
  [W("gaz|gaz[ée]ifi[ée]e?|carbonated|carbon dioxide|dioxyde de carbone|co2|p[ée]tillant"), "carbonated"],
  [W("acide citrique|citric acid|acide phosphorique|phosphoric acid|vinaigre|vinegar|jus de citron|lemon juice|e330|e338"), "acidic"],
  [W("orange|citron|lemon|lime|pamplemousse|grapefruit|agrumes?|citrus"), "citrus"],
  [W("tomates?|tomato(es)?|concentr[ée] de tomate"), "tomato"],
  [W("piment|chili|chilli|paprika fort|cayenne|capsaicin|harissa|jalape[ñn]o"), "spicy"],
  [W("oignons?|onions?|ail|garlic|[ée]chalote|shallot|poireau|leek"), "onion_garlic"],
  [W("sorbitol|xylitol|maltitol|mannitol|isomalt|e420|e421|e953|e965|e967|lactitol|erythritol"), "polyol"],
  [W("inuline|inulin|chicor[ée]e|chicory|fructo-?oligosaccharides?|fos"), "inulin"],
  [W("sirop de glucose-fructose|high fructose|fructose|sirop d'agave|agave|miel|honey"), "fructose"],
  [W("lait|milk|lactose|cr[èe]me|cream|lactos[ée]rum|whey|beurre|butter"), "lactose"],
  [W("pois chiches?|chickpeas?|lentilles?|lentils?|haricots?|beans?|soja|soy"), "gos"],
  [W("bl[ée]|wheat|seigle|rye|orge|barley"), "fructan"],
];
const LACTOSE_FREE = /(sans lactose|lactose[- ]free)/i;

function normalize(s) {
  return (s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/œ/g, "oe").trim();
}

function searchFoods(q, lang) {
  const n = normalize(q);
  if (!n) return [];
  const scored = [];
  for (const f of FOODS) {
    const names = (f.fr + "|" + f.en).split("|").map(normalize);
    let best = 0;
    for (const name of names) {
      if (name === n) best = Math.max(best, 100);
      else if (name.startsWith(n)) best = Math.max(best, 80 - name.length / 10);
      else if (n.length >= 3 && name.includes(n)) best = Math.max(best, 60);
      else if (n.length >= 4 && n.includes(name) && name.length >= 3) best = Math.max(best, 50 + name.length);
    }
    if (best) scored.push([best, f]);
  }
  return scored.sort((a, b) => b[0] - a[0]).map(x => x[1]);
}

function displayName(f, lang) {
  const n = (lang === "fr" ? f.fr : f.en).split("|")[0];
  return n.charAt(0).toUpperCase() + n.slice(1);
}

/* Compute verdict and 5-level indicators (1 very low … 5 very high) from tags.
   Base level follows the worst tag (≤0 → 1, 1 → 2, 2 → 3, 3 → 4); a second strong trigger (≥2) adds one level. */
function levelFrom(vals) {
  const worst = Math.max(0, ...vals);
  let lvl = [1, 2, 3, 4][worst] || 1;
  if (worst >= 2 && vals.filter(x => x >= 2).length >= 2) lvl++;
  else if (worst === 1 && vals.filter(x => x >= 1).length >= 3) lvl++;
  return Math.min(5, lvl);
}
function verdictFromTags(tags, override) {
  let r = 0, b = 0; const rs = [], bs = [];
  for (const t of new Set(tags)) { const d = TAGS[t]; if (!d) continue; r = Math.max(r, d.r); b = Math.max(b, d.b); rs.push(d.r); bs.push(d.b); }
  const worst = Math.max(r, b);
  let v = worst >= 3 ? "avoid" : worst >= 2 ? "limit" : "good";
  if (override) v = override;
  return { verdict: v, reflux: r, bloating: b, refluxLevel: levelFrom(rs), bloatLevel: levelFrom(bs) };
}
/* Results saved before the 5-level update used 0–3 */
function level5(res, k) { const v = res[k] | 0; return res.scale === 5 ? Math.max(1, Math.min(5, v || 1)) : [1, 2, 3, 4][Math.max(0, Math.min(3, v))]; }

const FREQ = {
  good: { fr: "Peut être consommé tous les jours, en portions normales.", en: "Fine daily, in normal portions." },
  limit: { fr: "1 à 2 fois par semaine, petite portion, plutôt le midi et jamais dans les 3 h avant le coucher.", en: "1–2 times a week, small portion, ideally at lunch and never within 3 hours of bedtime." },
  avoid: { fr: "À éviter, surtout tant que la gorge est irritée. Éventuellement réintroduire une très petite quantité plus tard, quand les symptômes sont calmés, pour tester.", en: "Avoid, especially while the throat is irritated. Later, once symptoms settle, you can test a very small amount." },
};

const COMBOS = {
  fried: { fr: "Ne pas associer avec alcool, café, sodas ou un dessert chocolaté : l'effet sur le sphincter s'additionne.", en: "Don't combine with alcohol, coffee, fizzy drinks or a chocolate dessert: the effects on the sphincter add up." },
  fatty: { fr: "Évitez de l'associer à d'autres aliments gras ou à une boisson gazeuse dans le même repas.", en: "Avoid pairing with other fatty foods or a fizzy drink in the same meal." },
  carbonated: { fr: "Jamais pendant un repas copieux : le gaz + le volume du repas distendent l'estomac.", en: "Never with a large meal: gas plus meal volume distend the stomach." },
  coffee: { fr: "Jamais à jeun, ni avec chocolat, viennoiserie ou cigarette. Si besoin, un petit café doux après un repas léger.", en: "Never on an empty stomach, nor with chocolate, pastries or smoking. If needed, a small mild coffee after a light meal." },
  caffeine: { fr: "Évitez de cumuler plusieurs sources de caféine (thé, café, cola, chocolat) dans la journée.", en: "Avoid stacking several caffeine sources (tea, coffee, cola, chocolate) in one day." },
  alcohol: { fr: "Jamais le soir avant le coucher, jamais avec un repas gras ou épicé.", en: "Never in the evening before bed, never with a fatty or spicy meal." },
  citrus: { fr: "Ne pas associer à d'autres aliments acides (tomate, vinaigrette, vin).", en: "Don't combine with other acidic foods (tomato, vinaigrette, wine)." },
  tomato: { fr: "Éviter avec ail, oignon, piment ou fromage fondu (pizza, sauce bolognaise).", en: "Avoid with garlic, onion, chilli or melted cheese (pizza, bolognese)." },
  onion_garlic: { fr: "Ne pas cumuler avec d'autres FODMAP (légumineuses, blé, pomme) au même repas. L'huile infusée à l'ail donne le goût sans les fructanes.", en: "Don't stack with other FODMAPs (legumes, wheat, apple) in one meal. Garlic-infused oil gives flavour without the fructans." },
  gos: { fr: "Petites portions (2 à 3 cuillères), bien rincées si en conserve, et pas avec oignon/ail.", en: "Small portions (2–3 tablespoons), rinsed if canned, and not with onion/garlic." },
  lactose: { fr: "Préférez la version sans lactose ; évitez de l'associer avec d'autres FODMAP.", en: "Prefer the lactose-free version; avoid pairing with other FODMAPs." },
  fructose: { fr: "Une seule portion de fruit par prise, pas de jus en plus.", en: "One portion of fruit at a time, no extra juice." },
  spicy: { fr: "Ne pas associer à l'alcool ou aux aliments acides.", en: "Don't combine with alcohol or acidic foods." },
  chocolate: { fr: "Jamais après un repas copieux ni le soir.", en: "Never after a big meal or in the evening." },
};

const ALTS = {
  coffee: { fr: "Tisane de camomille ou de fenouil, chicorée sans inuline ajoutée, petit café décaféiné doux après le repas", en: "Chamomile or fennel tea, or a small mild decaf after a meal" },
  caffeine: { fr: "Rooibos ou tisane douce (camomille, fenouil)", en: "Rooibos or gentle herbal tea (chamomile, fennel)" },
  carbonated: { fr: "Eau plate à température ambiante, eau de coco", en: "Still room-temperature water, coconut water" },
  citrus: { fr: "Melon, banane ferme, papaye, myrtilles", en: "Melon, firm banana, papaya, blueberries" },
  acidic: { fr: "Fruits peu acides : melon, banane ferme, papaye", en: "Low-acid fruit: melon, firm banana, papaya" },
  tomato: { fr: "Sauce à base de courge, carotte ou poivron cuit mixé, avec huile d'olive et basilic", en: "Sauce made from blended squash, carrot or cooked bell pepper with olive oil and basil" },
  fried: { fr: "Cuisson vapeur, au four ou en papillote ; frites au four maison avec peu d'huile", en: "Steamed, baked or en papillote; home oven fries with little oil" },
  fatty: { fr: "Version maigre (volaille, poisson blanc, fromage à pâte dure en petite quantité)", en: "Lean version (poultry, white fish, a little hard cheese)" },
  chocolate: { fr: "Banane ferme au sirop d'érable, compote de myrtilles", en: "Firm banana with maple syrup, blueberry compote" },
  mint: { fr: "Tisane de camomille, de fenouil ou de gingembre", en: "Chamomile, fennel or ginger tea" },
  alcohol: { fr: "Eau plate avec une tranche de concombre, tisane froide", en: "Still water with cucumber, iced herbal tea" },
  spicy: { fr: "Herbes douces : basilic, persil, thym, curcuma doux, gingembre", en: "Gentle herbs: basil, parsley, thyme, mild turmeric, ginger" },
  onion_garlic: { fr: "Vert de ciboule/oignon nouveau, ciboulette, huile infusée à l'ail", en: "Green parts of spring onion, chives, garlic-infused oil" },
  gos: { fr: "Tofu ferme, quinoa, petite portion de lentilles en conserve rincées", en: "Firm tofu, quinoa, a small portion of rinsed canned lentils" },
  lactose: { fr: "Lait/yaourt sans lactose, boisson amande, fromage à pâte dure", en: "Lactose-free milk/yogurt, almond milk, hard cheese" },
  polyol: { fr: "Bonbons ou desserts avec du sucre normal en petite quantité", en: "Small amounts of sweets made with regular sugar" },
  fructan: { fr: "Pain au levain, pain sans gluten, riz, quinoa, avoine", en: "Sourdough, gluten-free bread, rice, quinoa, oats" },
  cruciferous: { fr: "Courgette, carotte, haricots verts, épinards", en: "Zucchini, carrot, green beans, spinach" },
  fructose: { fr: "Banane ferme, myrtilles, melon, kiwi en petite quantité", en: "Firm banana, blueberries, melon" },
  inulin: { fr: "Produit sans inuline ni chicorée ajoutée", en: "A product without added inulin or chicory" },
  gum: { fr: "Rincer la bouche à l'eau, tisane après le repas", en: "Rinse mouth with water, herbal tea after meals" },
};

const NEXIUM_GENERAL = {
  fr: "Nexium (ésoméprazole) : à prendre 30 à 60 minutes avant le premier repas de la journée, avalé entier avec de l'eau. Il réduit l'acidité mais n'empêche pas le reflux lui-même : les aliments déclencheurs peuvent toujours provoquer remontées, irritation de la gorge et ballonnements.",
  en: "Nexium (esomeprazole): take 30–60 minutes before the first meal of the day, swallowed whole with water. It lowers acidity but does not stop reflux itself: trigger foods can still cause regurgitation, throat irritation and bloating.",
};

const DISCLAIMER = {
  fr: "Information générale, pas un avis médical. Chaque personne réagit différemment : notez vos réactions et parlez de tout changement de régime ou de traitement avec votre médecin ou gastro-entérologue.",
  en: "General information, not medical advice. Everyone reacts differently: track your reactions and discuss any change in diet or treatment with your doctor or gastroenterologist.",
};

/* Build a structured verdict (same shape as the AI result) from local knowledge */
function localAssessment(name, tags, override, lang, extra = {}) {
  const L = lang === "fr" ? "fr" : "en";
  const uniq = [...new Set(tags)];
  const { verdict, refluxLevel, bloatLevel } = verdictFromTags(uniq, override);
  const refluxReasons = [], bloatReasons = [], positives = [], nexium = [], src = new Set(["fmc_rgo", "nhs_reflux", "monash"]);
  for (const t of uniq) {
    const d = TAGS[t]; if (!d) continue;
    d.src.forEach(s => src.add(s));
    if (d.nexium) nexium.push(d[L]);
    else if (d.r > 0 && d.r >= d.b) refluxReasons.push(d[L]);
    else if (d.b > 0) bloatReasons.push(d[L]);
    else if (d.r < 0 || d.b < 0) positives.push(d[L]);
  }
  const combos = uniq.map(t => COMBOS[t]?.[L]).filter(Boolean);
  const alts = verdict === "good" ? [] : uniq.map(t => ALTS[t]?.[L]).filter(Boolean);
  if (extra.notes) refluxReasons.push(...extra.notes.map(n => n[L]));
  if (extra.bnotes) bloatReasons.push(...extra.bnotes.map(n => n[L]));
  (extra.src || []).forEach(s => src.add(s));
  src.add("nhs_esome");
  return {
    name,
    verdict,
    reflux_level: Math.min(5, refluxLevel + (extra.rBump || 0)),
    bloating_level: Math.min(5, bloatLevel + (extra.bBump || 0)),
    scale: 5,
    frequency: FREQ[verdict][L],
    summary: summaryFor(verdict, L),
    reflux_reasons: refluxReasons,
    bloating_reasons: bloatReasons,
    benefits: positives,
    combine_avoid: [...new Set(combos)].slice(0, 4),
    alternatives: [...new Set(alts)].slice(0, 3),
    nexium_note: [NEXIUM_GENERAL[L], ...nexium].join(" "),
    tips: [],
    sources: [...src].filter(s => SOURCES[s]),
    origin: "local",
  };
}

function summaryFor(v, L) {
  return {
    good: { fr: "Bien toléré en cas de reflux et de ballonnements.", en: "Well tolerated with reflux and bloating." },
    limit: { fr: "Possible avec modération : petite portion, bien mastiquer, pas le soir.", en: "OK in moderation: small portion, chew well, not in the evening." },
    avoid: { fr: "Déconseillé pour son reflux et/ou ses ballonnements.", en: "Not recommended for her reflux and/or bloating." },
  }[v][L];
}

/* Analyse an Open Food Facts product */
function analyseProduct(p, lang) {
  let text = [p.product_name, p.generic_name, p.ingredients_text, p.ingredients_text_fr, p.ingredients_text_en, p.categories, (p.categories_tags || []).join(" ")].filter(Boolean).join(" ");
  text = text.replace(/l[ée]cithines?\s*(de\s*)?\[?\s*(soja|soy[a]?)\s*\]?|soy(a)? lecithin/giu, "");
  const tags = [];
  for (const [re, tag] of INGREDIENT_RULES) if (re.test(text)) tags.push(tag);
  if (LACTOSE_FREE.test(text)) { const i = tags.indexOf("lactose"); if (i >= 0) tags.splice(i, 1); }
  const n = p.nutriments || {};
  const notes = [];
  const fat = num(n.fat_100g), sugar = num(n.sugars_100g), salt = num(n.salt_100g);
  if (fat != null) {
    if (fat > 17.5) { tags.push("highfat"); notes.push({ fr: `Très gras : ${fat} g de lipides / 100 g (seuil « élevé » : 17,5 g).`, en: `High fat: ${fat} g per 100 g (UK "high" threshold: 17.5 g).` }); }
    else if (fat > 8) tags.push("fatty");
  }
  if (sugar != null && sugar > 22.5) tags.push("sugary");
  if (salt != null && salt > 1.5) tags.push("processed");
  if ((p.nova_group || 0) >= 4) tags.push("processed");
  const isDrink = /beverage|boisson|drink/i.test(text);
  if (!tags.some(t => TAGS[t].r > 0 || TAGS[t].b > 0)) tags.push("lowacid");
  const res = localAssessment(p.product_name || p.generic_name || "?", tags, null, lang, { notes, src: ["off_fr"] });
  if (isDrink && tags.includes("carbonated")) res.tips.push(lang === "fr" ? "Boisson gazeuse : laisser dégazer ou préférer l'eau plate." : "Fizzy drink: let it go flat or choose still water.");
  return res;
}
function num(x) { const v = parseFloat(x); return isNaN(v) ? null : Math.round(v * 10) / 10; }
