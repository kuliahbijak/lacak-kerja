/* =====================================================================
   core.js — koneksi API ke Google Apps Script (fetch POST text/plain, tanpa preflight CORS),
   sesi, cache lokal (stale-while-revalidate), dedupe & batch otomatis, pengukur performa.
   ===================================================================== */
'use strict';
const CFG = window.APP_CONFIG || {};
const GAS_URL = String(CFG.GAS_URL || '');
const KONFIG_OK = /^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(GAS_URL) && !/GANTI|XXXX/.test(GAS_URL);

// ------------------------------------------------ penyimpanan lokal
const Store = {
  p: 'lk1_',
  get(k, def) { try { const v = localStorage.getItem(this.p + k); return v === null ? def : JSON.parse(v); } catch (e) { return def; } },
  set(k, v) { try { localStorage.setItem(this.p + k, JSON.stringify(v)); } catch (e) { this.bersihkan(); try { localStorage.setItem(this.p + k, JSON.stringify(v)); } catch (x) { } } },
  del(k) { try { localStorage.removeItem(this.p + k); } catch (e) { } },
  bersihkan() { try { Object.keys(localStorage).filter((k) => k.indexOf(this.p + 'c_') === 0).forEach((k) => localStorage.removeItem(k)); } catch (e) { } }
};
const Sesi = {
  token: Store.get('token', ''), me: Store.get('me', null),
  simpan(token, me) { this.token = token; this.me = me; Store.set('token', token); Store.set('me', me); },
  hapus() { this.token = ''; this.me = null; Store.del('token'); Store.del('me'); Store.bersihkan(); Store.del('boot'); },
  peran() { return this.me ? this.me.peran : ''; },
  admin() { return this.peran() === 'Admin'; }, spv() { return this.peran() === 'Supervisor'; }, atasan() { return this.admin() || this.spv(); }
};

// ------------------------------------------------ pengukur performa (Perf.table() di console)
const Perf = {
  log: [],
  catat(a, total, server, cached) { this.log.push({ aksi: a, total, server, net: total - (server || 0), cache: cached ? '✓' : '' }); if (this.log.length > 300) this.log.shift(); },
  table() { console.table(this.log.slice(-40)); },
  summary() { const m = {}; this.log.forEach((x) => { const s = m[x.aksi] || (m[x.aksi] = { n: 0, t: 0, s: 0 }); s.n++; s.t += x.total; s.s += x.server || 0; }); console.table(Object.keys(m).map((k) => ({ aksi: k, n: m[k].n, rata_total: Math.round(m[k].t / m[k].n), rata_server: Math.round(m[k].s / m[k].n) }))); }
};
window.Perf = Perf;

// ------------------------------------------------ API
const READ = /^(boot|dashboard|ping|batch|auth\.(me|config)|peta\.live|rute\.hari|tim\.list|[a-z]+\.(list|status|get|rekap|data|riwayat|foto|config|queue|audience|stats|detail|saya|unduh|prefill|lampiran|massalStatus|device|blastList))$|^dok\.template\.list$|^dok\.pejabat\.list$/;
const _inflight = {};
let _epoch = 0;
async function apiRun(action, data, opts) {
  opts = opts || {};
  if (!KONFIG_OK) throw new Error('Konfigurasi belum lengkap: isi GAS_URL di js/config.js');
  const t0 = performance.now();
  const ctrl = new AbortController(), to = setTimeout(() => ctrl.abort(), opts.timeout || 60000);
  let res;
  try {
    const r = await fetch(GAS_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action, token: Sesi.token, data: data || {} }), signal: ctrl.signal, redirect: 'follow' });
    const teks = await r.text();
    try { res = JSON.parse(teks); } catch (e) { throw new Error('Server membalas tidak valid. Pastikan deployment Apps Script diatur "Siapa saja" dan URL berakhiran /exec.'); }
  } catch (e) {
    if (e.name === 'AbortError') throw new Error('Server terlalu lama merespons. Coba lagi.');
    if (!navigator.onLine) throw new Error('Tidak ada koneksi internet.');
    throw e.message && /Server membalas/.test(e.message) ? e : new Error('Gagal terhubung ke server. Periksa koneksi lalu coba lagi.');
  } finally { clearTimeout(to); }
  Perf.catat(action, Math.round(performance.now() - t0), res.ms, res.cached || (res.data && res.data.cached));
  if (res.code === 'AUTH' && action !== 'auth.sandi' && action !== 'auth.google' && action !== 'auth.darurat') { App && App.sesiHabis && App.sesiHabis(res.message); }
  if (res.nq > 0) Drain.jadwal();
  return res;
}
/** Panggilan API. Baca identik yang sedang berjalan menumpang (dedupe); tulis menaikkan epoch. */
function api(action, data, opts) {
  if (!READ.test(action)) { _epoch++; return apiRun(action, data, opts); }
  const k = _epoch + '|' + action + '|' + JSON.stringify(data || {});
  if (_inflight[k]) return _inflight[k];
  const p = apiRun(action, data, opts);
  _inflight[k] = p;
  p.then(() => delete _inflight[k], () => delete _inflight[k]);
  return p;
}
/** Penggabung batch otomatis: aksi baca dalam satu tik digabung jadi 1 eksekusi server. */
const Batcher = {
  q: null,
  add(action, data) { return new Promise((res, rej) => { if (!this.q) { this.q = []; setTimeout(() => this.flush(), 0); } this.q.push({ action, data: data || {}, res, rej }); }); },
  async flush() {
    const q = this.q; this.q = null;
    const uniq = []; const map = {};
    q.forEach((x) => { const k = x.action + JSON.stringify(x.data); if (!map[k]) { map[k] = []; uniq.push(x); } map[k].push(x); });
    const kirim = (x, r) => map[x.action + JSON.stringify(x.data)].forEach((y) => y.res(r));
    if (uniq.length === 1) { try { kirim(uniq[0], await api(uniq[0].action, uniq[0].data)); } catch (e) { map[uniq[0].action + JSON.stringify(uniq[0].data)].forEach((y) => y.rej(e)); } return; }
    for (let i = 0; i < uniq.length; i += 10) {
      const part = uniq.slice(i, i + 10);
      try {
        const r = await api('batch', { calls: part.map((x) => ({ action: x.action, data: x.data })) });
        if (!r.success) throw new Error(r.message);
        part.forEach((x, j) => kirim(x, r.data.results[j]));
      } catch (e) { part.forEach((x) => map[x.action + JSON.stringify(x.data)].forEach((y) => y.rej(e))); }
    }
  }
};
function apiQ(action, data) { return READ.test(action) ? Batcher.add(action, data) : api(action, data); }

/** Stale-while-revalidate: tampilkan cache lokal segera, ambil ulang bila lebih tua dari maxAge (detik). */
async function swr(kunci, action, data, onData, opts) {
  opts = opts || {};
  const ck = 'c_' + kunci, c = Store.get(ck, null);
  if (c && onData) { try { onData(c.d, true); } catch (e) { console.error(e); } }
  if (c && !opts.paksa && Date.now() - c.t < (opts.maxAge || 30) * 1000) return c.d;
  const r = await apiQ(action, data);
  if (!r.success) throw new Error(r.message);
  const h = JSON.stringify(r.data);
  Store.set(ck, { t: Date.now(), d: r.data, h: h.length });
  if (onData && (!c || JSON.stringify(c.d) !== h)) onData(r.data, false);
  return r.data;
}
function cacheHapus(prefix) { try { Object.keys(localStorage).filter((k) => k.indexOf(Store.p + 'c_' + prefix) === 0).forEach((k) => localStorage.removeItem(k)); } catch (e) { } }

/** Kirim antrean notifikasi segera setelah aksi (respons berisi nq>0). */
const Drain = {
  t: null, n: 0,
  jadwal() { clearTimeout(this.t); this.t = setTimeout(() => this.jalan(), 400); },
  async jalan() { try { const r = await apiRun('drain', {}); if (r.success && r.data && r.data.left > 0 && this.n++ < 3) this.jadwal(); else this.n = 0; } catch (e) { } }
};
/** Pemanasan server (cold start) — GET no-cors, maks 1× per 4 menit per lingkup. */
function warmUp(scope) {
  if (!KONFIG_OK) return;
  const k = 'warm_' + scope, t = Number(sessionStorage.getItem(k) || 0);
  if (Date.now() - t < 240000) return;
  sessionStorage.setItem(k, String(Date.now()));
  fetch(GAS_URL + '?w=' + scope, { mode: 'no-cors' }).catch(() => { });
}

// ------------------------------------------------ format
const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
const BLN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const fmt = {
  esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); },
  tgl(t) { if (!t) return '-'; const p = String(t).slice(0, 10).split('-'); return +p[2] + ' ' + BLN[+p[1] - 1] + ' ' + p[0]; },
  tglPanjang(t) { if (!t) return '-'; const p = String(t).slice(0, 10).split('-'); const d = new Date(+p[0], +p[1] - 1, +p[2]); return HARI[d.getDay()] + ', ' + +p[2] + ' ' + BULAN[+p[1] - 1] + ' ' + p[0]; },
  hari(t) { const p = String(t).slice(0, 10).split('-'); return HARI[new Date(+p[0], +p[1] - 1, +p[2]).getDay()]; },
  jam(w) { return w ? String(w).slice(0, 5) : '--:--'; },
  periode(p) { if (!p) return ''; const x = p.split('-'); return BULAN[+x[1] - 1] + ' ' + x[0]; },
  rp(n) { return 'Rp' + Math.round(Number(n) || 0).toLocaleString('id-ID'); },
  rpRingkas(n) { n = Number(n) || 0; return Math.abs(n) >= 1e9 ? 'Rp ' + (n / 1e9).toFixed(1).replace('.', ',') + ' M' : Math.abs(n) >= 1e6 ? 'Rp ' + (n / 1e6).toFixed(1).replace('.', ',') + ' jt' : fmt.rp(n); },
  angka(n, d) { return (Number(n) || 0).toLocaleString('id-ID', { maximumFractionDigits: d === undefined ? 1 : d }); },
  relatif(ms) {
    if (!ms) return '-';
    const s = Math.max(0, (Date.now() - ms) / 1000);
    if (s < 60) return 'baru saja'; if (s < 3600) return Math.round(s / 60) + ' mnt lalu'; if (s < 86400) return Math.round(s / 3600) + ' jam lalu'; return Math.round(s / 86400) + ' hari lalu';
  },
  hariIni() { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); },
  bulanIni() { return fmt.hariIni().slice(0, 7); },
  tambahHari(t, n) { const p = t.split('-'); const d = new Date(Date.UTC(+p[0], +p[1] - 1, +p[2] + n)); return d.toISOString().slice(0, 10); },
  inisial(n) { return String(n || '?').trim().split(/\s+/).slice(0, 2).map((x) => x[0]).join('').toUpperCase(); },
  kelasSt(s) { return String(s || '').replace(/\s+/g, '-'); },
  meter(m) { m = Number(m); if (!isFinite(m)) return '-'; return m >= 1000 ? (m / 1000).toFixed(1).replace('.', ',') + ' km' : Math.round(m) + ' m'; }
};
const esc = fmt.esc;

// ------------------------------------------------ pemuat pustaka luar (lazy)
const _lib = {};
function muatScript(url) { return _lib[url] || (_lib[url] = new Promise((res, rej) => { const s = document.createElement('script'); s.src = url; s.onload = res; s.onerror = () => { delete _lib[url]; rej(new Error('Gagal memuat pustaka: ' + url)); }; document.head.appendChild(s); })); }
function muatCss(url) { if (document.querySelector('link[href="' + url + '"]')) return; const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = url; document.head.appendChild(l); }
const LIB = {
  leaflet: () => { muatCss('https://unpkg.com/leaflet@1.9.4/dist/leaflet.css'); return muatScript('https://unpkg.com/leaflet@1.9.4/dist/leaflet.js'); },
  xlsx: () => muatScript('https://cdn.sheetjs.com/xlsx-0.20.3/package/dist/xlsx.full.min.js'),
  pdf: async () => { await muatScript('https://cdn.jsdelivr.net/npm/jspdf@2.5.1/dist/jspdf.umd.min.js'); await muatScript('https://cdn.jsdelivr.net/npm/jspdf-autotable@3.8.2/dist/jspdf.plugin.autotable.min.js'); },
  qr: () => muatScript('https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.min.js')
};

// ------------------------------------------------ unduh berkas
function unduhBlob(blob, nama) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nama; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500); }
function dataUrlKeBlob(d) { const [h, b] = d.split(','); const mime = h.match(/:(.*?);/)[1]; const bin = atob(b); const arr = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i); return new Blob([arr], { type: mime }); }
function unduhCsv(rows, kolom, nama) {
  const q = (v) => '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"';
  const csv = '﻿' + [kolom.map((k) => q(k.label)).join(',')].concat(rows.map((r) => kolom.map((k) => q(typeof k.v === 'function' ? k.v(r) : r[k.v])).join(','))).join('\r\n');
  unduhBlob(new Blob([csv], { type: 'text/csv;charset=utf-8' }), nama);
}
async function unduhXlsx(sheets, nama) {
  await LIB.xlsx();
  const wb = XLSX.utils.book_new();
  sheets.forEach((s) => {
    const aoa = [s.kolom.map((k) => k.label)].concat(s.rows.map((r) => s.kolom.map((k) => (typeof k.v === 'function' ? k.v(r) : r[k.v]))));
    const ws = XLSX.utils.aoa_to_sheet(aoa);
    ws['!cols'] = s.kolom.map((k) => ({ wch: k.w || 14 }));
    XLSX.utils.book_append_sheet(wb, ws, s.nama.slice(0, 31));
  });
  XLSX.writeFile(wb, nama);
}
/** Baca CSV/XLSX → array objek (header baris 1). */
async function bacaTabel(file) {
  if (/\.csv$/i.test(file.name)) {
    const teks = await file.text(), baris = teks.replace(/\r/g, '').split('\n').filter((x) => x.trim());
    const sep = (baris[0].match(/;/g) || []).length > (baris[0].match(/,/g) || []).length ? ';' : ',';
    const pecah = (s) => { const out = []; let cur = '', q = false; for (let i = 0; i < s.length; i++) { const c = s[i]; if (c === '"') { if (q && s[i + 1] === '"') { cur += '"'; i++; } else q = !q; } else if (c === sep && !q) { out.push(cur); cur = ''; } else cur += c; } out.push(cur); return out.map((x) => x.trim()); };
    const h = pecah(baris[0].replace(/^﻿/, ''));
    return baris.slice(1).map((b) => { const v = pecah(b), o = {}; h.forEach((k, i) => (o[k] = v[i] || '')); return o; });
  }
  await LIB.xlsx();
  const wb = XLSX.read(await file.arrayBuffer(), { type: 'array', cellDates: true });
  return XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { defval: '', raw: false, dateNF: 'yyyy-mm-dd' });
}
function bacaFileDataUrl(file) { return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(file); }); }
/** Kompres gambar (maks sisi px, kualitas JPEG) */
async function kompresGambar(file, maks, kualitas) {
  const url = await bacaFileDataUrl(file);
  const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
  const s = Math.min(1, (maks || 1280) / Math.max(img.width, img.height));
  const c = document.createElement('canvas'); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', kualitas || 0.75);
}
