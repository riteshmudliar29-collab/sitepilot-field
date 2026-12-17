/* SITEPILOT ChangeOrder - offline service worker. Caches the app files only; your data stays in IndexedDB. */
'use strict';
const VERSION = '83ac91fc8cdb';
const CACHE = 'sitepilot-co-' + VERSION;
const FILES = [
  "./index.html",
  "./assets/app.css",
  "./assets/icon.svg",
  "./assets/icons/apple-touch-icon.png",
  "./assets/icons/icon-192.png",
  "./assets/icons/icon-512.png",
  "./assets/icons/maskable-512.png",
  "./assets/js/app.js",
  "./assets/js/calc.js",
  "./assets/js/db.js",
  "./assets/js/docs.js",
  "./assets/js/pwa.js",
  "./assets/js/sample.js",
  "./assets/js/store.js",
  "./assets/js/ui.js",
  "./assets/js/util.js",
  "./assets/js/views-cos.js",
  "./assets/js/views-main.js",
  "./assets/js/views-records.js",
  "./assets/js/views-reports.js",
  "./assets/js/views-settings.js",
  "./assets/js/views-tickets.js",
  "./assets/pwa.css",
  "./manifest.webmanifest"
];

self.addEventListener('install', (ev) => {
  ev.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))));
  // first install takes over at once; later updates wait until the user taps "Update now"
  ev.waitUntil(self.registration.active ? Promise.resolve() : self.skipWaiting());
});
self.addEventListener('activate', (ev) => {
  ev.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith('sitepilot-co-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('message', (ev) => { if (ev.data === 'skipWaiting') self.skipWaiting(); });
self.addEventListener('fetch', (ev) => {
  const req = ev.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  if (req.mode === 'navigate') {
    ev.respondWith(caches.match('./index.html', { cacheName: CACHE }).then((r) => r || fetch(req)));
    return;
  }
  ev.respondWith(caches.match(req, { cacheName: CACHE, ignoreSearch: true }).then((r) => r || fetch(req)));
});
