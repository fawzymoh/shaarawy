/* خواطر الشعراوي — خدمة العمل: هيكل التطبيق للعمل دون اتصال، والحلقات المحفوظة */
const SHELL = 'sharawy-shell-v2';
const AUDIO = 'sharawy-audio-v1';
const SHELL_URL = new URL('./index.html', self.location.href).href;
const SHELL_ASSETS = [
  './',
  './index.html',
  './data.js',
  './data-adawy.js',
  './manifest.webmanifest',
  './icon-192.png',
  './icon-512.png',
  './icon-maskable-512.png',
  './apple-touch-icon.png',
  './favicon-32.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(SHELL);
    await Promise.all(SHELL_ASSETS.map((p) => cache.add(p).catch(() => null)));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k !== SHELL && k !== AUDIO).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  let url;
  try { url = new URL(req.url); } catch (e) { return; }

  /* الصوت من الأرشيف: المحفوظ أولاً، ثم الشبكة كما هو دون وسيط */
  if (url.hostname === 'archive.org' || url.hostname.endsWith('.archive.org')) {
    event.respondWith((async () => {
      const hit = await caches.match(req, { ignoreVary: true });
      if (hit) return hit;
      return fetch(req);
    })());
    return;
  }

  if (url.origin !== self.location.origin) return;

  /* الصفحة: الشبكة أولاً ثم الذاكرة */
  if (req.mode === 'navigate') {
    event.respondWith((async () => {
      try {
        const res = await fetch(req);
        const cache = await caches.open(SHELL);
        cache.put(SHELL_URL, res.clone());
        return res;
      } catch (e) {
        return (await caches.match(SHELL_URL)) || (await caches.match('./')) || Response.error();
      }
    })());
    return;
  }

  /* بقية ملفات الهيكل: الذاكرة أولاً */
  event.respondWith((async () => {
    const hit = await caches.match(req, { ignoreVary: true });
    if (hit) return hit;
    return fetch(req);
  })());
});
