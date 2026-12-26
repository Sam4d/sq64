self.addEventListener("install", (event) =>
  event.waitUntil(
    (async () => {
      const cache = await caches.open(version);
      // Limit concurrent transfers on phones. Never replace the working offline copy on failure.
      for (let i = 0; i < paths.length; i += 6)
        await cache.addAll(
          paths
            .slice(i, i + 6)
            .map((url) => new Request(url, { cache: "reload" })),
        );
    })(),
  ),
);
self.addEventListener("activate", (event) =>
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys())
        if (key.startsWith("sq64-") && key !== version)
          await caches.delete(key);
      await self.clients.claim();
    })(),
  ),
);
self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  if (
    event.request.method !== "GET" ||
    url.origin !== location.origin ||
    url.pathname.startsWith("/api/")
  )
    return;
  const path = url.pathname === "/" ? "/index.html" : url.pathname;
  if (!paths.includes(path)) return;
  event.respondWith(
    caches
      .open(version)
      .then(async (cache) => (await cache.match(path)) || fetch(event.request)),
  );
});
