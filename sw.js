// Service worker: app shell offline, pictures cached once loaded.
const VERSION = 'v21';
const SHELL = `gg-shell-${VERSION}`;
const IMAGES = 'gg-images';
const FILES = [
  './', 'index.html', 'manifest.webmanifest', 'css/app.css',
  'js/main.js', 'js/app.js', 'js/picker.js', 'js/quick-ui.js', 'js/show.js', 'js/settings.js',
  'js/pipeline.js', 'js/plans.js', 'js/plan-view.js', 'js/text.js', 'js/lexicon.js', 'js/learned.js', 'js/arasaac.js', 'js/bildwort.js', 'js/term-cache.js', 'js/speech.js',
  'js/layout.js', 'js/handoff.js', 'js/settings-store.js', 'js/kv.js', 'js/photos.js', 'js/quick.js',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png',
];

self.addEventListener('install', (e) => {
  // cache: 'reload' bypasses the HTTP cache so a new VERSION never stores old files.
  e.waitUntil(caches.open(SHELL)
    .then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith('gg-shell-') && k !== SHELL).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  if (url.hostname === 'static.arasaac.org' || url.hostname === 'bilder.bildwort.app'
    || (url.hostname === 'symbole.urff.app' && url.pathname.startsWith('/images/'))) {
    e.respondWith(caches.open(IMAGES).then(async (c) => {
      const hit = await c.match(e.request);
      if (hit) return hit;
      const res = await fetch(e.request);
      if (res.ok || res.type === 'opaque') c.put(e.request, res.clone());
      return res;
    }));
    return;
  }
  if (url.origin === location.origin) {
    e.respondWith(caches.match(e.request, { ignoreSearch: true }).then((hit) => hit || fetch(e.request)));
  }
  // Everything else (search APIs) goes straight to the network.
});
