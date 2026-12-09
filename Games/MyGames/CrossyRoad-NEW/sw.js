/*
 * Offline support. Network first, so updates you push to GitHub show up straight away;
 * the saved copy is only used when there is no connection.
 */
const CACHE = 'crossy-v2';
const FILES = [
  './',
  'index.html',
  'css/style.css',
  'js/config.js',
  'js/storage.js',
  'js/audio.js',
  'js/models.js',
  'js/world.js',
  'js/effects.js',
  'js/player.js',
  'js/missions.js',
  'js/game.js',
  'js/ui.js',
  'js/main.js',
  'vendor/three.min.js',
  'vendor/lilita-one-latin-400-normal.woff2',
  'manifest.webmanifest',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/apple-touch-icon.png'
];

self.addEventListener('install', (event) => {
  // One missing file should not switch off offline play for all the others.
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => Promise.all(FILES.map((file) => cache.add(file).catch(() => {}))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((k) => k.startsWith('crossy-') && k !== CACHE).map((k) => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) return;
  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response.ok) {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put(request, copy));
        }
        return response;
      })
      .catch(() => caches.match(request, { ignoreSearch: true }))
  );
});
