const CACHE_NAME = 'shadowforge-static-v1';
const STATIC_ASSETS = ['/', '/index.html', '/api.js'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE_NAME).then((c) => c.addAll(STATIC_ASSETS)));
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  if (url.pathname.includes('/api/games/') && url.pathname.endsWith('/bundle')) {
    // Cache-first for immutable MongoDB game bundles
    e.respondWith(
      caches.open('shadowforge-bundles-v1').then(async (cache) => {
        const hit = await cache.match(e.request);
        if (hit) return hit;
        const fresh = await fetch(e.request);
        if (fresh.ok) cache.put(e.request, fresh.clone());
        return fresh;
      })
    );
    return;
  }
  e.respondWith(caches.match(e.request).then((hit) => hit || fetch(e.request)));
});
