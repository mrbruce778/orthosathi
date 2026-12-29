const nameCache = "orthosathi-shell-1";
self.addEventListener("install", (e) =>
  e.waitUntil(
    caches
      .open(nameCache)
      .then((c) =>
        c.addAll(["/", "/icon.svg", "/avatar.svg", "/river.svg", "/sathi.svg"]),
      )
      .then(() => self.skipWaiting()),
  ),
);
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
self.addEventListener("message", (e) => {
  if (e.data === "cache")
    e.waitUntil(
      caches.open(nameCache).then(async (c) => {
        for (const p of e.ports) p.close();
        const response = await c.match("/");
        const html = await response.text();
        await Promise.allSettled(
          [...html.matchAll(/(?:src|href)="(\/_next\/static\/[^"]+)"/g)].map(
            (m) => c.add(m[1]),
          ),
        );
      }),
    );
});
self.addEventListener("fetch", (event) => {
  const req = event.request,
    u = new URL(req.url);
  if (
    u.origin !== self.location.origin ||
    req.method !== "GET" ||
    (!u.pathname.startsWith("/_next/static/") &&
      u.pathname !== "/" &&
      !/\.(svg|woff2)$/.test(u.pathname)) ||
    u.search
  )
    return;
  event.respondWith(
    fetch(req)
      .then(async (r) => {
        if (r.ok && (u.pathname !== "/" || req.mode === "navigate"))
          await (await caches.open(nameCache)).put(req, r.clone());
        return r;
      })
      .catch(() => caches.match(req)),
  );
});
