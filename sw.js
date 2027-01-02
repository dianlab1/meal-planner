// Pages load from the internet first, so a new version shows up by itself.
// The saved copy is used when there is no connection, or a very slow one.
const CACHE_PREFIX = "meal-planner-cache-";
const CACHE_NAME = CACHE_PREFIX + "v3.3";
const SLOW_AFTER = 3000;

// After one slow answer, the page's other files come straight from the saved copy for a moment
let slowUntil = 0;

// Every file a page loads must be listed here, or that page breaks offline
const FILES = [
  "index.html",
  "day.html",
  "groceries.html",
  "recipes.html",
  "recipe.html",
  "style.css",
  "storage.js",
  "ui.js",
  "metric.js",
  "caption.js",
  "recipe-fetch.js",
  "caption-sheet.js",
  "recipe-view.js",
  "recipe-edit.js",
  "week.js",
  "day.js",
  "groceries.js",
  "recipes.js",
  "recipe.js",
  "manifest.json",
  "icon-192.png",
  "icon-512.png"
];

self.addEventListener("install", (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      // "reload" skips the browser's own cache, which may hold old files
      cache.addAll(FILES.map((file) => new Request(file, { cache: "reload" })))
    )
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      // Other apps can share this address, so only delete our own old copies
      .then((names) => Promise.all(
        names
          .filter((name) => name.startsWith(CACHE_PREFIX) && name !== CACHE_NAME)
          .map((name) => caches.delete(name))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);

  // The recipe server is on another address and is never saved here
  if (event.request.method !== "GET" || url.origin !== self.location.origin) {
    return;
  }

  const fromInternet = getAndSave(event.request, url);
  event.waitUntil(fromInternet.catch(() => {}));
  event.respondWith(answer(url, fromInternet));
});

async function getAndSave(request, url) {
  const response = await fetch(request, { cache: "no-cache" });

  if (response.ok) {
    const copy = response.clone();
    const cache = await caches.open(CACHE_NAME);
    await cache.put(savedName(url), copy).catch(() => {});
  }
  return response;
}

async function answer(url, fromInternet) {
  const cache = await caches.open(CACHE_NAME);
  const saved = await cache.match(savedName(url));

  if (!saved) {
    return fromInternet;
  }

  if (Date.now() < slowUntil) {
    return saved;
  }

  let timer;
  const slow = new Promise((resolve) => {
    timer = setTimeout(() => {
      slowUntil = Date.now() + 10000;
      resolve(saved);
    }, SLOW_AFTER);
  });
  const answered = await Promise.race([fromInternet.catch(() => saved), slow]);
  clearTimeout(timer);
  return answered;
}

// day.html?day=monday and day.html are the same file, and so are the folder and index.html
function savedName(url) {
  const path = url.origin + url.pathname;
  return path.endsWith("/") ? path + "index.html" : path;
}
