// Met tout le jeu en cache au premier passage. VERSION est l'empreinte des fichiers, posée par tools/build-web.js.
const VERSION = '34d9e944af', FILES = ["./","app.js","cats.js","fredoka.woff2","fx.js","game.js","icon-180.png","icon-192.png","icon-512.png","icon-maskable.png","levels.js","logic.js","manifest.webmanifest"];
self.addEventListener('install', e => e.waitUntil(caches.open('chadoku-' + VERSION).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('chadoku-') && n !== 'chadoku-' + VERSION).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(caches.open('chadoku-' + VERSION).then(async c => (await c.match(e.request.mode === 'navigate' ? './' : e.request, { ignoreSearch: true })) || fetch(e.request)));
});
