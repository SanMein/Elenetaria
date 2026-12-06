/* Offline-first shell: stale-while-revalidate, so updates arrive without manual cache bumps. */
const CACHE_VERSION = 'elenetaria-static-v2';
const APP_SHELL = ['./','./index.html','./assets/css/style.css','./assets/css/glass.css','./assets/js/app.js','./assets/data/elements.js','./assets/favicon.svg','./manifest.webmanifest'];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE_VERSION).then(cache => cache.addAll(APP_SHELL)));
  self.skipWaiting();
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE_VERSION).map(k => caches.delete(k)))));
  self.clients.claim();
});
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
  event.respondWith(caches.open(CACHE_VERSION).then(async cache => {
    const cached = await cache.match(request, {ignoreSearch: true});
    const network = fetch(request).then(response => {
      if (response.ok) cache.put(request, response.clone());
      return response;
    }).catch(() => cached || cache.match('./index.html'));
    return cached || network;
  }));
});
