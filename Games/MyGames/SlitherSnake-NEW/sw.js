/* Service worker: makes the game work offline.
   Strategy = stale-while-revalidate: always answer instantly from cache, and refresh the
   cache in the background, so a new deploy shows up on the visit after next. */
const CACHE = 'slither-snake-v1';   // bump to force-clear old caches

const ASSETS = [
    './',
    'index.html',
    'manifest.json',
    'css/style.css',
    'js/config.js',
    'js/util.js',
    'js/storage.js',
    'js/audio.js',
    'js/shop.js',
    'js/game.js',
    'js/progress.js',
    'js/render.js',
    'js/ui.js',
    'js/main.js',
    'assets/icon.svg',
    'assets/icon-192.png',
    'assets/icon-512.png',
    'assets/icon-maskable-512.png',
    'assets/apple-touch-icon.png'
];

self.addEventListener('install', (event) => {
    event.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys()
            .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
            .then(() => self.clients.claim())
    );
});

self.addEventListener('fetch', (event) => {
    const req = event.request;
    if (req.method !== 'GET') return;
    if (new URL(req.url).origin !== self.location.origin) return;

    event.respondWith(
        caches.open(CACHE).then(async (cache) => {
            const cached = await cache.match(req, { ignoreSearch: true });
            const network = fetch(req)
                .then((res) => {
                    if (res && res.ok) cache.put(req, res.clone());
                    return res;
                })
                .catch(() => cached);
            return cached || network;
        })
    );
});
