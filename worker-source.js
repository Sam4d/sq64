const core = paths.filter((p) =>
  /^\/(index.html|app.webmanifest|mark.svg|icon-192.png|saher-anime.webp|sounds\/|icy_sea\/|grades\/|flat\/|assets\/(index-|client-|archivo-latin-wght|courier-prime-latin-|ibm-plex-serif-latin-))/.test(
    p,
  ),
);
async function store(list) {
  const cache = await caches.open(version);
  for (let i = 0; i < list.length; i += 4)
    await Promise.all(
      list.slice(i, i + 4).map(async (path) => {
        if (!(await cache.match(path)))
          await cache.add(new Request(path, { cache: "reload" }));
      }),
    );
}
self.addEventListener("install", (event) => event.waitUntil(store(core)));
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
self.addEventListener("message", (event) => {
  if (event.data === "offline")
    event.waitUntil(
      store(paths).then(
        () => event.ports[0].postMessage(true),
        () => event.ports[0].postMessage(false),
      ),
    );
});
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
    (async () => {
      const cache = await caches.open(version);
      if (event.request.mode === "navigate") {
        try {
          const live = await fetch(event.request);
          if (live.ok) return live;
        } catch {}
      }
      const cached = await cache.match(path);
      if (cached) return cached;
      const response = await fetch(event.request);
      if (response.status === 200)
        await cache.put(path, response.clone()).catch(() => {});
      return response;
    })(),
  );
});
