// Scout opens from this cache at once (even with no signal), and the copy is refreshed in the background for next time.
// Only Scout's own files: Google sign-in, the sheet and the calendar always go to the network.
const C = 'scout-v1';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin || r.cache === 'no-store') return;
  e.respondWith(caches.open(C).then(async c => {
    const net = fetch(r).then(async res => {
      if (res.ok && res.type === 'basic') {
        if (/server\.js$/.test(u.pathname)) for (const k of await c.keys()) if (new URL(k.url).pathname === u.pathname && k.url !== r.url) c.delete(k); // one copy of the server code
        await c.put(r, res.clone());
      }
      return res;
    });
    if (r.cache === 'no-cache' || r.cache === 'reload') return net.catch(async () => (await c.match(r)) || Response.error()); // a reload or the update check: network first (refreshing the copy), the copy if there's no signal
    const hit = await c.match(r);
    if (hit) { e.waitUntil(net.catch(() => {})); return hit; }
    return net;
  }));
});
