/* Offline cache for OUTPOST: PIXEL QUEST */
const CACHE = 'outpost-v7';
const FILES = ['./', 'index.html', 'manifest.json', 'css/style.css', 'icons/icon-192.png', 'icons/icon-512.png',
  'js/core.js', 'js/rng.js', 'js/data.js', 'js/font.js', 'js/art.js', 'js/art2.js', 'js/audio.js', 'js/input.js', 'js/level.js', 'js/entities.js', 'js/game.js', 'js/menu.js', 'js/ui.js', 'js/net/config.js', 'js/net/account.js', 'js/net/vendor/colyseus-sdk.js', 'js/net/social.js', 'js/net/duel.js', 'js/net/coop.js', 'js/coop/sim.js', 'js/main.js'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => { e.respondWith(fetch(e.request).then(r => { const cp = r.clone(); caches.open(CACHE).then(c => c.put(e.request, cp)); return r; }).catch(() => caches.match(e.request))); });
