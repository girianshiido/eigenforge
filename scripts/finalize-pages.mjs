import { createHash } from "node:crypto";
import { readdir, readFile, writeFile } from "node:fs/promises";

const base = "/eigenforge/";
const exercisesBase = `${base}exercises/`;
const files = await readdir(new URL("../docs/assets/", import.meta.url));
files.sort();
const assets = files.map((file) => `${base}assets/${file}`);
const hash = createHash("sha256");
const versionTag = /<meta name="app-version" content="[^"]+">/g;
const readPage = async path => (await readFile(new URL("../docs/" + path, import.meta.url), "utf8")).replace(versionTag, "");
for (const path of ["index.html", "exercises/index.html", "manifest.webmanifest", "apple-touch-icon.png", "icon-192.png", "icon-512.png", ...files.map(f => "assets/" + f)]) {
  hash.update(path).update(path.endsWith(".html") ? await readPage(path) : await readFile(new URL("../docs/" + path, import.meta.url)));
}
hash.update(await readFile(new URL(import.meta.url)));
const cacheName = "eigenforge-" + hash.digest("hex").slice(0, 20);
for (const path of ["index.html", "exercises/index.html"]) {
  const page = new URL("../docs/" + path, import.meta.url);
  const html = await readPage(path);
  await writeFile(page, html.replace("<head>", '<head><meta name="app-version" content="' + cacheName + '">'));
}
const precache = [
  base,
  `${base}index.html`,
  `${base}exercises/`,
  `${base}exercises/index.html`,
  `${base}manifest.webmanifest`,
  `${base}apple-touch-icon.png`,
  `${base}icon-192.png`,
  `${base}icon-512.png`,
  ...assets,
];

const serviceWorker = `const CACHE_NAME = ${JSON.stringify(cacheName)};
const PRECACHE = ${JSON.stringify(precache, null, 2)};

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
  if (url.origin !== self.location.origin || !url.pathname.startsWith(${JSON.stringify(base)})) return;

  if (event.request.mode === "navigate") {
    const fallback = url.pathname.startsWith(${JSON.stringify(exercisesBase)})
      ? ${JSON.stringify(`${exercisesBase}index.html`)}
      : ${JSON.stringify(base)};
    event.respondWith(caches.open(CACHE_NAME).then(async cache =>
      (await cache.match(fallback, { ignoreVary: true })) ?? fetch(event.request)));
    return;
  }
  event.respondWith(caches.open(CACHE_NAME).then(async cache =>
    (await cache.match(event.request, { ignoreVary: true })) ?? fetch(event.request)));
});
`;

await writeFile(new URL("../docs/sw.js", import.meta.url), serviceWorker);
