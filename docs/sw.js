const CACHE_NAME = "eigenforge-6bd7109a6f0539c7e495";
const PRECACHE = [
  "/eigenforge/",
  "/eigenforge/index.html",
  "/eigenforge/exercises/",
  "/eigenforge/exercises/index.html",
  "/eigenforge/manifest.webmanifest",
  "/eigenforge/apple-touch-icon.png",
  "/eigenforge/icon-192.png",
  "/eigenforge/icon-512.png",
  "/eigenforge/assets/exercises-CPKeNY06.js",
  "/eigenforge/assets/game-0SUk009J.js",
  "/eigenforge/assets/globals-D1BD4ij-.css",
  "/eigenforge/assets/globals-VvjOcuS1.js"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE)),
  );
});

self.addEventListener("message", (event) => {
  if (event.data === "GET_VERSION") event.ports[0]?.postMessage(CACHE_NAME);
  if (event.data === "APPLY_UPDATE") event.waitUntil(self.skipWaiting());
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((key) => key.startsWith("eigenforge-") && key !== CACHE_NAME)
          .map((key) => caches.delete(key)),
      ))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin || !url.pathname.startsWith("/eigenforge/")) return;

  if (event.request.mode === "navigate") {
    const fallback = url.pathname.startsWith("/eigenforge/exercises/")
      ? "/eigenforge/exercises/index.html"
      : "/eigenforge/";
    event.respondWith(caches.open(CACHE_NAME).then(async cache =>
      (await cache.match(fallback, { ignoreVary: true })) ?? fetch(event.request)));
    return;
  }
  event.respondWith(caches.open(CACHE_NAME).then(async cache =>
    (await cache.match(event.request, { ignoreVary: true })) ?? fetch(event.request)));
});
