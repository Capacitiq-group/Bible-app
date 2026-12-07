/* Bible Study — service worker: full offline support (cache-first app shell). */
const VERSION = "bible-study-v4";
const CORE = [
  "./",
  "./index.html",
  "./styles.css",
  "./app.js",
  "./js/data/books.js",
  "./manifest.webmanifest",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-maskable-512.png",
  "./icons/apple-touch-icon.png",
  "./icons/favicon.svg"
];

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(VERSION);
    // add each file individually so one failure does not abort the install
    await Promise.allSettled(CORE.map((u) => cache.add(new Request(u, { cache: "reload" }))));
    self.skipWaiting();
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter((n) => n !== VERSION).map((n) => caches.delete(n)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return; // let BibleGateway links go to network
  // never serve the SW script or manifest from cache — allows future updates
  if (url.pathname.endsWith("sw.js") || url.pathname.endsWith("manifest.webmanifest")) return;

  const isIcon = url.pathname.includes("/icons/");
  event.respondWith((async () => {
    const cache = await caches.open(VERSION);
    const cached = await cache.match(req);

    if (isIcon && cached) return cached; // icons: cache-first

    // app shell + assets: network-first (so updates arrive), cache fallback offline
    try {
      const fresh = await fetch(req);
      if (fresh && fresh.ok) cache.put(req, fresh.clone()).catch(() => {});
      return fresh;
    } catch (err) {
      if (cached) return cached;
      if (req.mode === "navigate") {
        const shell = await cache.match("./index.html");
        if (shell) return shell;
      }
      return new Response("Offline and not cached.", { status: 503, statusText: "Offline" });
    }
  })());
});
