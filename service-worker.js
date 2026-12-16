const CACHE = "awna-public-v1";
const FILES = ["./index.html", "./manifest.json", "./icon-192.png", "./icon-512.png"];
self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)));
  self.skipWaiting();
});
self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys().then(keys => Promise.all(
      keys.filter(key => key === "isharah-v6").map(key => caches.delete(key))
    )).then(() => self.clients.claim())
  );
});
const publicFiles = new Set(FILES.map(file => new URL(file, self.registration.scope).href));
self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET" || !publicFiles.has(request.url) ||
      request.headers.has("authorization") || request.cache === "no-store") return;
  event.respondWith(fetch(request).catch(async () => {
    const cache = await caches.open(CACHE);
    return (await cache.match(request)) || Response.error();
  }));
});
