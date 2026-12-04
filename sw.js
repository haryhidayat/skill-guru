/**
 * Service worker SKIL Guru.
 * - Hanya menangani file aplikasi sendiri (GET, origin sama).
 * - Permintaan ke Google Apps Script (API) dan font TIDAK disentuh → data selalu langsung dari server.
 * - Strategi "jaringan dulu": jika online selalu ambil versi terbaru dari GitHub Pages,
 *   salinan cache hanya dipakai saat offline.
 * Naikkan CACHE_VERSION bila daftar file inti berubah.
 */
const CACHE_VERSION = 'skil-v1';
const CORE = [
  './',
  'index.html',
  'manifest.webmanifest',
  'css/style.css',
  'js/config.js', 'js/util.js', 'js/icons.js', 'js/api.js', 'js/demo.js',
  'js/xlsx.js', 'js/screens.js', 'js/forms.js', 'js/app.js',
  'img/logo.png', 'img/favicon.png', 'img/icon-192.png', 'img/icon-512.png'
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE_VERSION).then((c) => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;

  e.respondWith(
    fetch(req)
      .then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE_VERSION).then((c) => c.put(req, copy));
        }
        return res;
      })
      .catch(() =>
        caches.match(req, { ignoreSearch: true })
          .then((hit) => hit || (req.mode === 'navigate' ? caches.match('index.html') : undefined))
          .then((hit) => hit || Response.error())
      )
  );
});
