// Offline-Cache für die installierte App. Die App-Daten liegen in IndexedDB, nicht hier.
// Bei jeder neuen App-Version VERSION erhöhen, damit alte Caches gelöscht werden.
const VERSION = 'kniffel-v1';
const FILES = ['./', './index.html', './kniffel-chronik.html', './manifest.webmanifest', './icon.svg', './icon-192.png', './icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
// Seite: erst Netz (Updates sofort), offline aus dem Cache. Icons & Co.: erst Cache.
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(VERSION).then(async c => {
    const hit = await c.match(e.request, { ignoreSearch: true });
    const net = fetch(e.request).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; });
    if (e.request.mode === 'navigate') return net.catch(() => hit);
    return hit || net;
  }));
});
