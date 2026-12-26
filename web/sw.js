// Met tout le jeu en cache au premier passage. VERSION et l'empreinte de chaque fichier sont posées par tools/build-web.js :
// si l'hébergeur rend encore un ancien fichier, l'installation échoue et l'on réessaie plus tard, sans jamais mélanger deux versions.
const VERSION = '__VERSION__', FILES = __FILES__;
self.addEventListener('install', e => e.waitUntil(caches.open('chadoku-' + VERSION).then(c => c.addAll(FILES.map(([f, integrity]) => new Request(f, { cache: 'no-cache', integrity })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('chadoku-') && n !== 'chadoku-' + VERSION).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(caches.open('chadoku-' + VERSION).then(async c => (await c.match(e.request.mode === 'navigate' ? './' : e.request, { ignoreSearch: true })) || fetch(e.request)));
});
