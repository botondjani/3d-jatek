// Plays without a network. Online the page always comes fresh from the server, so an update is never a visit late; the copy is for when there is no answer.
const NAME = 'last-loop-1', FILES = ['./', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', (e) => e.waitUntil(caches.open(NAME).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((K) => Promise.all(K.filter((k) => k.startsWith('last-loop-') && k !== NAME).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const q = e.request, page = q.mode === 'navigate', u = new URL(q.url), root = new URL('./', self.registration.scope).href, key = page ? root : u.origin + u.pathname;
  if (q.method !== 'GET' || page && ![root, root + 'index.html'].includes(u.origin + u.pathname) || !page && !FILES.slice(1).some((f) => root + f === key)) return; // the trailer and everything else goes its own way
  const net = fetch(q).then((r) => { if (r.ok) { const c = r.clone(); e.waitUntil(caches.open(NAME).then((s) => s.put(key, c))); } return r; }), kept = () => caches.match(key); net.catch(() => {});
  e.respondWith(Promise.race([net, new Promise((ok) => setTimeout(ok, 4000))]).then(async (r) => r ?? await kept() ?? net, async (x) => await kept() ?? Promise.reject(x)));
});
