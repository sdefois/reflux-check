/* App shell cache: the app opens instantly; lookups and AI still need wifi or cellular. */
const CACHE = "reflux-check-v15";
const SHELL = ["./", "index.html", "styles.css", "manifest.webmanifest", "knowledge.js", "ciqual-data.js", "french.js", "i18n.js", "ai.js", "app.js", "html5-qrcode.min.js", "icon-180.png", "icon-192.png", "icon-512.png", "favicon-32.png"];
self.addEventListener("install", e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE && k !== "reflux-check-settings").map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin) return;
  // network first so updates arrive, cache as fallback
  e.respondWith(fetch(e.request, { cache: "no-cache" }).then(r => { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); return r; }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
