const CACHE_NAME = 'vaultnest-v88';
const ASSETS = [
  './',
  './index.html',
  './styles.css?v=85',
  './fonts/inter-latin.woff2',
  './fonts/alata-latin.woff2',
  './vendor/docx-export.min.js?v=69',
  './icons.js?v=82',
  './crypto.js?v=88',
  './storage.js?v=88',
  './app.js?v=88',
  './manifest.json',
  './icons/icon.svg?v=57',
  './icons/icon-192.png?v=57',
  './icons/icon-512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

/* Cache-first for versioned assets/fonts (instant startup), network-first for HTML navigation */
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const req = event.request;
  const url = new URL(req.url);
  const isNav = req.mode === 'navigate' || url.pathname.endsWith('/') || url.pathname.endsWith('/index.html');

  if (!isNav && (url.searchParams.has('v') || /\.(woff2|png|svg)$/.test(url.pathname))) {
    event.respondWith(
      caches.match(req).then((cached) => {
        if (cached) return cached;
        return fetch(req).then((response) => {
          if (response && response.status === 200 && response.type === 'basic') {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
          }
          return response;
        });
      })
    );
    return;
  }

  event.respondWith(
    fetch(req)
      .then((response) => {
        if (response && response.status === 200 && response.type === 'basic') {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
        }
        return response;
      })
      .catch(() => caches.match(req))
  );
});
