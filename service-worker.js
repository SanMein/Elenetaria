/* Offline-first shell. Bump CACHE_VERSION whenever the static shell changes. */
const CACHE_VERSION = 'elenetaria-public-v7';
const APP_SHELL = [
  './', './index.html', './about.html', './sources.html', './privacy.html',
  './accessibility.html', './404.html', './assets/css/style.css',
  './assets/css/polish.css', './assets/css/public.css',
  './assets/js/icons.js', './assets/js/app.js', './assets/js/tools.js', './assets/js/site-protection.js',
  './assets/data/elements.js', './assets/favicon.svg', './assets/mark.svg',
  './assets/social-card.svg', './assets/social-card.png', './assets/icons/icon-192.png', './assets/icons/icon-512.png', './manifest.webmanifest', './terms.html', './contact.html'
];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE_VERSION).then(cache => cache.addAll(APP_SHELL)));
  self.skipWaiting();
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key !== CACHE_VERSION).map(key => caches.delete(key)))));
  self.clients.claim();
});
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
  event.respondWith(caches.open(CACHE_VERSION).then(async cache => {
    const cached = await cache.match(request);
    const fresh = fetch(request).then(response => {
      if (response.ok) cache.put(request, response.clone());
      return response;
    }).catch(() => cached || cache.match('./index.html'));
    return cached || fresh;
  }));
});
