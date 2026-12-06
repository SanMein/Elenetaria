/* Офлайн-оболочка: stale-while-revalidate, чтобы обновления доходили без ручной чистки кэша. */
const CACHE_VERSION = 'elenetaria-static-v2';
const APP_SHELL = ['./','./index.html','./assets/css/style.css','./assets/css/polish.css','./assets/js/app.js','./assets/data/elements.js','./assets/favicon.svg','./manifest.webmanifest'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE_VERSION).then(c => c.addAll(APP_SHELL))); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== CACHE_VERSION).map(x => caches.delete(x))))); self.clients.claim(); });
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== self.location.origin) return;
  e.respondWith(caches.open(CACHE_VERSION).then(async cache => {
    const cached = await cache.match(r);
    const fresh = fetch(r).then(res => { if (res.ok) cache.put(r, res.clone()); return res; }).catch(() => cached || cache.match('./index.html'));
    return cached || fresh;
  }));
});
