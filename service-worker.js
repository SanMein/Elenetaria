const CACHE_VERSION = 'elenetaria-public-v12';
const CACHE_PREFIX = 'elenetaria-public-';
const OFFLINE_FALLBACK = './index.html';

const APP_SHELL = [
  './',
  './index.html',
  './about.html',
  './sources.html',
  './privacy.html',
  './accessibility.html',
  './terms.html',
  './contact.html',
  './404.html',
  './manifest.webmanifest',

  './assets/css/style.css',
  './assets/css/theme.css',

  './assets/js/i18n.js',
  './assets/js/theme.js',
  './assets/js/icons.js',
  './assets/js/app.js',
  './assets/js/tools.js',
  './assets/js/site-protection.js',
  './assets/data/elements.js',
  './assets/data/sources.js',
  './assets/data/element-profiles.js',
  './assets/data/reference-tables.js',

  './assets/favicon.svg',
  './assets/mark.svg',
  './assets/social-card.svg',
  './assets/social-card.png',
  './assets/icons/icon-192.png',
  './assets/icons/icon-512.png',
  './theme-wolfram-light.webmanifest',
  './theme-wolfram-dark.webmanifest',
  './theme-uranium-light.webmanifest',
  './theme-uranium-dark.webmanifest',
  './theme-gold-light.webmanifest',
  './theme-gold-dark.webmanifest',
  './theme-silver-light.webmanifest',
  './theme-silver-dark.webmanifest',
  './theme-copper-light.webmanifest',
  './theme-copper-dark.webmanifest'
];

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_VERSION);
    await Promise.all(APP_SHELL.map(async url => {
      try {
        const response = await fetch(new Request(url, { cache: 'reload' }));
        if (response.ok) await cache.put(url, response);
      } catch {
      }
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys
      .filter(key => key.startsWith(CACHE_PREFIX) && key !== CACHE_VERSION)
      .map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('message', event => {
  if (event.data === 'SKIP_WAITING') self.skipWaiting();
});

async function handleNavigation(request) {
  const cache = await caches.open(CACHE_VERSION);
  try {
    const response = await fetch(request);
    if (response && response.ok) await cache.put(request, response.clone());
    return response;
  } catch {
    const cached = await cache.match(request);
    if (cached) return cached;
    const fallback = await cache.match(OFFLINE_FALLBACK);
    return fallback || Response.error();
  }
}

function revalidate(cache, request) {
  fetch(request)
    .then(response => {
      if (response.ok && response.type === 'basic') {
        return cache.put(request, response.clone());
      }
      return undefined;
    })
    .catch(() => {});
}

async function handleAsset(request) {
  const cache = await caches.open(CACHE_VERSION);
  const cached = await cache.match(request);
  if (cached) {
    revalidate(cache, request);
    return cached;
  }
  try {
    const response = await fetch(request);
    if (response.ok && response.type === 'basic') {
      await cache.put(request, response.clone());
    }
    return response;
  } catch {
    return Response.error();
  }
}

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    event.respondWith(handleNavigation(request));
    return;
  }
  event.respondWith(handleAsset(request));
});
