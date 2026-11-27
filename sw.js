/* Service Worker Lacak Kerja — aset statis dari cache (instan & tahan offline), API GAS selalu jaringan. */
const VERSI = 'lacak-kerja-v1.0.0';
const ASET = ['./', './index.html', './verifikasi.html', './manifest.json', './css/style.css?v=1.0.0', './js/config.js?v=1.0.0', './js/ikon.js?v=1.0.0', './js/core.js?v=1.0.0', './js/ui.js?v=1.0.0', './js/app.js?v=1.0.0',
  './js/pages-pegawai.js?v=1.0.0', './js/pages-tim.js?v=1.0.0', './js/pages-admin.js?v=1.0.0', './js/pages-dokumen.js?v=1.0.0', './js/pages-notif.js?v=1.0.0', './img/icon-192.png', './img/icon-512.png'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(VERSI).then((c) => c.addAll(ASET)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.indexOf(VERSI) !== 0).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET') return;                                    // POST ke GAS tidak pernah di-cache
  if (/script\.google(usercontent)?\.com|googleapis\.com\/oauth|accounts\.google\.com|nominatim|tile\.openstreetmap|arcgisonline/.test(u.host + u.pathname)) return;
  if (u.origin === location.origin) {
    // config.js: jaringan dulu (agar URL baru langsung dipakai), cadangan cache
    if (/config\.js/.test(u.pathname)) { e.respondWith(fetch(e.request).then((r) => { const c = r.clone(); caches.open(VERSI).then((x) => x.put(e.request, c)); return r; }).catch(() => caches.match(e.request))); return; }
    e.respondWith(caches.match(e.request, { ignoreSearch: u.pathname.endsWith('.html') || u.pathname.endsWith('/') }).then((hit) => hit || fetch(e.request).then((r) => { if (r.ok) { const c = r.clone(); caches.open(VERSI).then((x) => x.put(e.request, c)); } return r; })));
    return;
  }
  // pustaka CDN (Leaflet, SheetJS, jsPDF, font): cache-first setelah unduhan pertama
  if (/unpkg\.com|cdn\.jsdelivr\.net|cdn\.sheetjs\.com|fonts\.(googleapis|gstatic)\.com/.test(u.host)) {
    e.respondWith(caches.match(e.request).then((hit) => hit || fetch(e.request).then((r) => { const c = r.clone(); caches.open(VERSI + '-cdn').then((x) => x.put(e.request, c)); return r; })));
  }
});
