/* Plattensammlung – Service Worker (Offline-Cache) */
const CACHE_VERSION = 'plattensammlung-v1'; /* Bei jeder Änderung erhöhen! */
const APP_DATEIEN = ['./', './index.html', './manifest.json', './icon-192.png', './icon-512.png'];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE_VERSION)
      .then(function (cache) { return cache.addAll(APP_DATEIEN); })
      .then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(
        keys.filter(function (k) { return k.indexOf('plattensammlung-') === 0 && k !== CACHE_VERSION; })
          .map(function (k) { return caches.delete(k); })
      );
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (event) {
  const anfrage = event.request;
  if (anfrage.method !== 'GET') return;
  const url = new URL(anfrage.url);
  if (url.origin !== self.location.origin) return; /* Externe Anfragen (z. B. iTunes) laufen ins Netz */
  event.respondWith(
    caches.match(anfrage).then(function (getroffen) {
      if (getroffen) return getroffen;
      return fetch(anfrage).then(function (antwort) {
        if (antwort && antwort.ok) {
          const kopie = antwort.clone();
          caches.open(CACHE_VERSION).then(function (cache) { cache.put(anfrage, kopie); });
        }
        return antwort;
      });
    })
  );
});