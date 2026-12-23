// Local-only deployment does not need a service worker. The previous
// pass-through worker proxied every GET through fetch(), including
// cross-origin fonts and the local relay on port 80; when any of those were
// unreachable it raised "Failed to fetch" and could stall the lobby's arena
// requests. Unregister it so future page loads bypass the worker completely.
self.addEventListener("install", (_event) => {
  self.skipWaiting()
})

self.addEventListener("activate", (event) => {
  event.waitUntil(
    self.registration.unregister().then(() => self.clients.claim())
  )
})

self.addEventListener("fetch", () => {
  // Deliberately do not call event.respondWith(): let the browser talk to the
  // network directly, even for the currently controlled page before reload.
})
