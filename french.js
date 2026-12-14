/* French data sources.
   - Ciqual (ANSES, Licence Ouverte): composition per 100 g of ~3 400 foods as eaten in France, bundled in ciqual-data.js.
     Used to find foods that are not in the built-in list and to refine the reflux / bloating levels with real values
     (fat, organic acids, lactose, excess fructose, polyols, alcohol, sugars, fibre).
   - Open Food Facts France for barcodes (see app.js). */

/* Built-in food -> Ciqual 2025 code (checked by hand; null = no good equivalent) */
const CIQUAL_MAP = {water: 18066, sparkling_water: 18046, coffee: 18004, decaf: 18072, black_tea: 18154, green_tea: 18155, chamomile: 18022, ginger_tea: 18022, fennel_tea: 18022, mint_tea: 18022, orange_juice: 2013, apple_juice: 2074, cola: 18018, diet_soda: 18060, beer: 5001, wine: 5210, champagne: 5207, spirits: 1005, milk: 19033, lf_milk: 19060, almond_milk: 18107, oat_milk: 18899, soy_milk: 18900, ripe_banana: 13005, melon: 13026, lemon: 13009, grapes: 13395, cherry: 13008, dried_fruit: 13996, green_beans: 20030, spinach: 20027, potato: 4003, tomato: 20276, mushroom: 20010, cabbage: 20069, pickles: 11004, lentils: 20360, rice: 9104, pasta: 9811, chicken: 36018, fish: 26249, egg: 22010, fried_egg: 22505, tofu: 20904, red_meat: 6200, sausage: 30780, ham: 28910, burger: 25413, yogurt: 19593, lf_yogurt: null, hard_cheese: 12110, cream: 19410, almonds: 15000, candy: 31097, sugarfree_candy: 31128, lasagna: 25081, couscous: 25152, curry: null, steak_frites: null, nicoise: null, fish_steamed: 26025, chicken_rice: null, cake: 23000, cereal: 32003};

const CQ = { code: 0, name: 1, grp: 2, fat: 3, fib: 4, sug: 5, fru: 6, glu: 7, lac: 8, pol: 9, acid: 10, alc: 11 };
const CIQUAL_ROWS = (typeof CIQUAL_DATA !== "undefined" ? CIQUAL_DATA : []).map(r => ({ r, n: normalize(r[1]), head: normalize(r[1].split(",")[0]) }));
const CQ_STOP = new Set(["de", "du", "des", "la", "le", "les", "l", "d", "a", "au", "aux", "et", "en", "un", "une", "with", "the", "of"]);
const cqWords = s => normalize(s).replace(/[^a-z0-9]+/g, " ").split(" ").filter(w => w && !CQ_STOP.has(w));
// Prefer the plain, everyday form of a food when several Ciqual entries match
const CQ_PREFER = /\b(cru|crue|crus|crues|nature|frais|fraiche|entier|entiere|pulpe et peau|preemballe|boisson|infusee|cuit|cuite|moyen)\b/;
const CQ_AVOID = /\b(deshydrate|deshydratee|lyophilise|poudre|soluble|moulu|zeste|acerola|pane|pilon|concentre|sec|seche|preleve|prelevee|martinique|guadeloupe|reunion|guyane|mayotte|grece)\b/;
const sing = s => s.split(" ").map(w => w.length > 3 ? w.replace(/[sx]$/, "") : w).join(" ");

/* Returns [{ row, score }] best first */
function ciqualSearch(q, max = 5) {
  const qw = cqWords(q); if (!qw.length || !CIQUAL_ROWS.length) return [];
  const nq = qw.join(" ");
  const out = [];
  for (const e of CIQUAL_ROWS) {
    const words = e.n.replace(/[^a-z0-9]+/g, " ").split(" ");
    let ok = true, score = 0;
    for (const w of qw) {
      if (words.includes(w)) score += 10;
      else if (w.length >= 3 && words.some(x => x.startsWith(w))) score += 6;
      else if (w.length >= 4 && words.some(x => x.length >= 4 && w.startsWith(x))) score += 5; // plural typed, singular in table
      else { ok = false; break; }
    }
    if (!ok) continue;
    const head = sing(cqWords(e.head).join(" ")), sq = sing(nq);
    if (head === sq) score += 30;
    else if (head.startsWith(sq)) score += 15;
    if (/aliment moyen|pret a boire/.test(e.n)) score += 3;
    if (CQ_PREFER.test(e.n)) score += 4;
    if (CQ_AVOID.test(e.n)) score -= 8;
    score -= e.n.length / 12;
    out.push({ row: e.r, score });
  }
  return out.sort((a, b) => b.score - a.score).slice(0, max);
}
/* A match good enough to show without asking: every typed word found and the main name matches */
function ciqualBest(q) {
  const m = ciqualSearch(q, 1)[0];
  if (!m) return null;
  const head = sing(cqWords(m.row[1].split(",")[0]).join(" ")), nq = sing(cqWords(q).join(" "));
  return (head === nq || head.startsWith(nq) || nq.startsWith(head) || m.score >= 25) ? m.row : null;
}
function ciqualByCode(code) { code = +code; const e = CIQUAL_ROWS.find(x => x.r[0] === code); return e ? e.r : null; }

/* Nutrient signals -> tags, extra level bumps and readable notes with the actual values */
const fmt = (v, L) => (Math.round(v * 10) / 10).toString().replace(".", L === "fr" ? "," : ".");
// Acidity matters for plant foods, drinks and sauces (fruit acids, vinegar); in meat, fish, dairy and cereals the measured acids are mostly lactic acid from the food itself
const CQ_ACID_GROUPS = /^(legumes|fruits|boissons sans alcool|boisson alcoolisees|sauces|condiments|salades composees et crudites|confitures et assimiles|sorbets|soupes)$/;
// Fats and seasonings are eaten by the spoonful: per 100 g values overstate them
const CQ_SPOON_GROUPS = /^(beurres|huiles et graisses vegetales|margarines|huiles de poissons|autres matieres grasses|epices|herbes|condiments|sels|aides culinaires)$/;
// Polyol figures for fresh fruit are not reliable enough here (Monash data used instead, in the built-in list)
const CQ_POLYOL_GROUPS = /^(confiseries non chocolatees|chocolats et produits a base de chocolat|biscuits sucres|gateaux et patisseries|denrees destinees a une alimentation particuliere|barres cerealieres|glaces|desserts glaces|boissons sans alcool)$/;
function ciqualSignals(row) {
  const v = k => row[CQ[k]];
  const grp = normalize(row[2] || "");
  const tags = [], notes = [], bnotes = [];
  let rBump = 0, bBump = 0;
  const fat = v("fat"), acid = v("acid"), alc = v("alc"), fru = v("fru"), glu = v("glu"), lac = v("lac"), pol = v("pol"), sug = v("sug"), fib = v("fib");
  if (fat != null) {
    if (fat > 17.5 && CQ_SPOON_GROUPS.test(grp)) { tags.push("fatty"); notes.push({ fr: `Ciqual : ${fmt(fat, "fr")} g de lipides / 100 g. Matière grasse : à garder en petite quantité (1 cuillère à café par repas).`, en: `Ciqual: ${fmt(fat)} g fat per 100 g. Use sparingly (1 teaspoon per meal).` }); }
    else if (fat > 17.5) { tags.push("highfat"); notes.push({ fr: `Ciqual : ${fmt(fat, "fr")} g de lipides / 100 g (seuil « élevé » : 17,5 g).`, en: `Ciqual: ${fmt(fat)} g fat per 100 g (high above 17.5 g).` }); if (fat > 35) rBump++; }
    else if (fat > 8) { tags.push("fatty"); notes.push({ fr: `Ciqual : ${fmt(fat, "fr")} g de lipides / 100 g (modéré).`, en: `Ciqual: ${fmt(fat)} g fat per 100 g (moderate).` }); }
  }
  if (acid != null && CQ_ACID_GROUPS.test(grp)) {
    if (acid >= 2) tags.push("acid_high");
    else if (acid >= 0.8) tags.push("acidic");
    else if (acid >= 0.4) tags.push("acid_mild");
    if (acid >= 0.4) notes.push({ fr: `Ciqual : ${fmt(acid, "fr")} g d'acides organiques / 100 g.`, en: `Ciqual: ${fmt(acid)} g organic acids per 100 g.` });
  }
  if (alc != null && alc >= 0.5) { tags.push("alcohol"); notes.push({ fr: `Ciqual : ${fmt(alc, "fr")} g d'alcool / 100 g.`, en: `Ciqual: ${fmt(alc)} g alcohol per 100 g.` }); }
  if (fru != null && glu != null && fru >= 3 && fru - glu > 1.5) {
    tags.push("fructose"); bnotes.push({ fr: `Ciqual : fructose ${fmt(fru, "fr")} g contre glucose ${fmt(glu, "fr")} g / 100 g. Le fructose en excès fermente.`, en: `Ciqual: fructose ${fmt(fru)} g vs glucose ${fmt(glu)} g per 100 g. Excess fructose ferments.` });
    if (fru - glu > 4) bBump++;
  }
  if (lac != null) {
    if (lac >= 4) { tags.push("lactose"); bnotes.push({ fr: `Ciqual : ${fmt(lac, "fr")} g de lactose / 100 g.`, en: `Ciqual: ${fmt(lac)} g lactose per 100 g.` }); }
    else if (lac >= 1) { tags.push("lactose_low"); bnotes.push({ fr: `Ciqual : ${fmt(lac, "fr")} g de lactose / 100 g (peu).`, en: `Ciqual: ${fmt(lac)} g lactose per 100 g (low).` }); }
  }
  if (pol != null && pol >= 0.5 && CQ_POLYOL_GROUPS.test(grp)) { tags.push("polyol"); bnotes.push({ fr: `Ciqual : ${fmt(pol, "fr")} g de polyols / 100 g.`, en: `Ciqual: ${fmt(pol)} g polyols per 100 g.` }); }
  if (sug != null && sug > 22.5) tags.push("sugary");
  if (fib != null && fib >= 3) tags.push("fiber");
  return { tags, notes, bnotes, rBump, bBump, lactoseKnown: lac != null };
}

const CQ_NAME_RULES = [
  [W("petits? pois|pois cass[ée]s|f[èe]ves?|flageolets?"), "gos"],
  [W("choux?|chou-fleur|chou-rave|brocolis?|choux de bruxelles"), "cruciferous"],
  [W("champignons?"), "polyol"],
  [W("artichauts?|topinambours?|salsifis"), "inulin"],
  [W("frits?|frites?|beignets?|pan[ée]e?s?|rissol[ée]e?s?|friture|chips"), "fried"],
  [W("vapeur|poch[ée]e?s?|bouilli|cuit à l'eau|cuite à l'eau"), "lean"],
];
/* Built-in food whose name starts the Ciqual name ("Chou rouge, cuit" -> chou), longest name wins */
function foodForCiqual(row) {
  const head = " " + cqWords(row[1].split(",")[0]).join(" ") + " ";
  let best = null, len = 0;
  for (const f of FOODS) for (const n of f.fr.split("|")) {
    const w = cqWords(n).join(" ");
    if (w.length > len && (head.startsWith(" " + w + " ") || head.startsWith(" " + w + "s "))) { best = f; len = w.length; }
  }
  return best;
}
const CQ_DISH_GROUPS = /^(plats composes|salades composees et crudites|pizzas, tartes et crepes salees|sandwichs|feuilletees et autres entrees|soupes)$/;
/* Assessment for a Ciqual food that is not in the built-in list */
function ciqualAssessment(row, lang) {
  const name = row[1];
  const text = name + " " + (row[2] || "");
  const sig = ciqualSignals(row);
  const grp = normalize(row[2] || "");
  const known = foodForCiqual(row);
  const tags = known ? [...known.tags] : [];
  if (grp === "legumineuses") tags.push("gos");
  for (const [re, tag] of INGREDIENT_RULES) if (re.test(name)) tags.push(tag);
  for (const [re, tag] of CQ_NAME_RULES) if (re.test(name)) tags.push(tag);
  if (/boissons? alcoolis/i.test(text)) tags.push("alcohol");
  // measured lactose wins over the "milk / cream / butter" keyword guess
  let all = [...tags, ...sig.tags];
  if (sig.lactoseKnown) all = all.filter(t => t !== "lactose" || sig.tags.includes("lactose"));
  if (LACTOSE_FREE.test(name)) all = all.filter(t => t !== "lactose" && t !== "lactose_low");
  all = dedupeFamilies(all);
  if (!all.some(t => TAGS[t] && (TAGS[t].r > 0 || TAGS[t].b > 0))) all.push("lowacid");
  const res = localAssessment(name, all, null, lang, { notes: sig.notes, bnotes: sig.bnotes, rBump: sig.rBump, bBump: sig.bBump, src: ["ciqual"] });
  // a ready-made dish depends on its recipe (onion, garlic, cream, wine, spices are not in the composition table)
  if (!known && CQ_DISH_GROUPS.test(grp) && res.verdict === "good") {
    const L = lang === "fr" ? "fr" : "en";
    res.verdict = "limit"; res.frequency = FREQ.limit[L]; res.summary = summaryFor("limit", L);
    res.reflux_level = Math.max(2, res.reflux_level); res.bloating_level = Math.max(2, res.bloating_level);
    res.tips.push(L === "fr" ? "Plat composé : sa tolérance dépend de la recette (oignon, ail, crème, vin, épices). Avec la clé IA, l'analyse détaille chaque ingrédient." : "Ready-made dish: tolerance depends on the recipe (onion, garlic, cream, wine, spices). With the AI key, each ingredient is analysed.");
  }
  return res;
}
/* Tags that say the same thing at different strengths: keep only the strongest of each family */
const CQ_FAMILIES = [["acid_high", "citrus", "tomato", "acidic", "acid_mild"], ["fried", "highfat", "fatty"], ["lactose", "lactose_low"]];
function dedupeFamilies(tags) {
  let out = [...new Set(tags)];
  for (const fam of CQ_FAMILIES) {
    const present = fam.filter(t => out.includes(t));
    if (present.length > 1) { const keep = present.sort((a, b) => TAGS[b].r + TAGS[b].b - TAGS[a].r - TAGS[a].b)[0]; out = out.filter(t => !fam.includes(t) || t === keep); }
  }
  return out;
}
/* Built-in food: keep its verdict (expert-curated), refine the levels and reasons with Ciqual values */
function foodWithCiqual(f, row, lang) {
  const name = displayName(f, lang);
  const base = f.v || verdictFromTags(f.tags).verdict;
  if (!row) return localAssessment(name, f.tags, f.v, lang);
  const sig = ciqualSignals(row);
  // a curated tag of the same family (acidity, fat, lactose) wins over the measured one
  let extra = sig.tags.filter(t => !f.tags.includes(t) && !CQ_FAMILIES.some(fam => fam.includes(t) && fam.some(x => f.tags.includes(x))));
  if (f.tags.includes("lactose") || /sans lactose|lactose-free/i.test(f.fr)) extra = extra.filter(t => t !== "lactose_low");
  const curated = localAssessment(name, f.tags, f.v, lang);
  const res = localAssessment(name, [...f.tags, ...extra], base, lang, { notes: sig.notes, bnotes: sig.bnotes, rBump: sig.rBump, bBump: sig.bBump, src: ["ciqual"] });
  // the expert-curated rating stays the reference: Ciqual can refine it by one level at most
  res.reflux_level = Math.min(res.reflux_level, curated.reflux_level + 1);
  res.bloating_level = Math.min(res.bloating_level, curated.bloating_level + 1);
  return res;
}
/* Ciqual entry for a built-in food: explicit mapping first, else best name match */
function ciqualForFood(f) {
  if (typeof CIQUAL_MAP !== "undefined" && f.id in CIQUAL_MAP) return CIQUAL_MAP[f.id] ? ciqualByCode(CIQUAL_MAP[f.id]) : null;
  return ciqualBest(f.fr.split("|")[0]);
}
/* Compact composition for the result card and the AI prompt */
function ciqualFacts(row) {
  const k = ["fat", "fib", "sug", "acid", "lac", "fru", "glu", "pol", "alc"];
  const o = { code: row[0], name: row[1] };
  k.forEach(x => o[x] = row[CQ[x]]);
  return o;
}
function ciqualPrompt(c) {
  const g = v => v == null ? "?" : v;
  return `French food composition table Ciqual (ANSES), entry "${c.name}" per 100 g: fat ${g(c.fat)} g, fibre ${g(c.fib)} g, sugars ${g(c.sug)} g, organic acids ${g(c.acid)} g, lactose ${g(c.lac)} g, fructose ${g(c.fru)} g, glucose ${g(c.glu)} g, polyols ${g(c.pol)} g, alcohol ${g(c.alc)} g.`;
}
