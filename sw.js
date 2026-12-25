/* Offline-first shell for the portfolio. Cache-first, refreshed on activation. */
const CACHE = "ahmad-irfan-portfolio-v3";
const SHELL = [
  "./",
  "./index.html",
  "./assets/styles.css",
  "./assets/app.js",
  "./assets/avatar.webp",
  "./assets/faces/gaze-right.webp",
  "./assets/faces/gaze-down-right.webp",
  "./assets/faces/gaze-down.webp",
  "./assets/faces/gaze-down-left.webp",
  "./assets/faces/gaze-left.webp",
  "./assets/faces/gaze-up-left.webp",
  "./assets/faces/gaze-up.webp",
  "./assets/faces/gaze-up-right.webp",
  "./assets/faces/blink.webp",
  "./assets/faces/wink.webp",
  "./assets/faces/smile.webp",
  "./assets/faces/surprised.webp",
  "./assets/faces/smirk.webp",
  "./assets/portrait.webp",
  "./assets/resume.pdf",
  "./assets/fonts/bricolage.woff2",
  "./assets/fonts/instrument.woff2",
  "./assets/fonts/instrument-italic.woff2",
  "./data/projects.js",
  "./manifest.webmanifest",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/maskable-512.png",
  "./icons/apple-touch-icon.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => cache.addAll(SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put("./index.html", copy));
          return response;
        })
        .catch(() => caches.match("./index.html"))
    );
    return;
  }

  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) return cached;
      return fetch(request).then((response) => {
        if (response.ok) {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put(request, copy));
        }
        return response;
      });
    })
  );
});
