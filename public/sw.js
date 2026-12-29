// Minimal pass-through PWA Service Worker for Chrome/Android native "Install App" support.
// Intentionally avoids caching dynamic HTML/API routes so live Admin updates always reflect immediately.
self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("fetch", () => {
  // Pass through directly to network
});
