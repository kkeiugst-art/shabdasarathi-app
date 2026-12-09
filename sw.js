// ============================================================================
// शब्द सारथी 💫 · Service Worker (Network-First + Anti-Piracy Cache Policy)
// ============================================================================
const CACHE_NAME = "kalam-pwa-v6";
const SHELL_ASSETS = [
  "/manifest.json",
  "/logo-192.png",
  "/logo-512.png"
];

self.addEventListener("install", (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(SHELL_ASSETS))
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((names) =>
      Promise.all(
        names.map((name) => (name !== CACHE_NAME ? caches.delete(name) : null))
      )
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);

  // NEVER cache API calls or Edge-protected quiz folders
  if (
    url.pathname.startsWith("/api/") ||
    url.pathname.startsWith("/Marathi_PYQ/") ||
    url.pathname.startsWith("/English_Vocab/") ||
    url.pathname.startsWith("/SSC_TCS_Vocab/")
  ) {
    event.respondWith(fetch(event.request));
    return;
  }

  // Network-First for index.html so updates appear immediately
  if (url.pathname === "/" || url.pathname === "/index.html") {
    event.respondWith(
      fetch(event.request).catch(() => caches.match("/index.html"))
    );
    return;
  }

  // Cache-First for icons/manifest
  event.respondWith(
    caches.match(event.request).then((cached) => cached || fetch(event.request))
  );
});
