importScripts('version.js');
const CACHE = 'cat-atlas-' + APP_VERSION;
const FILES = ['./', 'index.html', 'styles.css', 'version.js', 'breeds.js', 'traits.js', 'history.js', 'world.js', 'app.js',
  'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png', 'og.png'];

self.addEventListener('install', e => {
  // cache: 'reload' skips the browser's HTTP cache so we never store a stale copy.
  e.waitUntil(caches.open(CACHE)
    .then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// Cache first, then the network. A failed page load falls back to the cached app shell.
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(caches.match(req, { ignoreSearch: true }).then(hit => hit || fetch(req).catch(() =>
    req.mode === 'navigate' ? caches.match('index.html') : Response.error())));
});
