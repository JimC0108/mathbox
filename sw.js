// Offline cache. Bump VERSION when files change.
const VERSION = 'mathbox-v0.5.0-matched-boxes';
const FILES = ['./', './index.html', './manifest.webmanifest', './src/style.css', './src/main.js', './src/questions.js',
  './src/save.js', './src/floors.js', './src/story.js', './src/art.js', './src/boxstyle.js', './src/rooms/shell.js',
  './assets/scenes/prologue.webp', './assets/scenes/floor-1.webp', './assets/scenes/floor-2.webp', './assets/scenes/floor-3.webp',
  './src/vendor/three.module.js', './data/curriculum.json', './icons/icon-192.png', './icons/icon-512.png'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(VERSION).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then((hit) => hit || fetch(e.request).then((res) => {
    if (res.ok && new URL(e.request.url).origin === location.origin) { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(e.request, copy)); }
    return res;
  })));
});
