/* This template is populated with the version and exact assets of the static export. */
const version = "__BUILD__";
const assets = ["__ASSETS__"];
const prefix = "pdf-studio-static-" + self.registration.scope + "-";
const name = prefix + version;
const paths = new Set(assets);
self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(name);
      try {
        for (let i = 0; i < assets.length; i += 24) {
          await cache.addAll(
            assets
              .slice(i, i + 24)
              .map((path) => new Request(path, { cache: "reload" })),
          );
        }
      } catch (error) {
        await caches.delete(name);
        throw error;
      }
    })(),
  );
});
self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys()) {
        if (key.startsWith(prefix) && key !== name) await caches.delete(key);
      }
      await self.clients.claim();
    })(),
  );
});
self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;
  let path;
  try {
    path = url.pathname
      .split("/")
      .map((segment) => encodeURIComponent(decodeURIComponent(segment)))
      .join("/");
  } catch {
    return;
  }
  const key = paths.has(path)
    ? path
    : paths.has(path + "/")
      ? path + "/"
      : null;
  if (key) {
    event.respondWith(
      (async () =>
        (await (await caches.open(name)).match(key)) || fetch(request))(),
    );
  } else if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).catch(async () => {
        const page = await (await caches.open(name)).match("/404.html");
        return new Response(page ? await page.text() : "Page unavailable", {
          status: 404,
          headers: { "Content-Type": "text/html; charset=utf-8" },
        });
      }),
    );
  }
});
