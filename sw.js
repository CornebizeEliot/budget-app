const C = 'budget-v21';
const SHELL = ['./', 'index.html', 'app.js', 'config.js', 'calc.js', 'vendor/supabase.js', 'style.css', 'manifest.webmanifest', 'icon-192.png'];
self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(C);
    const say = async done => { for (const cl of await self.clients.matchAll({ includeUncontrolled: true })) cl.postMessage({ type: 'progress', done, total: SHELL.length }); };
    await say(0);
    let done = 0;
    await Promise.all(SHELL.map(async u => { await c.add(new Request(u, { cache: 'reload' })); await say(++done); }));
  })());
  self.skipWaiting();
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k)))));
  self.clients.claim();
});
// Cache d'abord (démarrage instantané), mise à jour en arrière-plan : la version suivante s'applique au lancement d'après.
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(caches.open(C).then(async c => {
    const hit = await c.match(e.request, { ignoreSearch: true });
    const net = fetch(e.request, { cache: 'no-cache' }).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; }).catch(() => hit);
    return hit || net;
  }));
});
