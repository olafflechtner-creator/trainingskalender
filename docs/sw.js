// Automatisch erzeugt von build.js
const V = 'tk-b8927e6d0c';
const FILES = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './icon-maskable-512.png', './apple-touch-icon.png'];
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(V).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== V).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
// Seite: erst Netz (neuester Plan), nach 3 s oder offline aus dem Speicher. Rest: aus dem Speicher.
function page(req) {
  return new Promise((resolve) => {
    let done = false;
    const finish = (r) => { if (!done && r) { done = true; resolve(r); } };
    const cached = () => caches.match('./index.html');
    const t = setTimeout(() => cached().then(finish), 3000);
    fetch(req).then((res) => {
      if (res.ok) { const cp = res.clone(); caches.open(V).then((c) => c.put('./index.html', cp)); }
      clearTimeout(t); finish(res);
    }).catch(() => cached().then((m) => finish(m || Response.error())));
  });
}
self.addEventListener('fetch', (e) => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  if (r.mode === 'navigate') { e.respondWith(page(r)); return; }
  e.respondWith(caches.match(r).then((m) => m || fetch(r)));
});
