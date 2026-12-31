'use strict';
const CACHE_NAME = 'amine-ps4-core-v2';
const FILES = [
  './',
  './index.html',
  './main.js',
  './rpc_worker.js',
  './goldhen.bin',
  './f.ttf',
  './logo_raw.png',
  './amine-bg.jpg'
];

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    // Do not report a successful install unless every required file is stored.
    for (const path of FILES) {
      const url = new URL(path, self.registration.scope).href;
      const response = await fetch(new Request(url, {cache: 'reload'}));
      if (!response || !response.ok) throw new Error('Offline asset missing: ' + path);
      await cache.put(url, response.clone());
    }
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    const cached = await cache.match(req, {ignoreSearch: true});
    if (cached) return cached;
    try {
      const response = await fetch(req);
      if (response && response.ok) await cache.put(req, response.clone());
      return response;
    } catch (err) {
      if (req.mode === 'navigate') {
        const home = await cache.match(new URL('./index.html', self.registration.scope).href);
        if (home) return home;
      }
      return new Response('Offline: this file was not cached during the first online visit.', {
        status: 503, headers: {'Content-Type':'text/plain; charset=utf-8'}
      });
    }
  })());
});
