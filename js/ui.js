/* =====================================================================
   ui.js — komponen tampilan (ikon, toast, modal, donut, grafik batang, tabel),
   GPS (Geo), alamat (reverse geocoding), kamera selfie + watermark, peta Leaflet.
   ===================================================================== */
'use strict';
function ic(n, cls) { return '<svg class="ic ' + (cls || '') + '" viewBox="0 0 24 24" aria-hidden="true">' + ((window.IKON || {})[n] || '') + '</svg>'; }

const UI = {
  toast(msg, jenis, ms) {
    let box = document.querySelector('.toasts');
    if (!box) { box = document.createElement('div'); box.className = 'toasts'; box.setAttribute('role', 'status'); document.body.appendChild(box); }
    const t = document.createElement('div');
    t.className = 'toast ' + (jenis || '');
    t.innerHTML = ic(jenis === 'err' ? 'triangle-alert' : jenis === 'warn' ? 'info' : 'circle-check', 's18') + '<span>' + esc(msg) + '</span>';
    box.appendChild(t);
    setTimeout(() => t.remove(), ms || (jenis === 'err' ? 5200 : 3200));
  },
  modal(o) {
    const bg = document.createElement('div');
    bg.className = 'modal-bg';
    bg.innerHTML = '<div class="modal ' + (o.lebar || '') + '" role="dialog" aria-modal="true"><div class="mh"><h3>' + esc(o.judul || '') + '</h3><button class="btn icon sm soft" data-tutup aria-label="Tutup">' + ic('x', 's18') + '</button></div><div class="mb">' + (o.isi || '') + '</div>' + (o.kaki ? '<div class="mf">' + o.kaki + '</div>' : '') + '</div>';
    const tutup = () => { bg.remove(); document.removeEventListener('keydown', kd); o.onTutup && o.onTutup(); };
    const kd = (e) => { if (e.key === 'Escape') tutup(); };
    bg.addEventListener('click', (e) => { if (e.target === bg && !o.kunci) tutup(); if (e.target.closest('[data-tutup]')) tutup(); });
    document.addEventListener('keydown', kd);
    document.body.appendChild(bg);
    const m = { el: bg.querySelector('.modal'), body: bg.querySelector('.mb'), tutup, $: (s) => bg.querySelector(s), $$: (s) => bg.querySelectorAll(s) };
    o.onBuka && o.onBuka(m);
    return m;
  },
  konfirmasi(judul, pesan, label, gaya) {
    return new Promise((res) => {
      let jawab = false;
      const m = UI.modal({ judul, isi: '<p style="margin:0;font-size:15px">' + pesan + '</p>', kaki: '<button class="btn soft" data-tutup>Batal</button><button class="btn ' + (gaya || 'primary') + '" data-ok>' + esc(label || 'Ya, lanjutkan') + '</button>', onTutup: () => res(jawab) });
      m.$('[data-ok]').onclick = () => { jawab = true; m.tutup(); };
    });
  },
  tanya(judul, label, opsi) {
    opsi = opsi || {};
    return new Promise((res) => {
      let jawab = null;
      const m = UI.modal({ judul, isi: (opsi.pesan ? '<p class="muted" style="margin-top:0">' + opsi.pesan + '</p>' : '') + '<div class="field"><label>' + esc(label) + '</label>' + (opsi.area ? '<textarea class="inp" id="tanyaIn" placeholder="' + esc(opsi.ph || '') + '"></textarea>' : '<input class="inp" id="tanyaIn" type="' + (opsi.tipe || 'text') + '" placeholder="' + esc(opsi.ph || '') + '" autocomplete="off" inputmode="' + (opsi.mode || 'text') + '">') + '</div>',
        kaki: '<button class="btn soft" data-tutup>Batal</button><button class="btn ' + (opsi.gaya || 'primary') + '" data-ok>' + esc(opsi.tombol || 'Simpan') + '</button>', onTutup: () => res(jawab) });
      const inp = m.$('#tanyaIn'); setTimeout(() => inp.focus(), 50);
      const ok = () => { jawab = inp.value.trim(); m.tutup(); };
      m.$('[data-ok]').onclick = ok;
      if (!opsi.area) inp.onkeydown = (e) => { if (e.key === 'Enter') ok(); };
    });
  },
  drawer(judul, isi) {
    const bg = document.createElement('div'); bg.className = 'modal-bg'; bg.style.justifyContent = 'flex-end'; bg.style.padding = '0';
    bg.innerHTML = '<div class="drawer"><div class="mh"><h3 style="margin:0">' + esc(judul) + '</h3><button class="btn icon sm soft" data-tutup>' + ic('x', 's18') + '</button></div><div class="mb">' + isi + '</div></div>';
    const tutup = () => bg.remove();
    bg.addEventListener('click', (e) => { if (e.target === bg || e.target.closest('[data-tutup]')) tutup(); });
    document.body.appendChild(bg);
    return { el: bg, body: bg.querySelector('.mb'), tutup, $: (s) => bg.querySelector(s) };
  },
  async sibuk(btn, fn) {
    if (btn && btn.disabled) return;
    const asal = btn ? btn.innerHTML : '';
    if (btn) { btn.disabled = true; btn.innerHTML = '<span class="spin' + (btn.classList.contains('soft') || !btn.className.match(/primary|deep|indigo|coral/) ? ' dark' : '') + '"></span>' + (btn.dataset.tunggu ? '<span>' + esc(btn.dataset.tunggu) + '</span>' : ''); }
    try { return await fn(); }
    catch (e) { UI.toast(e.message || String(e), 'err'); }
    finally { if (btn && document.body.contains(btn)) { btn.disabled = false; btn.innerHTML = asal; } }
  },
  avatar(nama, foto, cls) {
    const warna = ['#8DBBA3', '#4B4A88', '#E8574A', '#C9A867', '#6B7785', '#3b6753'], h = [...String(nama || '')].reduce((a, c) => a + c.charCodeAt(0), 0);
    return '<span class="avatar ' + (cls || '') + '" style="background:' + warna[h % warna.length] + '">' + (foto ? '<img src="' + esc(foto) + '" alt="" referrerpolicy="no-referrer" loading="lazy" onerror="this.remove()">' : '') + esc(fmt.inisial(nama)) + '</span>';
  },
  st(s, label) { return s ? '<span class="st ' + fmt.kelasSt(s) + '">' + esc(label || s) + '</span>' : ''; },
  kosong(pesan, ikon) { return '<div class="empty"><div class="ei">' + ic(ikon || 'list', 's26') + '</div>' + esc(pesan) + '</div>'; },
  skel(n, h) { return Array.from({ length: n || 3 }, () => '<div class="sk ' + (h || 'h40') + ' mb12"></div>').join(''); },
  /** Donut SVG: seg = [{v, c}] */
  donut(seg, opsi) {
    opsi = opsi || {};
    const size = opsi.size || 200, sw = opsi.stroke || 26, r = (size - sw) / 2, C = 2 * Math.PI * r, tot = seg.reduce((a, s) => a + (s.v || 0), 0);
    let off = 0, lingkar = '';
    if (!tot) lingkar = '<circle cx="' + size / 2 + '" cy="' + size / 2 + '" r="' + r + '" fill="none" stroke="#EDEFEF" stroke-width="' + sw + '"/>';
    seg.forEach((s) => {
      if (!s.v) return;
      const len = s.v / tot * C;
      lingkar += '<circle cx="' + size / 2 + '" cy="' + size / 2 + '" r="' + r + '" fill="none" stroke="' + s.c + '" stroke-width="' + sw + '" stroke-dasharray="' + Math.max(0, len - (seg.filter((x) => x.v).length > 1 ? 2 : 0)) + ' ' + C + '" stroke-dashoffset="' + -off + '" transform="rotate(-90 ' + size / 2 + ' ' + size / 2 + ')"><title>' + esc(s.label || '') + ': ' + s.v + '</title></circle>';
      off += len;
    });
    return '<div class="donut-wrap"><svg width="' + size + '" height="' + size + '" viewBox="0 0 ' + size + ' ' + size + '" role="img" aria-label="' + esc(opsi.aria || 'Diagram komposisi') + '">' + lingkar + '</svg><div class="center"><b>' + esc(opsi.tengah || '') + '</b><small>' + esc(opsi.sub || '') + '</small></div></div>';
  },
  /** Grafik batang bertumpuk: data=[{label, nilai:[..]}], warna=[..] */
  bars(data, warna, judulSeri) {
    if (!data.length) return UI.kosong('Belum ada data pada rentang ini.', 'chart-column');
    const maks = Math.max(1, ...data.map((d) => d.nilai.reduce((a, b) => a + b, 0)));
    return '<div class="bars">' + data.map((d) => '<div class="bcol" title="' + esc(d.label + ' — ' + d.nilai.map((v, i) => judulSeri[i] + ': ' + v).join(', ')) + '">' + d.nilai.map((v, i) => '<span style="height:' + (v / maks * 100) + '%;background:' + warna[i] + '"></span>').join('') + '</div>').join('') + '</div>' +
      '<div class="barx"><span>' + esc(data[0].label) + '</span><span>' + esc(data[data.length - 1].label) + '</span></div>';
  },
  pager(total, hal, per, act) {
    const n = Math.max(1, Math.ceil(total / per)), awal = total ? (hal - 1) * per + 1 : 0, akhir = Math.min(total, hal * per);
    let btn = '';
    const tampil = [];
    for (let i = 1; i <= n; i++) if (i === 1 || i === n || Math.abs(i - hal) <= 1) tampil.push(i);
    let prev = 0;
    tampil.forEach((i) => { if (i - prev > 1) btn += '<span>…</span>'; btn += '<button class="' + (i === hal ? 'on' : '') + '" data-act="' + act + '" data-hal="' + i + '">' + i + '</button>'; prev = i; });
    return '<div class="pager"><span>Menampilkan ' + awal + '–' + akhir + ' dari ' + fmt.angka(total, 0) + '</span><div class="pg"><button data-act="' + act + '" data-hal="' + (hal - 1) + '" ' + (hal <= 1 ? 'disabled' : '') + '>' + ic('chevron-left', 's16') + '</button>' + btn + '<button data-act="' + act + '" data-hal="' + (hal + 1) + '" ' + (hal >= n ? 'disabled' : '') + '>' + ic('chevron-right', 's16') + '</button></div></div>';
  },
  isiForm(form) {
    const o = {};
    form.querySelectorAll('[name]').forEach((el) => {
      if (el.type === 'checkbox') o[el.name] = el.checked;
      else if (el.type === 'radio') { if (el.checked) o[el.name] = el.value; }
      else o[el.name] = el.value.trim();
    });
    return o;
  },
  pilihan(list, nilai, kosong) { return (kosong !== undefined ? '<option value="">' + esc(kosong) + '</option>' : '') + list.map((x) => { const v = typeof x === 'object' ? x.v : x, l = typeof x === 'object' ? x.l : x; return '<option value="' + esc(v) + '"' + (String(v) === String(nilai) ? ' selected' : '') + '>' + esc(l) + '</option>'; }).join(''); }
};
const WARNA = { Hadir: '#8DBBA3', Terlambat: '#E8574A', Izin: '#E6D3AE', Cuti: '#E6D3AE', Sakit: '#E6D3AE', 'Di Luar Radius': '#4B4A88', 'Dinas Luar': '#4B4A88', 'Belum Absen': '#C5CAD0', Alpa: '#9E9E9E', Libur: '#EDEFEF' };
function kelasPin(s) { return s === 'Terlambat' ? 'late' : s === 'Di Luar Radius' ? 'out' : /Izin|Cuti|Sakit/.test(s) ? 'leave' : s === 'Hadir' ? '' : 'off'; }

// ------------------------------------------------ GPS
const Geo = {
  last: null, watchId: null, subs: new Set(), err: null,
  dukung() { return 'geolocation' in navigator; },
  izin: async () => { try { const p = await navigator.permissions.query({ name: 'geolocation' }); return p.state; } catch (e) { return 'unknown'; } },
  satu(opsi) {
    return new Promise((res, rej) => {
      if (!Geo.dukung()) return rej(new Error('Perangkat tidak mendukung GPS.'));
      navigator.geolocation.getCurrentPosition((p) => { Geo._set(p); res(Geo.last); }, (e) => rej(new Error(Geo.pesan(e))), Object.assign({ enableHighAccuracy: true, timeout: 20000, maximumAge: 10000 }, opsi || {}));
    });
  },
  pantau() {
    if (this.watchId !== null || !this.dukung()) return;
    this.watchId = navigator.geolocation.watchPosition((p) => this._set(p), (e) => { this.err = this.pesan(e); this.subs.forEach((f) => f(null, this.err)); }, { enableHighAccuracy: true, maximumAge: 15000, timeout: 30000 });
  },
  henti() { if (this.watchId !== null) navigator.geolocation.clearWatch(this.watchId); this.watchId = null; },
  _set(p) { this.err = null; this.last = { lat: p.coords.latitude, lng: p.coords.longitude, acc: Math.round(p.coords.accuracy || 0), ts: p.timestamp || Date.now(), speed: p.coords.speed }; this.subs.forEach((f) => f(this.last)); },
  pesan(e) { return e && e.code === 1 ? 'Izin lokasi ditolak. Aktifkan izin lokasi untuk situs ini di pengaturan browser.' : e && e.code === 3 ? 'GPS terlalu lama merespons. Pindah ke area terbuka lalu coba lagi.' : 'Lokasi tidak tersedia. Nyalakan GPS/Lokasi perangkat.'; },
  jarak(a, b, c, d) { const R = 6371000, r = Math.PI / 180, x = Math.sin((c - a) * r / 2) ** 2 + Math.cos(a * r) * Math.cos(c * r) * Math.sin((d - b) * r / 2) ** 2; return 2 * R * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x)); },
  terdekat(pos, lokasi) {
    let best = null;
    (lokasi || []).forEach((l) => { const j = Geo.jarak(pos.lat, pos.lng, l.lat, l.lng); if (!best || j - l.radius < best.jarak - best.lok.radius) best = { lok: l, jarak: Math.round(j) }; });
    return best ? Object.assign(best, { dalam: best.jarak <= best.lok.radius }) : null;
  }
};
/** Alamat dari koordinat (OpenStreetMap Nominatim), di-cache per ~11 m. */
async function alamatDari(lat, lng) {
  const k = 'geo_' + lat.toFixed(4) + ',' + lng.toFixed(4), c = Store.get(k, null);
  if (c) return c;
  try {
    const ctrl = new AbortController(); setTimeout(() => ctrl.abort(), 5000);
    const r = await fetch('https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=18&accept-language=id&lat=' + lat + '&lon=' + lng, { signal: ctrl.signal });
    const j = await r.json(), a = j.address || {};
    const teks = [a.road, a.neighbourhood || a.suburb || a.village, a.city || a.town || a.county || a.state].filter(Boolean).join(', ') || j.display_name || '';
    if (teks) Store.set(k, teks);
    return teks || lat.toFixed(5) + ', ' + lng.toFixed(5);
  } catch (e) { return lat.toFixed(5) + ', ' + lng.toFixed(5); }
}

// ------------------------------------------------ Kamera + watermark (F-03, F-04)
const Kamera = {
  /** Buka kamera langsung (getUserMedia). Kembalikan dataURL JPEG ber-watermark atau null bila batal. */
  ambil(opsi) {
    opsi = opsi || {};
    return new Promise(async (selesai) => {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { UI.toast('Browser tidak mendukung kamera langsung. Gunakan Chrome/Safari terbaru.', 'err'); return selesai(null); }
      const depan = opsi.arah !== 'belakang';
      const el = document.createElement('div');
      el.className = 'cam';
      el.innerHTML = '<div class="cam-h"><b>' + esc(opsi.judul || 'Selfie Absensi') + '</b><button class="btn icon sm" style="background:rgba(255,255,255,.15);color:#fff;border:0" data-x>' + ic('x', 's18') + '</button></div>' +
        '<div class="view"><video playsinline autoplay muted class="' + (depan ? 'mirror' : '') + '"></video>' + (depan ? '<div class="frame"></div>' : '') + '<canvas class="prev" hidden></canvas><div class="hud" data-hud>Menyiapkan kamera & lokasi…</div></div>' +
        '<div class="cam-f"><button class="btn" style="background:rgba(255,255,255,.12);color:#fff;border:0" data-ulang hidden>' + ic('rotate-ccw', 's18') + '<span>Ulangi</span></button><button class="shutter" data-jepret aria-label="Ambil foto" disabled></button><button class="btn primary" data-pakai hidden>' + ic('check', 's18') + '<span>' + esc(opsi.tombol || 'Gunakan Foto') + '</span></button></div>';
      document.body.appendChild(el);
      const video = el.querySelector('video'), canvas = el.querySelector('canvas'), hud = el.querySelector('[data-hud]');
      let stream = null, hasil = null, alamat = opsi.alamat || '', jalan = true;
      const tutup = (v) => { jalan = false; if (stream) stream.getTracks().forEach((t) => t.stop()); el.remove(); selesai(v); };
      el.querySelector('[data-x]').onclick = () => tutup(null);
      const teksHud = () => { const g = Geo.last; return [new Date().toLocaleString('id-ID', { dateStyle: 'full', timeStyle: 'medium' }), g ? 'GPS ' + g.lat.toFixed(6) + ', ' + g.lng.toFixed(6) + ' (±' + g.acc + ' m)' : 'Mencari GPS…', alamat || '', opsi.nama ? opsi.nama + (opsi.label ? ' · ' + opsi.label : '') : ''].filter(Boolean); };
      const tickHud = () => { if (!jalan || hasil) return; const t = teksHud(); hud.innerHTML = '<b>' + esc(t[0]) + '</b><br>' + t.slice(1).map(esc).join('<br>'); requestAnimationFrame(() => setTimeout(tickHud, 500)); };
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: depan ? 'user' : { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 960 } }, audio: false });
        video.srcObject = stream; await video.play();
        el.querySelector('[data-jepret]').disabled = false;
      } catch (e) {
        tutup(null);
        UI.toast(e && e.name === 'NotAllowedError' ? 'Izin kamera ditolak. Izinkan kamera untuk situs ini, lalu coba lagi.' : 'Kamera tidak dapat dibuka: ' + (e.message || e), 'err', 7000);
        return;
      }
      tickHud();
      if (Geo.last && !alamat) alamatDari(Geo.last.lat, Geo.last.lng).then((a) => { alamat = a; });
      el.querySelector('[data-jepret]').onclick = () => {
        const w = video.videoWidth, h = video.videoHeight, s = Math.min(1, 800 / Math.max(w, h));
        canvas.width = Math.round(w * s); canvas.height = Math.round(h * s);
        const ctx = canvas.getContext('2d');
        if (depan) { ctx.translate(canvas.width, 0); ctx.scale(-1, 1); }
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        Kamera.watermark(ctx, canvas.width, canvas.height, teksHud());
        let q = 0.7, data = canvas.toDataURL('image/jpeg', q);
        while (data.length * 0.75 > 500 * 1024 && q > 0.35) { q -= 0.1; data = canvas.toDataURL('image/jpeg', q); }
        hasil = data;
        video.hidden = true; canvas.hidden = false; hud.hidden = true;
        const fr = el.querySelector('.frame'); if (fr) fr.hidden = true;
        el.querySelector('[data-jepret]').hidden = true; el.querySelector('[data-ulang]').hidden = false; el.querySelector('[data-pakai]').hidden = false;
      };
      el.querySelector('[data-ulang]').onclick = () => {
        hasil = null; video.hidden = false; canvas.hidden = true; hud.hidden = false;
        const fr = el.querySelector('.frame'); if (fr) fr.hidden = false;
        el.querySelector('[data-jepret]').hidden = false; el.querySelector('[data-ulang]').hidden = true; el.querySelector('[data-pakai]').hidden = true; tickHud();
      };
      el.querySelector('[data-pakai]').onclick = () => tutup(hasil);
    });
  },
  watermark(ctx, w, h, baris) {
    const fs = Math.max(13, Math.round(w / 38)), pad = Math.round(fs * 0.8), lh = Math.round(fs * 1.35);
    const tinggi = pad * 2 + lh * baris.length;
    const g = ctx.createLinearGradient(0, h - tinggi - 30, 0, h);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.25, 'rgba(0,0,0,.55)'); g.addColorStop(1, 'rgba(0,0,0,.75)');
    ctx.fillStyle = g; ctx.fillRect(0, h - tinggi - 30, w, tinggi + 30);
    ctx.textBaseline = 'top';
    baris.forEach((t, i) => {
      ctx.font = (i === 0 ? '700 ' : '500 ') + fs + 'px "Plus Jakarta Sans", Arial, sans-serif';
      ctx.fillStyle = i === 0 ? '#BDE3CE' : '#FFFFFF';
      let s = String(t); while (ctx.measureText(s).width > w - pad * 2 && s.length > 8) s = s.slice(0, -2);
      if (s !== String(t)) s = s.slice(0, -1) + '…';
      ctx.fillText(s, pad, h - tinggi + pad + i * lh);
    });
    ctx.font = '800 ' + Math.round(fs * 0.9) + 'px "Plus Jakarta Sans", Arial, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,.85)';
    const m = 'LACAK KERJA'; ctx.fillText(m, w - ctx.measureText(m).width - pad, pad);
  }
};

// ------------------------------------------------ Peta (Leaflet)
const Peta = {
  async buat(el, opsi) {
    await LIB.leaflet();
    opsi = opsi || {};
    if (el._peta) { el._peta.remove(); }
    const m = L.map(el, { zoomControl: opsi.zoom !== false, attributionControl: true }).setView(opsi.pusat || [-6.2, 106.82], opsi.z || 13);
    const std = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; OpenStreetMap' }).addTo(m);
    const sat = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', { maxZoom: 19, attribution: 'Esri World Imagery' });
    m._lapis = { std, sat };
    el._peta = m;
    setTimeout(() => m.invalidateSize(), 120);
    return m;
  },
  lapis(m, nama) { const l = m._lapis; if (!l) return; if (nama === 'sat') { m.removeLayer(l.std); l.sat.addTo(m); } else { m.removeLayer(l.sat); l.std.addTo(m); } },
  geofence(m, lokasi) {
    return (lokasi || []).map((l) => {
      const warna = l.tipe === 'Klien' ? '#4B4A88' : '#3b6753';
      L.circle([l.lat, l.lng], { radius: l.radius, color: warna, weight: 2, fillColor: warna, fillOpacity: 0.12, dashArray: '6 6' }).addTo(m).bindTooltip(esc(l.nama) + ' · geofence ' + l.radius + ' m');
      return L.marker([l.lat, l.lng], { icon: L.divIcon({ className: '', html: '<div class="visit-pin" style="background:' + warna + '">' + ic(l.tipe === 'Klien' ? 'briefcase' : 'building-2', 's16') + '</div>', iconSize: [30, 30], iconAnchor: [15, 15] }) }).addTo(m);
    });
  },
  pinOrang(p) {
    const k = kelasPin(p.status);
    return L.divIcon({ className: '', iconSize: [40, 56], iconAnchor: [20, 20],
      html: '<div style="display:flex;flex-direction:column;align-items:center;gap:3px"><div class="pin ' + k + '">' + (p.foto ? '<img src="' + esc(p.foto) + '" referrerpolicy="no-referrer" onerror="this.remove()">' : '') + esc(fmt.inisial(p.nama)) + '</div><span class="pin-lbl ' + k + '">' + esc(String(p.nama).split(' ')[0]) + ' • ' + esc(p.status) + '</span></div>' });
  },
  saya(m, pos) { return L.marker([pos.lat, pos.lng], { icon: L.divIcon({ className: '', html: '<div class="me-dot"></div>', iconSize: [18, 18], iconAnchor: [9, 9] }) }).addTo(m); }
};
