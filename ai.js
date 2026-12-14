/* Gemini (Google AI Studio free tier) client. The key is stored on the phone only. */
const GEMINI_BASE = "https://generativelanguage.googleapis.com/v1beta";
// Flash-Lite first (fastest, free tier); the bigger Flash models are the fallback if it errors.
const MODEL_PREFS = ["gemini-3.5-flash-lite", "gemini-3.1-flash-lite", "gemini-flash-lite-latest", "gemini-2.5-flash-lite", "gemini-3.8-flash", "gemini-3.6-flash", "gemini-flash-latest", "gemini-3.5-flash", "gemini-3-flash-preview", "gemini-2.5-flash"];
const MODELS_V = 2; // bump to drop the cached model order on phones

const AI_SCHEMA = {
  type: "OBJECT",
  properties: {
    name: { type: "STRING", description: "Short name of the food, drink or meal" },
    identified: { type: "ARRAY", items: { type: "STRING" }, description: "For photos: each food/drink you recognised" },
    is_dish: { type: "BOOLEAN", description: "true for a prepared dish, recipe, meal or multi-ingredient product" },
    cooking_method: { type: "STRING", description: "For dishes: usual cooking method and why it matters (frying, gratin, simmered, steamed…)" },
    components: { type: "ARRAY", description: "For dishes: the usual ingredients of the classic recipe, each rated for her", items: { type: "OBJECT", properties: {
      item: { type: "STRING" }, verdict: { type: "STRING", enum: ["good", "limit", "avoid"] }, note: { type: "STRING", description: "few words: why" } }, required: ["item", "verdict"] } },
    make_it_safer: { type: "ARRAY", items: { type: "STRING" }, description: "For dishes: concrete changes to the recipe or order (swap, remove, cooking, portion) that make it suitable" },
    recognised: { type: "BOOLEAN", description: "false if the input is not food/drink or cannot be identified" },
    verdict: { type: "STRING", enum: ["good", "limit", "avoid"] },
    reflux_level: { type: "INTEGER", description: "Reflux/throat risk on 5 levels: 1 very low, 2 low, 3 moderate, 4 high, 5 very high" },
    bloating_level: { type: "INTEGER", description: "Bloating risk on 5 levels: 1 very low, 2 low, 3 moderate, 4 high, 5 very high" },
    summary: { type: "STRING" },
    frequency: { type: "STRING", description: "How often and how much, and best time of day" },
    reflux_reasons: { type: "ARRAY", items: { type: "STRING" } },
    bloating_reasons: { type: "ARRAY", items: { type: "STRING" } },
    benefits: { type: "ARRAY", items: { type: "STRING" } },
    combine_avoid: { type: "ARRAY", items: { type: "STRING" } },
    alternatives: { type: "ARRAY", items: { type: "STRING" } },
    nexium_note: { type: "STRING" },
    tips: { type: "ARRAY", items: { type: "STRING" } },
    sources: { type: "ARRAY", items: { type: "STRING", enum: Object.keys(SOURCES) } },
  },
  // verdict and summary first, so the streamed answer can be shown while the rest is written
  propertyOrdering: ["name", "recognised", "verdict", "reflux_level", "bloating_level", "summary", "identified", "is_dish", "cooking_method", "components", "make_it_safer", "frequency", "reflux_reasons", "bloating_reasons", "benefits", "combine_avoid", "alternatives", "nexium_note", "tips", "sources"],
  required: ["name", "recognised", "verdict", "reflux_level", "bloating_level", "summary", "frequency", "reflux_reasons", "bloating_reasons", "combine_avoid", "alternatives", "nexium_note", "sources"],
};

function systemPrompt(profile, lang) {
  const srcList = Object.entries(SOURCES).map(([k, s]) => `- ${k}: ${s.title}`).join("\n");
  return `You are a registered dietitian and gastroenterology nutrition expert. You assess one food, drink, packaged product or meal for ONE specific person and answer ONLY with the JSON schema.

PERSON
- Woman, ${profile.age} years old.
- Severe gastro-oesophageal reflux with oesophagitis-type irritation reaching the throat (laryngopharyngeal reflux: hoarseness, throat burning).
- Heavy, immediate abdominal bloating after eating.
- Takes Nexium (esomeprazole) ${profile.dose} once daily${profile.nexiumTime ? ", usually at " + profile.nexiumTime : ""}.
${profile.notes ? "- Her own notes: " + profile.notes : ""}

EVIDENCE BASE (use these principles, be specific, do not invent studies)
- ACG 2022 GERD guideline, NICE CG184, NHS, Mayo Clinic, NIH NIDDK: common reflux triggers are fatty/fried food, chocolate, coffee/caffeine, mint, alcohol, carbonated drinks, citrus, tomato, spicy food, onion/garlic, large meals and eating within 3 h of lying down. Triggers are individual; weight control, smaller meals, head-of-bed elevation help.
- LPR (Koufman 2011): acidic foods/drinks (pH < 4–5) reactivate pepsin in the throat; a low-acid diet helps, so acidity matters more for her than for typical heartburn.
- Bloating (Monash University low-FODMAP, NHS): fructans (wheat, onion, garlic), GOS (legumes, cashews), lactose, excess fructose (apple, pear, mango, honey, HFCS), polyols (sorbitol, mannitol, xylitol, maltitol; stone fruit, mushrooms, cauliflower, sugar-free products), inulin/chicory, carbonation, chewing gum, eating fast. Portion size changes FODMAP load: mention safe portions when relevant.
- French references: FMC-HGE / SNFGE (Zerbib, POST'U 2024): weight loss, fewer high-fat and high-calorie meals, fewer simple sugars, less coffee/tea/sodas, identify and remove personal trigger foods (spicy, chocolate, pizza, tomato, fried food), 2–3 h between dinner and lying down. VIDAL RGO de l'adulte. Ciqual (ANSES) is the French food composition table: when Ciqual values are given in the request, use them (fat, organic acids as an acidity proxy, lactose, fructose minus glucose for excess fructose, polyols, alcohol) and quote the relevant numbers.
- Nexium/esomeprazole (NHS, MedlinePlus, FDA, NIH ODS): take 30–60 min before the first meal; it lowers acid but does not stop reflux of stomach contents, so trigger foods still matter. Long-term use can reduce absorption of vitamin B12, magnesium, calcium and iron; avoid St John's wort; long-term PPI use is linked to fracture risk and low magnesium. Mention a relevant food-specific point (e.g. B12/calcium/iron/magnesium source, timing relative to the tablet) rather than generic text only.
- Age 55 (likely peri/post-menopausal): calcium, vitamin D, B12 and protein needs matter.

RULES
- reflux_level and bloating_level: 1 very low (no issue), 2 low, 3 moderate (portion/timing matter), 4 high (usually avoid), 5 very high (strong trigger, several triggers combined or large dose).
- verdict: "good" = suits her well; "limit" = acceptable in small portions, with frequency given; "avoid" = likely to worsen reflux/throat or bloating.
- Be concrete: portion (grams or household measures), how often per week, best time of day, preparation that makes it safer (cooking method, peeling, ripeness, lactose-free, rinsing canned legumes).
- combine_avoid: concrete foods/drinks not to mix with it and why in a few words. alternatives: concrete safer swaps (only if verdict is not "good", else may be empty).
- DISHES (typed or photographed: e.g. "blanquette de veau", "lasagnes", "couscous", "salade niçoise", "quiche lorraine", a restaurant plate): set is_dish=true; break it down into the ingredients of the usual classic recipe (as typically prepared in France unless stated) including hidden ones (onion/garlic in sauces and stocks, cream, butter, wine, spices, tomato, vinegar, wheat flour/pastry, cheese), rate each component, describe the cooking method, give the verdict for the whole dish, and in make_it_safer say how to order or cook it so she can still enjoy it (e.g. sauce on the side, no onion/garlic, steamed instead of fried, smaller portion, lunch not dinner).
- For packaged products, analyse the ingredient list and nutrition (fat/100 g > 17.5 is high) and name problematic ingredients.
- For photos, identify every item; judge the whole meal; set recognised=false if it is not food or drink.
- sources: choose 2–5 ids from this list only:
${srcList}
- Keep each list item to one sentence. Write everything in ${lang === "fr" ? "French" : "English"}.
- Do not diagnose. This is general dietary guidance.`;
}

async function listModels(key) {
  const cached = JSON.parse(localStorage.getItem("rc_models") || "null");
  if (cached && cached.key === key.slice(-6) && cached.v === MODELS_V && Date.now() - cached.t < 3 * 864e5) return cached.models;
  const r = await fetch(`${GEMINI_BASE}/models?pageSize=200`, { headers: { "x-goog-api-key": key } });
  if (!r.ok) throw await apiError(r);
  const j = await r.json();
  const avail = (j.models || []).filter(m => (m.supportedGenerationMethods || []).includes("generateContent")).map(m => m.name.replace("models/", ""));
  const usable = avail.filter(n => /flash/.test(n) && !/(tts|live|image|audio|transcribe|embed|thinking-exp|native)/.test(n));
  const ordered = [...MODEL_PREFS.filter(m => usable.includes(m)), ...usable.filter(m => !MODEL_PREFS.includes(m)).sort().reverse()];
  const models = ordered.length ? ordered : MODEL_PREFS;
  localStorage.setItem("rc_models", JSON.stringify({ key: key.slice(-6), v: MODELS_V, t: Date.now(), models }));
  return models;
}

async function apiError(r) {
  let msg = r.status + "";
  try { const j = await r.json(); msg = j.error?.message || msg; } catch (e) {}
  const err = new Error(msg); err.status = r.status; return err;
}

function genConfig(model, thinking) {
  const g = { responseMimeType: "application/json", responseSchema: AI_SCHEMA };
  // Gemini 3.x: short thinking is much faster; Google advises leaving temperature at its default there.
  if (thinking && /^gemini-(3|flash)/.test(model)) g.thinkingConfig = { thinkingLevel: "low" };
  else g.temperature = 0.3;
  return g;
}

/* Fields readable from a JSON answer that is still being written. */
function partialFields(txt) {
  const str = k => { const m = txt.match(new RegExp(`"${k}"\\s*:\\s*"((?:[^"\\\\]|\\\\.)*)`)); if (!m) return ""; try { return JSON.parse('"' + m[1].replace(/\\u[0-9a-fA-F]{0,3}$|\\$/, "") + '"'); } catch (e) { return ""; } };
  const num = k => { const m = txt.match(new RegExp(`"${k}"\\s*:\\s*(\\d)`)); return m ? +m[1] : 0; };
  const v = txt.match(/"verdict"\s*:\s*"(good|limit|avoid)"/);
  return { name: str("name"), verdict: v ? v[1] : "", reflux_level: num("reflux_level"), bloating_level: num("bloating_level"), summary: str("summary") };
}

/* Streams one model's answer (server-sent events) and returns the full JSON text. */
async function streamModel(model, body, key, onPartial) {
  const r = await fetch(`${GEMINI_BASE}/models/${model}:streamGenerateContent?alt=sse`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": key },
    body: JSON.stringify(body),
  });
  if (!r.ok) throw await apiError(r);
  let txt = "", buf = "", last = "";
  const lines = chunk => {
    buf += chunk;
    const ls = buf.split(/\r?\n/); buf = ls.pop();
    for (const l of ls) {
      if (!l.startsWith("data:")) continue;
      let j; try { j = JSON.parse(l.slice(5)); } catch (e) { continue; }
      if (j.error) throw Object.assign(new Error(j.error.message || "AI error"), { status: j.error.code });
      txt += (j.candidates?.[0]?.content?.parts || []).filter(p => !p.thought).map(p => p.text || "").join("");
    }
    if (onPartial && txt) {
      const p = partialFields(txt), sig = JSON.stringify(p);
      if (sig !== last) { last = sig; try { onPartial(p); } catch (e) {} }
    }
  };
  if (r.body && r.body.getReader) {
    const rd = r.body.getReader(), dec = new TextDecoder();
    for (;;) { const { done, value } = await rd.read(); if (done) break; lines(dec.decode(value, { stream: true })); }
    lines(dec.decode() + "\n");
  } else lines(await r.text() + "\n");
  return txt;
}

async function geminiAssess({ key, profile, lang, text, imageB64, mime, onPartial }) {
  const models = await listModels(key);
  const parts = [{ text }];
  if (imageB64) parts.push({ inline_data: { mime_type: mime || "image/jpeg", data: imageB64 } });
  const base = {
    systemInstruction: { parts: [{ text: systemPrompt(profile, lang) }] },
    contents: [{ role: "user", parts }],
  };
  let lastErr;
  // up to 2 Flash-Lite models, then up to 2 full Flash models as fallback
  const tryList = [...models.filter(m => /lite/.test(m)).slice(0, 2), ...models.filter(m => !/lite/.test(m)).slice(0, 2)];
  for (const model of tryList) {
    try {
      let txt;
      try { txt = await streamModel(model, { ...base, generationConfig: genConfig(model, true) }, key, onPartial); }
      catch (e) {
        // an alias that does not accept thinkingLevel: same model, without it
        if (e.status === 400 && /think/i.test(e.message)) txt = await streamModel(model, { ...base, generationConfig: genConfig(model, false) }, key, onPartial);
        else throw e;
      }
      const out = JSON.parse(txt);
      out.origin = "ai"; out.model = model; out.scale = 5;
      out.reflux_level = Math.max(1, Math.min(5, out.reflux_level | 0 || 1)); out.bloating_level = Math.max(1, Math.min(5, out.bloating_level | 0 || 1));
      out.sources = (out.sources || []).filter(s => SOURCES[s]);
      return out;
    } catch (e) {
      if ([400, 401, 403].includes(e.status) && /key|permission|API_KEY/i.test(e.message)) throw e;
      lastErr = e;
    }
  }
  throw lastErr || new Error("AI unavailable");
}

async function testKey(key) {
  localStorage.removeItem("rc_models");
  const models = await listModels(key);
  return models[0];
}
