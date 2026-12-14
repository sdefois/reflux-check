/* Food Check: main app */
{
const $ = s => document.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const store = {
  get(k, d) { try { const v = localStorage.getItem("rc_" + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem("rc_" + k, JSON.stringify(v)); } catch (e) {} if (DURABLE_KEYS.includes(k)) durableSave(); },
};
/* iOS home-screen apps can lose localStorage if the app is closed right after saving.
   Settings are therefore also written to IndexedDB and Cache Storage (both committed to disk) and restored at launch. */
const DURABLE_KEYS = ["key", "onboarded", "visited", "langV", "profile", "lang", "react", "fav", "hist", "news"];
const SETTINGS_URL = "rc-settings.json";
function idb() {
  return new Promise((res, rej) => { const r = indexedDB.open("reflux-check", 1); r.onupgradeneeded = () => r.result.createObjectStore("kv"); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
}
async function durableSave() {
  const data = {}; DURABLE_KEYS.forEach(k => { const v = store.get(k, undefined); if (v !== undefined) data[k] = v; });
  try { const db = await idb(); await new Promise((res, rej) => { const tx = db.transaction("kv", "readwrite"); tx.objectStore("kv").put(data, "settings"); tx.oncomplete = res; tx.onerror = () => rej(tx.error); }); } catch (e) {}
  try { const c = await caches.open("reflux-check-settings"); await c.put(SETTINGS_URL, new Response(JSON.stringify(data), { headers: { "Content-Type": "application/json" } })); } catch (e) {}
}
async function durableRestore() {
  if (DURABLE_KEYS.every(k => localStorage.getItem("rc_" + k) != null)) return;
  let data = null;
  try { const db = await idb(); data = await new Promise(res => { const r = db.transaction("kv").objectStore("kv").get("settings"); r.onsuccess = () => res(r.result || null); r.onerror = () => res(null); }); } catch (e) {}
  if (!data || !data.key) { try { const c = await caches.open("reflux-check-settings"); const r = await c.match(SETTINGS_URL); if (r) data = await r.json(); } catch (e) {} }
  if (data) for (const k of DURABLE_KEYS) if (data[k] !== undefined && localStorage.getItem("rc_" + k) == null) { try { localStorage.setItem("rc_" + k, JSON.stringify(data[k])); } catch (e) {} }
}

// App language is French (Sandrine's choice); the splash greeting stays in English. English stays available in Settings.
if (store.get("langV", 0) < 3) { store.set("lang", "fr"); store.set("langV", 3); }
let lang = store.get("lang", "fr");
let T = I18N[lang];
const defaultProfile = { age: 55, dose: "20 mg", nexiumTime: "07:30", notes: "" };
const profile = () => Object.assign({}, defaultProfile, store.get("profile", {}));
const getKey = () => store.get("key", "");
let current = null; // { key, res, meta }
let reqId = 0;

/* ---------- i18n ---------- */
function applyI18n() {
  T = I18N[lang];
  document.documentElement.lang = lang;
  document.querySelectorAll("[data-i18n]").forEach(el => { const v = T[el.dataset.i18n]; if (typeof v === "string") el.textContent = v; });
  document.querySelectorAll("[data-i18n-ph]").forEach(el => el.placeholder = T[el.dataset.i18nPh]);
  renderHome();
  if (typeof renderWelcome === "function" && $("#wSteps")) renderWelcome();
  if (current) renderResult(current.res, current.meta);
}

/* ---------- navigation ---------- */
document.querySelectorAll(".tab").forEach(b => b.addEventListener("click", () => showView(b.dataset.v)));
function showView(v) {
  document.body.classList.toggle("onboarding", v === "welcome");
  document.querySelectorAll(".view").forEach(s => s.classList.toggle("active", s.id === "view-" + v));
  document.querySelectorAll(".tab").forEach(b => b.classList.toggle("on", b.dataset.v === v));
  if (v === "history") renderHistory();
  if (v === "diary") renderDiary();
  if (v === "settings") renderSettings();
  window.scrollTo(0, 0);
}

function toast(msg) {
  const t = $("#toast"); t.textContent = msg; t.hidden = false;
  clearTimeout(toast._t); toast._t = setTimeout(() => t.hidden = true, 2600);
}

/* ---------- greeting by time of day ---------- */
function greeting() {
  const h = new Date().getHours(), name = "Sandrine";
  if (lang === "fr") return (h >= 18 || h < 5 ? "Bonsoir " : "Bonjour ") + name;
  return (h >= 18 || h < 5 ? "Good evening, " : h < 12 ? "Good morning, " : "Good afternoon, ") + name;
}
function renderGreeting() {
  const g = greeting();
  document.querySelectorAll(".greet").forEach(el => el.textContent = g);
}
document.addEventListener("visibilitychange", () => { if (!document.hidden) renderGreeting(); });

/* ---------- home ---------- */
function renderHome() {
  renderGreeting();
  $("#chips").innerHTML = T.chips.map(c => {
    const f = searchFoods(c, lang)[0];
    return `<button class="chip" data-q="${esc(c)}">${f ? f.emoji : ""} ${esc(c)}</button>`;
  }).join("");
  const day = Math.floor(Date.now() / 864e5);
  $("#tip").innerHTML = `<span class="bulb">💡</span><span>${esc(T.tipsList[day % T.tipsList.length])}</span>`;
  $("#keyNudge").innerHTML = getKey() ? "" : `<div class="card nudge"><p>✨ ${esc(T.keyNudge)}</p><button class="btn" id="nudgeBtn">${esc(T.openSettings)}</button></div>`;
}
$("#chips").addEventListener("click", e => { const b = e.target.closest(".chip"); if (b) { $("#q").value = b.dataset.q; runSearch(b.dataset.q); } });
$("#keyNudge").addEventListener("click", e => { if (e.target.id === "nudgeBtn") showView("settings"); });

/* ---------- search ---------- */
const q = $("#q"), sug = $("#suggest");
q.addEventListener("input", () => {
  const v = q.value.trim();
  $("#qClear").hidden = !v;
  if (!v) { sug.hidden = true; return; }
  const m = searchFoods(v, lang).slice(0, 5);
  const dot = vd => `<span class="dot" style="background:var(--${vd === "good" ? "green" : vd === "limit" ? "orange" : "red"})"></span>`;
  let html = m.map(f => `<button data-id="${f.id}"><span class="em">${f.emoji}</span><span>${esc(displayName(f, lang))}</span>${dot(verdictFromTags(f.tags, f.v).verdict)}</button>`).join("");
  const cq = v.length >= 3 ? ciqualSearch(v, m.length ? 3 : 5) : [];
  html += cq.map(c => `<button data-cq="${c.row[0]}"><span class="em">🇫🇷</span><span>${esc(c.row[1])}<small class="src-tag">Ciqual</small></span>${dot(ciqualAssessment(c.row, lang).verdict)}</button>`).join("");
  if (getKey()) html += `<button data-ai="1"><span class="em">✨</span><span>${esc(T.askAI)} : « ${esc(v)} »</span></button>`;
  sug.innerHTML = html; sug.hidden = !html;
});
sug.addEventListener("click", e => {
  const b = e.target.closest("button"); if (!b) return;
  sug.hidden = true; q.blur();
  if (b.dataset.id) showFood(FOODS.find(f => f.id === b.dataset.id));
  else if (b.dataset.cq) showCiqual(ciqualByCode(b.dataset.cq));
  else aiText(q.value.trim());
});
q.addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); sug.hidden = true; q.blur(); runSearch(q.value.trim()); } });
$("#qClear").addEventListener("click", () => { q.value = ""; $("#qClear").hidden = true; sug.hidden = true; clearResult(); q.focus(); });
document.addEventListener("click", e => { if (!e.target.closest(".search-wrap")) sug.hidden = true; });

function runSearch(v) {
  if (!v) return;
  if (/^\d{8,14}$/.test(v)) return lookupBarcode(v);
  const m = searchFoods(v, lang);
  const exact = m[0] && (m[0].fr + "|" + m[0].en).split("|").some(n => normalize(n) === normalize(v));
  const prefix = m[0] && (m[0].fr + "|" + m[0].en).split("|").some(n => normalize(n).startsWith(normalize(v)));
  if (m[0] && (exact || prefix)) return showFood(m[0]);
  const cq = ciqualBest(v);
  if (cq) return showCiqual(cq, v);
  if (m[0] && !getKey()) return showFood(m[0]);
  if (getKey()) return aiText(v);
  showMessage(`<b>${esc(T.noMatch)}</b><br>${esc(T.noMatchKey)}`, true);
}

function clearResult() { current = null; $("#result").innerHTML = ""; $("#home").hidden = false; }
function showMessage(html, withSettings) {
  current = null; $("#home").hidden = false;
  $("#result").innerHTML = `<div class="notice">${html}${withSettings ? `<div style="margin-top:10px"><button class="btn" id="goSet">${esc(T.openSettings)}</button></div>` : ""}</div>`;
  const g = $("#goSet"); if (g) g.onclick = () => showView("settings");
}
function showLoading(text, meta) {
  $("#home").hidden = true;
  const img = meta?.img ? `<div class="res-img"><img src="${esc(meta.img)}" alt=""></div>` : "";
  $("#result").innerHTML = `<div class="card">${img ? `<div class="res-head">${img}<div class="loading"><span class="spinner"></span>${esc(text)}</div></div>` : `<div class="loading"><span class="spinner"></span>${esc(text)}</div>`}<div class="ai-live"></div></div>`;
}
/* Shows the AI answer while it is being written (verdict, levels, summary). */
function aiLive(el) {
  return p => {
    if (!el || !el.isConnected || !(p.verdict || p.summary)) return;
    const v = p.verdict, ico = { good: "✓", limit: "!", avoid: "✕" }[v];
    const lv = (lab, n) => n ? `<span>${esc(lab)} : <b>${esc(T.lvl[n - 1] || "")}</b></span>` : "";
    el.innerHTML = `${p.name ? `<div class="ai-live-name">${esc(p.name)}</div>` : ""}${v ? `<div class="verdict ${v}"><span class="v-ico">${ico}</span><div><div class="v-label">${esc(T[v])}</div>${p.summary ? `<div class="v-sum">${esc(p.summary)}</div>` : ""}</div></div>` : `<p class="v-sum">${esc(p.summary)}</p>`}<div class="ai-live-lv">${lv(T.refluxRisk, p.reflux_level)}${lv(T.bloatRisk, p.bloating_level)}</div>`;
  };
}

/* ---------- flows ---------- */
function showFood(f) {
  const name = displayName(f, lang);
  q.value = name; $("#qClear").hidden = false;
  const row = ciqualForFood(f);
  const res = foodWithCiqual(f, row, lang);
  const meta = { key: "food:" + f.id, emoji: f.emoji, ciqual: row ? ciqualFacts(row) : null };
  renderResult(res, meta);
  saveHistory(meta, res);
  if (getKey() && navigator.onLine) refineWithAI(meta, res, `Food, drink or dish: ${name} (${lang === "fr" ? f.en.split("|")[0] : f.fr.split("|")[0]}).${meta.ciqual ? "\n" + ciqualPrompt(meta.ciqual) : ""}`);
}
/* Food found in the French Ciqual table (ANSES) */
function showCiqual(row, typed) {
  if (!row) return;
  q.value = row[1]; $("#qClear").hidden = false;
  const res = ciqualAssessment(row, lang);
  const meta = { key: "cq:" + row[0], emoji: "🇫🇷", ciqual: ciqualFacts(row) };
  renderResult(res, meta);
  saveHistory(meta, res);
  if (getKey() && navigator.onLine) refineWithAI(meta, res, `Food, drink or dish: ${typed && normalize(typed) !== normalize(row[1]) ? typed + " (matched in the French table as: " + row[1] + ")" : row[1]}.\n${ciqualPrompt(meta.ciqual)}`);
}

async function aiText(text) {
  if (!text) return;
  if (!navigator.onLine) return showMessage(esc(T.offline));
  const meta = { key: "text:" + normalize(text), emoji: "🍽️" };
  const id = ++reqId;
  showLoading(T.aiLoading);
  try {
    const res = await geminiAssess({ key: getKey(), profile: profile(), lang, text: `Food, drink or dish: ${text}`, onPartial: aiLive($("#result .ai-live")) });
    if (id !== reqId) return;
    if (res.recognised === false) return showMessage(esc(T.notFood));
    renderResult(res, meta); saveHistory(meta, res);
  } catch (e) {
    if (id !== reqId) return;
    showMessage(`${esc(T.aiFailed)}<br><small>${esc(e.message)}</small>`);
  }
}

async function refineWithAI(meta, localRes, prompt) {
  const id = ++reqId;
  const slot = document.createElement("div");
  slot.className = "group"; slot.innerHTML = `<div class="loading"><span class="spinner"></span>${esc(T.aiLoading)}</div><div class="ai-live"></div>`;
  $("#result .verdict")?.after(slot);
  try {
    const res = await geminiAssess({ key: getKey(), profile: profile(), lang, text: prompt, onPartial: aiLive(slot.querySelector(".ai-live")) });
    if (id !== reqId || current?.meta.key !== meta.key) return;
    if (res.recognised === false) { slot.remove(); return; }
    res.name = localRes.name;
    if (meta.product) res.product = meta.product;
    renderResult(res, meta); saveHistory(meta, res);
  } catch (e) {
    if (id !== reqId) return;
    slot.innerHTML = `<p class="muted" style="padding:12px 16px">${esc(T.aiFailed)} <small>(${esc(e.message)})</small></p>`;
  }
}

/* ---------- barcode ---------- */
let scanner = null;
$("#btnScan").addEventListener("click", openScanner);
$("#scanClose").addEventListener("click", closeScanner);
$("#manualGo").addEventListener("click", () => { const c = $("#manualCode").value.replace(/\D/g, ""); if (c.length >= 8) { closeScanner(); lookupBarcode(c); } });
async function openScanner() {
  $("#scanSheet").hidden = false; $("#scanHint").textContent = T.scanHint; $("#manualCode").value = "";
  if (!window.Html5Qrcode) { $("#scanHint").textContent = T.camDenied; return; }
  const formats = [Html5QrcodeSupportedFormats.EAN_13, Html5QrcodeSupportedFormats.EAN_8, Html5QrcodeSupportedFormats.UPC_A, Html5QrcodeSupportedFormats.UPC_E];
  scanner = new Html5Qrcode("reader", { formatsToSupport: formats, verbose: false, experimentalFeatures: { useBarCodeDetectorIfSupported: true } });
  let done = false;
  const onCode = code => {
    if (done) return; done = true;
    if (navigator.vibrate) navigator.vibrate(60);
    closeScanner(); lookupBarcode(code);
  };
  const cfg = { fps: 15, qrbox: (w, h) => ({ width: Math.round(Math.min(w * 0.9, 340)), height: Math.round(Math.min(h * 0.45, 170)) }), disableFlip: true };
  const attempts = [
    () => scanner.start({ facingMode: "environment" }, { ...cfg, videoConstraints: { facingMode: "environment", width: { ideal: 1920 }, height: { ideal: 1080 } } }, onCode, () => {}),
    () => scanner.start({ facingMode: "environment" }, cfg, onCode, () => {}),
    async () => { const cams = await Html5Qrcode.getCameras(); if (!cams.length) throw new Error("no camera"); const back = cams.find(c => /back|arri[eè]re|rear|environment/i.test(c.label)) || cams[cams.length - 1]; return scanner.start(back.id, cfg, onCode, () => {}); },
  ];
  let lastErr;
  for (const a of attempts) {
    try { await a(); $("#scanSheet").classList.add("live"); return; }
    catch (e) { lastErr = e; try { if (scanner.isScanning) await scanner.stop(); } catch (x) {} }
  }
  const msg = String(lastErr?.name || lastErr?.message || lastErr || "");
  $("#scanHint").textContent = T.camDenied + (msg ? " (" + msg.slice(0, 80) + ")" : "");
}
/* Fallback: decode a barcode from a still photo (works even if live camera is blocked) */
$("#scanPhotoBtn").addEventListener("click", () => { $("#scanPhotoInput").value = ""; $("#scanPhotoInput").click(); });
$("#scanPhotoInput").addEventListener("change", async e => {
  const file = e.target.files?.[0]; if (!file) return;
  await closeScanner();
  showLoading(T.lookup);
  let code = null;
  try {
    const fileScanner = new Html5Qrcode("readerFile", { formatsToSupport: [Html5QrcodeSupportedFormats.EAN_13, Html5QrcodeSupportedFormats.EAN_8, Html5QrcodeSupportedFormats.UPC_A, Html5QrcodeSupportedFormats.UPC_E], verbose: false });
    code = await fileScanner.scanFile(file, false);
    try { fileScanner.clear(); } catch (x) {}
  } catch (err) { code = null; }
  if (code && /^\d{8,14}$/.test(code)) return lookupBarcode(code);
  if (getKey()) { toast(T.noCodeInPhoto); return analysePhoto(file); }
  showMessage(esc(T.noCodeNoKey));
});

async function closeScanner() {
  $("#scanSheet").hidden = true; $("#scanSheet").classList.remove("live");
  if (scanner) { try { if (scanner.isScanning) await scanner.stop(); scanner.clear(); } catch (e) {} scanner = null; }
}

async function lookupBarcode(code) {
  if (!navigator.onLine) return showMessage(esc(T.offline));
  const id = ++reqId;
  showLoading(T.lookup);
  try {
    const fields = "nutriscore_grade,product_name,product_name_fr,product_name_en,generic_name,brands,ingredients_text,ingredients_text_fr,ingredients_text_en,nutriments,nova_group,categories,categories_tags,image_front_small_url,quantity";
    let j = null, lastErr = null;
    for (const host of ["https://fr.openfoodfacts.org", "https://world.openfoodfacts.org", "https://world.openfoodfacts.net"]) {
      try {
        const r = await fetch(`${host}/api/v2/product/${encodeURIComponent(code)}.json?fields=${fields}`);
        if (!r.ok && r.status !== 404) throw new Error("HTTP " + r.status);
        j = await r.json(); if (j && j.product) break;
      } catch (err) { lastErr = err; }
    }
    if (!j) throw lastErr || new Error("Open Food Facts");
    if (id !== reqId) return;
    if (!j.product || j.status === 0) return showMessage(esc(T.notFound) + ` <small>(${esc(code)})</small>`);
    const p = j.product;
    const pname = (lang === "fr" ? p.product_name_fr : p.product_name_en) || p.product_name || p.generic_name || code;
    p.product_name = [pname, p.brands?.split(",")[0]].filter(Boolean).join(" · ");
    const res = analyseProduct(p, lang);
    const ings = (lang === "fr" ? p.ingredients_text_fr : p.ingredients_text_en) || p.ingredients_text || "";
    const n = p.nutriments || {};
    const product = { code, ings, fat: n.fat_100g, sugars: n.sugars_100g, salt: n.salt_100g };
    const meta = { key: "bc:" + code, emoji: "🛒", img: p.image_front_small_url || "", product };
    res.product = product;
    renderResult(res, meta); saveHistory(meta, res);
    if (getKey()) refineWithAI(meta, res, `Packaged product (barcode ${code}): ${p.product_name}${p.quantity ? " (" + p.quantity + ")" : ""}.
Categories: ${p.categories || "?"}.
Ingredients: ${ings || "not listed"}.
Per 100 g: fat ${n.fat_100g ?? "?"} g (saturated ${n["saturated-fat_100g"] ?? "?"} g), sugars ${n.sugars_100g ?? "?"} g, fibre ${n.fiber_100g ?? "?"} g, salt ${n.salt_100g ?? "?"} g. NOVA group ${p.nova_group ?? "?"}.`);
  } catch (e) {
    if (id !== reqId) return;
    showMessage(esc(navigator.onLine ? T.offUnreachable : T.offline) + ` <small>(${esc(e.message)})</small>`);
  }
}

/* ---------- photo ---------- */
$("#btnPhoto").addEventListener("click", () => {
  if (!getKey()) return showMessage(esc(T.photoNeedsKey), true);
  $("#photoInput").value = ""; $("#photoInput").click();
});
$("#photoInput").addEventListener("change", e => { const file = e.target.files?.[0]; if (file) analysePhoto(file); });
async function analysePhoto(file) {
  if (!navigator.onLine) return showMessage(esc(T.offline));
  const id = ++reqId;
  try {
    const { b64, thumb } = await shrinkImage(file);
    const meta = { key: "photo:" + Date.now(), emoji: "📷", img: thumb };
    showLoading(T.analysing, meta);
    const res = await geminiAssess({ key: getKey(), profile: profile(), lang, text: "Identify the food(s) and drink(s) in this photo (read any visible label or brand) and assess them for this person.", imageB64: b64, mime: "image/jpeg", onPartial: aiLive($("#result .ai-live")) });
    if (id !== reqId) return;
    if (res.recognised === false) return showMessage(esc(T.notFood));
    renderResult(res, meta); saveHistory(meta, res);
  } catch (err) {
    if (id !== reqId) return;
    showMessage(`${esc(T.aiFailed)}<br><small>${esc(err.message)}</small>`);
  }
}
function shrinkImage(file) {
  return new Promise((resolve, reject) => {
    const img = new Image(); const url = URL.createObjectURL(file);
    img.onload = () => {
      const draw = max => { const s = Math.min(1, max / Math.max(img.width, img.height)); const c = document.createElement("canvas"); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s); c.getContext("2d").drawImage(img, 0, 0, c.width, c.height); return c; };
      const big = draw(1024).toDataURL("image/jpeg", 0.82);
      const thumb = draw(160).toDataURL("image/jpeg", 0.7);
      URL.revokeObjectURL(url);
      resolve({ b64: big.split(",")[1], thumb });
    };
    img.onerror = () => reject(new Error("image"));
    img.src = url;
  });
}

/* ---------- result rendering ---------- */
function list(items) { return `<ul>${items.map(i => `<li>${esc(i)}</li>`).join("")}</ul>`; }
function group(title, icon, body, cls = "") { return body ? `<div class="group ${cls}"><h3>${icon} ${esc(title)}</h3>${body}</div>` : ""; }
/* 5 levels: 1 very low … 5 very high */
function meterHTML(label, lvl) {
  lvl = Math.max(1, Math.min(5, lvl | 0));
  return `<div class="meter"><div class="m-l">${esc(label)}</div><div class="m-v">${esc(T.lvl[lvl - 1])}</div><div class="bars five l${lvl}" role="img" aria-label="${esc(T.lvl[lvl - 1])} (${lvl}/5)"><i></i><i></i><i></i><i></i><i></i></div></div>`;
}
function ciqualHTML(c) {
  if (!c) return "";
  const cell = (v, label) => `<div><b>${v == null ? "–" : String(Math.round(v * 10) / 10).replace(".", lang === "fr" ? "," : ".")}</b>${esc(label)}</div>`;
  const L = T.cq;
  return group(L.title, "🇫🇷", `<p class="muted" style="padding-bottom:4px">${esc(c.name)}</p><div class="nutri six">${cell(c.fat, L.fat)}${cell(c.acid, L.acid)}${cell(c.fib, L.fib)}${cell(c.lac, L.lac)}${cell(c.fru != null && c.glu != null ? Math.max(0, c.fru - c.glu) : null, L.fru)}${cell(c.pol, L.pol)}</div><p class="muted" style="padding-top:0">${esc(L.per)}</p>`);
}

function renderResult(res, meta) {
  current = { res, meta };
  $("#home").hidden = true;
  const v = ["good", "limit", "avoid"].includes(res.verdict) ? res.verdict : "limit";
  const vIco = { good: "✓", limit: "!", avoid: "✕" }[v];
  const fav = store.get("fav", []).includes(meta.key);
  const reacted = store.get("react", []).filter(r => r.key === meta.key).pop();
  const p = res.product || meta.product;
  const productHTML = p ? group(T.ingredients, "🧾", `${p.ings ? `<p class="ings">${esc(p.ings)}</p>` : ""}<div class="nutri"><div><b>${p.fat ?? "–"}</b>${esc(T.fat)} g</div><div><b>${p.sugars ?? "–"}</b>${esc(T.sugars)} g</div><div><b>${p.salt ?? "–"}</b>${esc(T.salt)} g</div></div><p class="muted" style="padding-top:0">${esc(T.nutrition)} · ${esc(T.barcode)} ${esc(p.code)}</p>`) : "";
  const srcs = (res.sources || []).map(id => SOURCES[id]).filter(Boolean);
  $("#result").innerHTML = `
    <div class="card">
      <div class="res-head">
        <div class="res-img">${meta.img ? `<img src="${esc(meta.img)}" alt="">` : esc(meta.emoji || "🍽️")}</div>
        <div>
          <h2 class="res-title">${esc(res.name)}</h2>
          <div class="res-meta">${res.origin === "ai" ? `<span class="badge ai">✨ ${esc(T.aiBadge)}</span>` : `<span class="badge">📚 ${esc(T.localBadge)}</span>`}${meta.ciqual ? `<span class="badge fr">🇫🇷 Ciqual</span>` : ""}${meta.product ? `<span class="badge fr">🇫🇷 Open Food Facts</span>` : ""}</div>
        </div>
      </div>
      <div class="verdict ${v}"><span class="v-ico">${vIco}</span><div><div class="v-label">${esc(T[v])}</div><div class="v-sum">${esc(res.summary)}</div></div></div>
      <div class="meters">${meterHTML(T.refluxRisk, level5(res, "reflux_level"))}${meterHTML(T.bloatRisk, level5(res, "bloating_level"))}</div>
    </div>
    ${res.identified?.length ? group(T.identified, "📷", list(res.identified)) : ""}
    ${res.components?.length ? group(T.composition, "🥘", `<div class="comp">${res.components.map(c => `<div class="comp-row"><span class="cdot ${["good","limit","avoid"].includes(c.verdict) ? c.verdict : "limit"}"></span><span><b>${esc(c.item)}</b>${c.note ? ` <small>${esc(c.note)}</small>` : ""}</span></div>`).join("")}</div>${res.cooking_method ? `<p class="muted" style="padding-top:4px">🍳 ${esc(res.cooking_method)}</p>` : ""}`) : ""}
    ${res.make_it_safer?.length ? group(T.safer, "✅", list(res.make_it_safer)) : ""}
    ${group(T.freq, "🗓️", `<p>${esc(res.frequency)}</p>`)}
    ${res.reflux_reasons?.length ? group(T.whyReflux, "🔥", list(res.reflux_reasons)) : ""}
    ${res.bloating_reasons?.length ? group(T.whyBloat, "🎈", list(res.bloating_reasons)) : ""}
    ${res.benefits?.length ? group(T.benefits, "🌿", list(res.benefits)) : ""}
    ${res.combine_avoid?.length ? group(T.combos, "🚫", list(res.combine_avoid)) : ""}
    ${res.alternatives?.length ? group(T.alts, "🔄", list(res.alternatives)) : ""}
    ${res.nexium_note ? group(T.nexium, "💊", `<p>${esc(res.nexium_note)}</p>`, "nex") : ""}
    ${res.tips?.length ? group(T.tips, "💡", list(res.tips)) : ""}
    ${productHTML}
    ${ciqualHTML(meta.ciqual)}
    <div class="group"><h3>🙂 ${esc(T.howFelt)}</h3><div class="felt">${T.felt.map((f, i) => `<button data-l="${i}" class="${reacted && reacted.level === i ? "on" : ""}"><span>${["😊", "😐", "😣"][i]}</span>${esc(f)}</button>`).join("")}</div></div>
    ${srcs.length ? group(T.sources, "📖", `<div class="src">${srcs.map(s => `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.title)} ↗</a>`).join("")}</div>`) : ""}
    <div class="res-tools"><button class="btn gray full" id="favBtn">${fav ? "★ " + esc(T.unfav) : "☆ " + esc(T.fav)}</button><button class="btn gray" id="closeRes">${esc(T.close)}</button></div>
    <p class="disclaimer">${esc(DISCLAIMER[lang])}</p>`;
  $("#favBtn").onclick = () => toggleFav(meta.key);
  $("#closeRes").onclick = () => { q.value = ""; $("#qClear").hidden = true; clearResult(); window.scrollTo(0, 0); };
  $("#result .felt").onclick = e => { const b = e.target.closest("button"); if (b) addReaction(meta, res, +b.dataset.l); };
  window.scrollTo({ top: 0 });
}

/* ---------- history, favourites, reactions ---------- */
function saveHistory(meta, res) {
  let h = store.get("hist", []).filter(x => x.key !== meta.key);
  h.unshift({ key: meta.key, ts: Date.now(), name: res.name, emoji: meta.emoji, img: meta.img && meta.img.length < 20000 ? meta.img : "", verdict: res.verdict, res, meta: { ...meta, img: undefined } });
  store.set("hist", h.slice(0, 80));
}
function toggleFav(key) {
  let f = store.get("fav", []);
  f = f.includes(key) ? f.filter(k => k !== key) : [key, ...f];
  store.set("fav", f);
  if (current) renderResult(current.res, current.meta);
}
function addReaction(meta, res, level) {
  const r = store.get("react", []);
  r.push({ key: meta.key, name: res.name, emoji: meta.emoji, verdict: res.verdict, level, ts: Date.now() });
  store.set("react", r.slice(-500));
  toast(T.saved + " " + ["😊", "😐", "😣"][level]);
  if (current) renderResult(current.res, current.meta);
}
function fmtDate(ts) {
  const d = new Date(ts), now = new Date();
  if (d.toDateString() === now.toDateString()) return T.today + " " + d.toLocaleTimeString(lang, { hour: "2-digit", minute: "2-digit" });
  return d.toLocaleDateString(lang, { day: "numeric", month: "short" });
}
let histFilter = "all";
$("#histSeg").addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; histFilter = b.dataset.f; document.querySelectorAll("#histSeg button").forEach(x => x.classList.toggle("on", x === b)); renderHistory(); });
function renderHistory() {
  const favs = store.get("fav", []);
  let h = store.get("hist", []);
  if (histFilter === "fav") h = h.filter(x => favs.includes(x.key));
  if (!h.length) { $("#histList").innerHTML = `<div class="empty"><span class="big">${histFilter === "fav" ? "⭐" : "🕘"}</span>${esc(histFilter === "fav" ? T.favEmpty : T.histEmpty)}</div>`; return; }
  $("#histList").innerHTML = `<div class="list">${h.map((x, i) => `<button class="row" data-i="${i}"><span class="em">${x.img ? `<img src="${esc(x.img)}" style="width:32px;height:32px;border-radius:7px;object-fit:cover">` : esc(x.emoji)}</span><span class="t">${esc(x.name)}${favs.includes(x.key) ? " ★" : ""}<small>${esc(fmtDate(x.ts))}</small></span><span class="pill ${esc(x.verdict)}">${esc(T[x.verdict] || "")}</span></button>`).join("")}</div>`;
  $("#histList").onclick = e => {
    const b = e.target.closest(".row"); if (!b) return;
    const x = h[+b.dataset.i];
    showView("check");
    renderResult(x.res, { ...x.meta, img: x.img });
  };
}
let diaryLevel = null, diarySym = new Set();
function renderDiary() {
  const r = store.get("react", []);
  const hist = store.get("hist", []);
  const names = [...new Set(hist.map(h => h.name))].slice(0, 30);
  const form = `<div class="list-h">${esc(T.addReaction)}</div>
    <div class="list"><div class="group" style="margin:0">
      <div class="field block"><label for="dFood">${esc(T.whatAte)}</label>
        <input id="dFood" list="dFoodList" autocomplete="off" placeholder="${esc(T.whatAtePh)}">
        <datalist id="dFoodList">${names.map(n => `<option value="${esc(n)}">`).join("")}</datalist></div>
      <h3 style="padding-top:6px">${esc(T.howFelt)}</h3>
      <div class="felt" id="dFelt">${T.felt.map((f, i) => `<button data-l="${i}" class="${diaryLevel === i ? "on" : ""}"><span>${["😊", "😐", "😣"][i]}</span>${esc(f)}</button>`).join("")}</div>
      <h3 style="padding-top:0">${esc(T.symptoms)}</h3>
      <div class="chips" id="dSym" style="padding:4px 16px 12px">${T.symList.map((x, i) => `<button class="chip ${diarySym.has(i) ? "on" : ""}" data-i="${i}">${esc(x)}</button>`).join("")}</div>
      <div style="padding:0 16px 16px"><button class="btn full" id="dSave">${esc(T.saveReaction)}</button></div>
    </div></div>`;
  let body = "";
  if (!r.length) body = `<div class="empty" style="padding-top:20px"><span class="big">📒</span>${esc(T.diaryEmpty)}</div>`;
  else {
    const by = {};
    for (const x of r) { const o = by[x.key] ||= { name: x.name, emoji: x.emoji, n: 0, sum: 0, last: 0 }; o.n++; o.sum += x.level; o.last = Math.max(o.last, x.ts); }
    const all = Object.values(by).map(o => ({ ...o, avg: o.sum / o.n }));
    const trig = all.filter(o => o.avg >= 1).sort((a, b) => b.avg - a.avg || b.n - a.n);
    const safe = all.filter(o => o.avg < 1).sort((a, b) => a.avg - b.avg || b.n - a.n);
    const row = o => `<div class="row"><span class="em">${esc(o.emoji || "🍽️")}</span><span class="t">${esc(o.name)}<small>${o.n} ${esc(T.reactions)} · ${esc(T.lastSeen)} ${esc(fmtDate(o.last))}</small></span><span>${o.avg >= 1.5 ? "😣" : o.avg >= 0.75 ? "😐" : "😊"}</span></div>`;
    const recent = r.map((x, i) => ({ ...x, i })).reverse().slice(0, 30);
    body = (trig.length ? `<div class="list-h">${esc(T.myTriggers)}</div><div class="list">${trig.map(row).join("")}</div>` : "") +
      (safe.length ? `<div class="list-h">${esc(T.mySafe)}</div><div class="list">${safe.map(row).join("")}</div>` : "") +
      `<div class="list-h">${esc(T.journal)}</div><div class="list" id="dLog">${recent.map(x => `<div class="row"><span class="em">${["😊", "😐", "😣"][x.level]}</span><span class="t">${esc(x.name)}<small>${esc(fmtDate(x.ts))}${x.sym?.length ? " · " + esc(x.sym.map(i => T.symList[i]).join(", ")) : ""}</small></span><button class="link" data-del="${x.i}" aria-label="${esc(T.del)}">✕</button></div>`).join("")}</div>`;
  }
  $("#diary").innerHTML = form + body;
  $("#dFelt").onclick = e => { const b = e.target.closest("button"); if (!b) return; diaryLevel = +b.dataset.l; document.querySelectorAll("#dFelt button").forEach(x => x.classList.toggle("on", x === b)); };
  $("#dSym").onclick = e => { const b = e.target.closest("button"); if (!b) return; const i = +b.dataset.i; diarySym.has(i) ? diarySym.delete(i) : diarySym.add(i); b.classList.toggle("on"); };
  $("#dSave").onclick = () => {
    const name = $("#dFood").value.trim();
    if (!name) { toast(T.needFood); $("#dFood").focus(); return; }
    if (diaryLevel === null) { toast(T.needFelt); return; }
    const h = hist.find(x => normalize(x.name) === normalize(name));
    const f = !h && searchFoods(name, lang)[0];
    const key = h ? h.key : (f && normalize(displayName(f, lang)) === normalize(name) ? "food:" + f.id : "text:" + normalize(name));
    const list = store.get("react", []);
    list.push({ key, name: h ? h.name : name.charAt(0).toUpperCase() + name.slice(1), emoji: h ? h.emoji : (f ? f.emoji : "🍽️"), level: diaryLevel, sym: [...diarySym], ts: Date.now() });
    store.set("react", list.slice(-500));
    diaryLevel = null; diarySym = new Set();
    toast(T.saved); renderDiary();
  };
  const log = $("#dLog"); if (log) log.onclick = e => { const b = e.target.closest("[data-del]"); if (!b) return; const list = store.get("react", []); list.splice(+b.dataset.del, 1); store.set("react", list); renderDiary(); };
}

/* ---------- settings ---------- */
function renderSettings() {
  const pr = profile(), key = getKey();
  $("#settings").innerHTML = `
    <div class="list-h">${esc(T.lang)}</div>
    <div class="list"><div style="padding:8px 12px"><div class="segmented" id="langSeg" style="margin:0"><button data-l="fr" class="${lang === "fr" ? "on" : ""}">Français</button><button data-l="en" class="${lang === "en" ? "on" : ""}">English</button></div></div></div>

    <div class="list-h">${esc(T.aiSection)}</div>
    <div class="list">
      <div class="field block"><label for="key">${esc(T.keyLabel)} ${key ? "✅" : ""}</label><input id="key" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="${esc(T.keyPh)}" value="${esc(key)}"></div>
      <div class="field block"><button class="btn full" id="keySave">${esc(T.keySave)}</button><p class="muted" id="keyStatus" style="margin:0"></p></div>
    </div>
    <p class="list-f">${esc(T.keyPrivacy)}</p>
    <div class="list"><div class="group" style="margin:0"><h3>🔑 ${esc(T.keyHelpTitle)}</h3><ol class="steps">${T.keyHelp.map((s, i) => `<li>${i === 0 ? `<a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">${esc(s)}</a>` : esc(s)}</li>`).join("")}</ol></div></div>

    <div class="list-h">${esc(T.profile)}</div>
    <div class="list">
      <div class="field"><label for="age">${esc(T.age)}</label><input id="age" type="number" inputmode="numeric" value="${esc(pr.age)}"></div>
      <div class="field"><label for="dose">${esc(T.dose)}</label><select id="dose">${["20 mg", "40 mg", "20 mg ×2", "40 mg ×2"].map(d => `<option ${d === pr.dose ? "selected" : ""}>${d}</option>`).join("")}</select></div>
      <div class="field"><label for="ntime">${esc(T.nexiumTime)}</label><input id="ntime" type="time" value="${esc(pr.nexiumTime)}"></div>
      <div class="field block"><label for="notes">${esc(T.notes)}</label><textarea id="notes" rows="3">${esc(pr.notes)}</textarea></div>
    </div>

    <div class="list-h">${esc(T.data)}</div>
    <div class="list"><button class="row" id="clearHist" style="color:var(--red)">${esc(T.clearHist)}</button></div>

    <div class="list-h">${esc(T.about)}</div>
    <div class="list"><div class="group" style="margin:0"><p style="padding-top:14px">${esc(T.aboutText)}</p><p class="muted">${esc(T.disclaimer)}</p><div class="src">${Object.values(SOURCES).map(s => `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.title)} ↗</a>`).join("")}</div></div></div>
    <p class="muted center">Food Check · v1.0</p>`;
  $("#langSeg").onclick = e => { const b = e.target.closest("button"); if (!b) return; lang = b.dataset.l; store.set("lang", lang); applyI18n(); renderSettings(); };
  const saveProfile = () => store.set("profile", { age: +$("#age").value || 55, dose: $("#dose").value, nexiumTime: $("#ntime").value, notes: $("#notes").value.trim() });
  ["age", "dose", "ntime", "notes"].forEach(id => $("#" + id).addEventListener("change", saveProfile));
  $("#keySave").onclick = async () => {
    const k = $("#key").value.trim(); const st = $("#keyStatus");
    if (!k) { store.set("key", ""); st.textContent = T.keyRemoved; renderHome(); return; }
    $("#keySave").disabled = true; st.innerHTML = `<span class="spinner" style="display:inline-block;vertical-align:middle"></span>`;
    try { const m = await testKey(k); store.set("key", k); st.textContent = "✅ " + T.keyOk + m; renderHome(); }
    catch (e) { st.textContent = "❌ " + T.keyBad + e.message; }
    $("#keySave").disabled = false;
  };
  $("#clearHist").onclick = () => { store.set("hist", []); store.set("react", []); store.set("fav", []); toast(T.cleared); };
}

/* ---------- first launch: API key ---------- */
function renderWelcome() {
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent), standalone = navigator.standalone === true || matchMedia("(display-mode: standalone)").matches;
  $("#wInstall").hidden = !(ios && !standalone);
  $("#wSteps").innerHTML = T.keyHelp.map((s, i) => `<li>${i === 0 ? `<a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">${esc(s)}</a>` : esc(s)}</li>`).join("");
}
$("#wGo").addEventListener("click", async () => {
  const k = $("#wKey").value.trim(), st = $("#wStatus");
  if (!k) { st.textContent = T.wNeedKey; return; }
  $("#wGo").disabled = true; st.innerHTML = `<span class="spinner" style="display:inline-block;vertical-align:middle"></span>`;
  try { const m = await testKey(k); store.set("key", k); store.set("onboarded", true); st.textContent = "✅ " + T.keyOk + m; renderHome(); setTimeout(() => showView("check"), 700); }
  catch (e) { st.textContent = "❌ " + T.keyBad + e.message; }
  $("#wGo").disabled = false;
});
$("#wSkip").addEventListener("click", () => { store.set("onboarded", true); renderHome(); showView("check"); });

/* ---------- boot ---------- */
(async () => {
  const t0 = Date.now();
  $("#splashText").textContent = (store.get("visited", false) || getKey()) ? T.splashBack : T.splashNew;
  await Promise.race([durableRestore(), new Promise(r => setTimeout(r, 1500))]);
  if (store.get("langV", 0) < 3) { store.set("lang", "fr"); store.set("langV", 3); }
  lang = store.get("lang", "fr"); T = I18N[lang];
  const back = store.get("visited", false) || !!getKey() || store.get("onboarded", false);
  $("#splashText").textContent = back ? T.splashBack : T.splashNew;
  applyI18n();
  renderWelcome();
  // key screen only once: never again after a key was saved or "later" was chosen
  showView(!getKey() && !store.get("onboarded", false) ? "welcome" : "check");
  store.set("visited", true);
  await new Promise(r => setTimeout(r, Math.max(0, 2600 - (Date.now() - t0))));
  $("#splash").classList.add("out");
  setTimeout(() => $("#splash").remove(), 800);
  if (getKey()) durableSave();
  showNews();
  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) {}
})();
/* One-time message (always in French, Sandrine's language) after an update */
const NEWS_ID = 1;
function showNews() {
  if (store.get("news", 0) >= NEWS_ID) return;
  if (document.body.classList.contains("onboarding")) return; // shown at the next launch instead
  store.set("news", NEWS_ID);
  const el = document.createElement("div");
  el.className = "sheet-backdrop news"; el.setAttribute("role", "dialog");
  el.innerHTML = `<div class="sheet news-card"><div class="news-flag">🇫🇷</div><h2>Nouveau : des sources de données françaises</h2>
    <p>De nouvelles sources françaises ont été ajoutées pour des analyses plus précises :</p>
    <ul><li><b>Table Ciqual de l'ANSES</b> : la composition de plus de 3 000 aliments consommés en France (graisses, acidité, lactose, fructose, polyols…).</li>
    <li><b>Open Food Facts France</b> en priorité pour les produits scannés.</li>
    <li><b>Recommandations des gastro-entérologues français</b> (SNFGE / FMC-HGE, VIDAL).</li></ul>
    <p>Les jauges <b>Reflux</b> et <b>Ballonnements</b> ont maintenant <b>5 niveaux</b>, de « Très faible » à « Très élevé ».</p>
    <button class="btn full" id="newsOk">Super, merci !</button></div>`;
  document.body.appendChild(el);
  el.querySelector("#newsOk").onclick = () => el.remove();
}

/* Updates arrive on a normal tap on the icon: files are fetched network-first by the service worker,
   and if the app was only resumed from the background, a newer published version triggers a reload. */
const APP_VERSION = "15";
document.addEventListener("visibilitychange", async () => {
  if (document.hidden || !navigator.onLine || location.protocol !== "https:") return;
  try {
    const r = await fetch("version.json?t=" + Date.now(), { cache: "no-store" });
    const j = await r.json();
    if (j.v && j.v !== APP_VERSION && !current && !q.value && $("#scanSheet").hidden) location.reload();
  } catch (e) {}
});
if ("serviceWorker" in navigator && location.protocol === "https:") {
  try { navigator.serviceWorker.register("sw.js").catch(() => {}); } catch (e) {}
}
}
