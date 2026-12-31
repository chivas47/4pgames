// Keeps the installed game working without internet.
// Online, the newest version wins; offline or on a slow connection, the saved copy is used.
const PREFIX = 'twelve-strikes-', CACHE = PREFIX + '1';
const FILES = ['./', 'fonts/fonts.css', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-180.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith(PREFIX) && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || !req.url.startsWith(self.registration.scope)) return;
  const saved = () => caches.open(CACHE).then(c => c.match(req.mode === 'navigate' ? './' : req, { ignoreSearch: true }));
  const fresh = fetch(req).then(res => {
    if (res.ok && !res.redirected) {
      const copy = res.clone();
      e.waitUntil(caches.open(CACHE).then(c => c.put(req.mode === 'navigate' ? './' : req, copy)));
    }
    return res;
  });
  const late = new Promise(ok => setTimeout(ok, 2500)).then(saved);
  e.respondWith(Promise.race([fresh, late.then(r => r || fresh)]).catch(() => saved().then(r => r || Response.error())));
});
