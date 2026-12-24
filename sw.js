// Offline-Speicher für die App-Hülle. Daten kommen immer frisch aus der Cloud.
const CACHE = "knie-reha-v5";
const SHELL = ["./", "index.html", "styles.css", "chat.css", "chatcore.js", "scan.js", "chat.js", "app.js", "content.js", "config.js", "manifest.webmanifest",
  "wordmark-white.png", "logo-white.png", "favicon.png", "icon-192.png",
  "fonts/barlow-condensed-latin-700-normal.woff2", "fonts/barlow-condensed-latin-800-normal.woff2", "fonts/barlow-latin-400-normal.woff2"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return;
  // Netz zuerst, damit Updates sofort ankommen; offline aus dem Speicher
  e.respondWith(
    fetch(e.request).then(r => {
      const copy = r.clone();
      caches.open(CACHE).then(c => c.put(e.request, copy));
      return r;
    }).catch(() => caches.match(e.request).then(r => r || caches.match("index.html")))
  );
});
