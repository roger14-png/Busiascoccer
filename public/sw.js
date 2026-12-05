const CACHE_PREFIX = 'busia-soccer';
const CACHE_VERSION = 'v3';
const PRECACHE = `${CACHE_PREFIX}-precache-${CACHE_VERSION}`;
const RUNTIME = `${CACHE_PREFIX}-runtime-${CACHE_VERSION}`;
const APP_SHELL_URLS = [
  '/',
  '/index.html',
  '/offline.html',
  '/manifest.json',
  '/icons/icon.svg'
];

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(PRECACHE);
    await cache.addAll(APP_SHELL_URLS);

    const index = await cache.match('/index.html');
    if (!index) throw new Error('The app shell could not be cached.');

    const html = await index.text();
    const assets = Array.from(
      html.matchAll(/(?:src|href)=["']([^"']+\.(?:js|css))(?:\?[^"']*)?["']/g),
      match => match[1]
    ).filter(asset => new URL(asset, self.location.origin).origin === self.location.origin);

    await cache.addAll(assets);
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const cacheNames = await caches.keys();
    const oldAppCaches = ['precache-v2', 'runtime-v2'];
    await Promise.all(cacheNames
      .filter(name => (
        (name.startsWith(`${CACHE_PREFIX}-`) && name !== PRECACHE && name !== RUNTIME) ||
        oldAppCaches.includes(name)
      ))
      .map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});

const networkFirst = async request => {
  const cache = await caches.open(RUNTIME);
  try {
    const response = await fetch(request);
    if (response.ok) await cache.put(request, response.clone());
    return response;
  } catch {
    return (await cache.match(request)) ||
      (await caches.open(PRECACHE).then(appCache => appCache.match('/index.html'))) ||
      (await caches.open(PRECACHE).then(appCache => appCache.match('/offline.html')));
  }
};

const cacheFirst = async request => {
  const cached = await caches.match(request);
  if (cached) return cached;

  const response = await fetch(request);
  if (response.ok) {
    const cache = await caches.open(RUNTIME);
    await cache.put(request, response.clone());
  }
  return response;
};

self.addEventListener('fetch', event => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin || url.pathname.startsWith('/api/')) return;

  if (request.mode === 'navigate') {
    event.respondWith(networkFirst(request));
    return;
  }

  event.respondWith(cacheFirst(request));
});
