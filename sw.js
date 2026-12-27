/* Offline support. The newest files are always tried first; the saved copy is only for a bad connection. */
const CACHE = "gista-v5";
const FILES = ["index.html","beats.html","saved.html","account.html","contact.html","privacy.html","style.css","config.js","stories.js","app.js","account.js","icon-192.png","manifest.webmanifest"];
self.addEventListener("install", e => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: "reload" }))))); });
self.addEventListener("activate", e => e.waitUntil(clients.claim()));
self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return;
  const key = url.pathname.endsWith("/") ? "index.html" : url.origin + url.pathname;
  const fresh = fetch(e.request, { cache: "no-cache" }).then(async r => { if (r.ok) await (await caches.open(CACHE)).put(key, r.clone()); return r; });
  e.waitUntil(fresh.catch(() => {}));
  e.respondWith((async () => {
    const old = await caches.match(key, { ignoreSearch: true });
    if (!old) return fresh;
    const slow = new Promise(ok => setTimeout(() => ok(old), 5000));
    return Promise.race([fresh.then(r => r.ok ? r : old, () => old), slow]);
  })());
});
