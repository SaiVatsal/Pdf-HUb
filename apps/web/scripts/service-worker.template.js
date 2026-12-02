/* This template is populated with the version and exact assets of the static export. */
const version = "__BUILD__";
const checksum = "__CHECKSUM__";
const assets = ["__ASSETS__"];
const prefix = "pdf-studio-static-" + self.registration.scope + "-";
const name = prefix + version;
const paths = new Set(assets.map(entry => entry[0]));
self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(name);
      try {
        const response = await fetch("/offline-" + checksum + ".bin", {cache:"no-store"});
        if (!response.ok) throw Error("Offline bundle download failed.");
        const data = await response.arrayBuffer();
        const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", data));
        if (Array.from(digest, n => n.toString(16).padStart(2, "0")).join("") !== checksum) {
          throw Error("Offline bundle failed its integrity check.");
        }
        for (let i = 0; i < assets.length; i += 16) {
          await Promise.all(assets.slice(i, i + 16).map(([url, type, start, length]) =>
            cache.put(url, new Response(new Uint8Array(data, start, length), {
              headers: {"Content-Type":type, "X-Content-Type-Options":"nosniff", "Referrer-Policy":"no-referrer"},
            })),
          ));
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
