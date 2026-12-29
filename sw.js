const CACHE_NAME = 'vaultnest-v84';
const ASSETS = [
  './',
  './index.html',
  './styles.css?v=84',
  './fonts/inter-latin.woff2',
  './fonts/alata-latin.woff2',
  './vendor/docx-export.min.js?v=69',
  './icons.js?v=82',
  './crypto.js?v=44',
  './storage.js?v=83',
  './app.js?v=84',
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

/* Network-first so updates show immediately while still working offline */
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  event.respondWith(
    fetch(event.request)
      .then((response) => {
        if (response && response.status === 200 && response.type === 'basic') {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
        }
        return response;
      })
      .catch(() => caches.match(event.request))
  );
});
