const CACHE = "istrem-shell-v8";
const SHELL = ["/", "/manifest.webmanifest", "/istrem-app-icon.svg", "/bingeo-icon-192.png", "/bingeo-icon-512.png"];

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(SHELL);
    const page = await cache.match("/");
    const html = await page.text();
    const assets = [...new Set(html.match(/(?:src|href)=\"([^\"]+\.(?:js|css))\"/g)?.map((entry) => entry.match(/\"([^\"]+)\"/)[1]) || [])];
    await Promise.all(assets.map((url) => cache.add(url).catch(() => {})));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (event) => event.waitUntil((async () => {
  for (const name of await caches.keys()) if (name.startsWith("istrem-shell-") && name !== CACHE) await caches.delete(name);
  await self.clients.claim();
})()));

self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin || url.pathname.startsWith("/api/")) return;
  if (request.mode === "navigate") {
    event.respondWith(fetch(request).then((response) => {
      if (response.ok) {
        const copy = response.clone();
        event.waitUntil(caches.open(CACHE).then((cache) => cache.put("/", copy)).catch(() => {}));
      }
      return response;
    }).catch(async () => (await caches.match("/")) || Response.error()));
    return;
  }
  if (url.pathname.startsWith("/assets/") || SHELL.includes(url.pathname)) event.respondWith(fetch(request).then((response) => {
    if (response.ok) {
      const copy = response.clone();
      event.waitUntil(caches.open(CACHE).then((cache) => cache.put(request, copy)).catch(() => {}));
    } else if (response.status === 404) event.waitUntil(caches.delete(CACHE));
    return response;
  }).catch(async () => (await caches.match(request)) || Response.error()));
});
