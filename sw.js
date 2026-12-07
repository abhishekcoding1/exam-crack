/* Exam Crack service worker: makes repeat visits load from the device while never showing stale pages.
 *
 * - Pages (navigations): network first, so a visitor always gets the latest page when online;
 *   the last copy is used only when the network fails (offline or very poor signal).
 * - Versioned files (?v=<hash>, set by the server from the file contents): cache first. A new
 *   version has a new URL, so an old copy can never be served for it.
 * - Images under /assets/: shown from the cache at once and refreshed in the background.
 * - API calls, admin pages, robots.txt and sitemap.xml are never cached.
 *
 * To clear every cache on all devices, change CACHE_VERSION.
 */
const CACHE_VERSION = "ec-1";
const PAGE_CACHE = `${CACHE_VERSION}-pages`;
const ASSET_CACHE = `${CACHE_VERSION}-assets`;
const NETWORK_TIMEOUT_MS = 4000;

self.addEventListener("install", event => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter(name => !name.startsWith(`${CACHE_VERSION}-`)).map(name => caches.delete(name)));
    if (self.registration.navigationPreload) await self.registration.navigationPreload.enable();
    await self.clients.claim();
  })());
});

function isExcluded(url) {
  return url.pathname.startsWith("/api/")
    || url.pathname === "/admin"
    || url.pathname.startsWith("/admin/")
    || url.pathname === "/sw.js"
    || url.pathname === "/robots.txt"
    || url.pathname === "/sitemap.xml";
}

async function pageResponse(event) {
  const cache = await caches.open(PAGE_CACHE);
  try {
    const preloaded = await event.preloadResponse;
    const network = preloaded || await Promise.race([
      fetch(event.request),
      new Promise((_, reject) => setTimeout(() => reject(new Error("timeout")), NETWORK_TIMEOUT_MS))
    ]);
    if (network.ok) await cache.put("/", network.clone());
    return network;
  } catch {
    const cached = await cache.match("/");
    if (cached) return cached;
    return fetch(event.request);
  }
}

// Keeps one copy per file: storing a new version removes the older ones.
async function storeVersioned(cache, request, response) {
  const url = new URL(request.url);
  for (const old of await cache.keys()) {
    const oldUrl = new URL(old.url);
    if (oldUrl.pathname === url.pathname && oldUrl.search !== url.search) await cache.delete(old);
  }
  await cache.put(request, response);
}

async function versionedResponse(request) {
  const cache = await caches.open(ASSET_CACHE);
  const cached = await cache.match(request);
  if (cached) return cached;
  const network = await fetch(request);
  if (network.ok) await storeVersioned(cache, request, network.clone());
  return network;
}

async function imageResponse(event) {
  const cache = await caches.open(ASSET_CACHE);
  const cached = await cache.match(event.request);
  const refresh = fetch(event.request).then(async network => {
    if (network.ok) await cache.put(event.request, network.clone());
    return network;
  });
  if (cached) {
    event.waitUntil(refresh.catch(() => {}));
    return cached;
  }
  return refresh;
}

self.addEventListener("fetch", event => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || isExcluded(url)) return;

  if (request.mode === "navigate") {
    // Only the landing page is a cacheable page; anything else goes straight to the network.
    if (url.pathname === "/" || url.pathname === "/index.html") event.respondWith(pageResponse(event));
    return;
  }
  if (url.searchParams.has("v")) {
    event.respondWith(versionedResponse(request));
    return;
  }
  if (url.pathname.startsWith("/assets/")) {
    event.respondWith(imageResponse(event));
  }
});
