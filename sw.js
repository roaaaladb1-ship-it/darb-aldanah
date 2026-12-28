// يخلي اللعب لحالك وبالدور يشتغل بدون نت بعد أول فتحة
const C = 'dana-2';
const FILES = ["/", "/art.js", "/games.js", "/net.js", "/online.js", "/main.js", "/three.min.js", "/fonts.css", "/app.webmanifest", "/icon-192.png", "/font-arabic-500.woff2", "/font-arabic-600.woff2", "/font-arabic-700.woff2", "/font-arabic-800.woff2", "/font-latin-500.woff2", "/font-latin-600.woff2", "/font-latin-700.woff2", "/font-latin-800.woff2"];
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x != C).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => { const u = new URL(e.request.url); if (e.request.method != 'GET' || u.origin != location.origin || u.pathname == '/health' || u.pathname == '/status.html') return; e.respondWith(fetch(e.request).then(r => { if (r.ok) { const k = r.clone(); e.waitUntil(caches.open(C).then(c => c.put(u.pathname, k))); } return r; }).catch(() => caches.match(u.pathname, { ignoreSearch: true }).then(r => r || Response.error()))); });
