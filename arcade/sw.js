// Jungle Star Kids app. Newest version first, saved copy when there is no internet. Music always streams.
const BOX = 'jungle-star-kids-3';
const FRONT = ["app/", "app/app.js", "app/app.webmanifest", "app/icon-192.png", "general-broccoli/super-snack-attack.jpg", "general-broccoli/f/bungee.woff2", "general-broccoli/f/nunito.woff2"];
const GAMES = ["general-broccoli/", "general-broccoli/game.js", "general-broccoli/garden.js", "general-broccoli/kit.js", "general-broccoli/made.js", "general-broccoli/more.js", "general-broccoli/north.js", "general-broccoli/sponsors.js", "general-broccoli/world.js", "general-broccoli/worlds.js", "general-broccoli/m/bag.js", "general-broccoli/m/beast.js", "general-broccoli/m/blob.js", "general-broccoli/m/boss.js", "general-broccoli/m/chip.js", "general-broccoli/m/cone.js", "general-broccoli/m/dog.js", "general-broccoli/m/general.js", "general-broccoli/m/mango.js", "general-broccoli/m/melon.js", "general-broccoli/m/mut.js", "general-broccoli/m/nade.js", "general-broccoli/m/puff.js", "general-broccoli/m/taff.js", "general-broccoli/m/taffy.js", "general-broccoli/lib/BufferGeometryUtils.js", "general-broccoli/lib/GLTFLoader.js", "general-broccoli/lib/three.core.min.js", "general-broccoli/lib/three.module.min.js"];
const save = async list => { const c = await caches.open(BOX); let ok = true; for (const u of list) { try { const r = await fetch(u); if (r.ok) await c.put(u, r); else ok = false; } catch { ok = false; } } return ok; };
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(save(FRONT)); });
self.addEventListener('activate', e => e.waitUntil((async () => { for (const k of await caches.keys()) if (k.startsWith('jungle-star-kids') && k !== BOX) await caches.delete(k); await self.clients.claim(); })()));
self.addEventListener('message', e => { if (e.data === 'save-games') e.waitUntil(save(GAMES).then(ok => ok && e.source && e.source.postMessage('saved'))); });
self.addEventListener('fetch', e => {
  const q = e.request, u = new URL(q.url);
  if (q.method !== 'GET' || u.origin !== location.origin || !/^\/arcade\/(app|general-broccoli)\//.test(u.pathname) || u.pathname.endsWith('.mp3') || q.headers.has('range')) return;
  e.respondWith((async () => {
    const c = await caches.open(BOX), key = u.origin + u.pathname, old = await c.match(key);
    const net = fetch(q).then(r => { if (r.ok && r.status === 200 && !r.redirected) e.waitUntil(c.put(key, r.clone())); return r; });
    if (!old) return net;
    return Promise.race([net.catch(() => old), new Promise(f => setTimeout(f, 6000, old))]);
  })());
});
