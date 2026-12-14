/* Plan tracker offline cache: the page keeps opening when there is no signal. Network first, cached copy as the fallback. */
const C = 'plantracker-v2';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k !== C && k.startsWith('plantracker-')) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url), same = u.origin === self.location.origin;
  if (!same && !/(^|\.)(fonts\.googleapis\.com|fonts\.gstatic\.com|cdnjs\.cloudflare\.com)$/.test(u.hostname)) return;
  e.respondWith((async () => {
    const cache = await caches.open(C);
    const hit = await cache.match(r, { ignoreSearch: same && r.mode === 'navigate' });
    const net = fetch(r).then(res => { if (res && (res.ok || res.type === 'opaque')) cache.put(r, res.clone()).catch(() => {}); return res; });
    net.catch(() => {});
    if (!hit) return net;
    if (!same) return hit;
    try { return await Promise.race([net, new Promise((_, no) => setTimeout(() => no(new Error('slow')), 3000))]); }
    catch (err) { return hit; }
  })());
});
