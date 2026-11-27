/* =====================================================================
   pages-pegawai.js — Dashboard, Absen Masuk/Pulang, Riwayat & Rute, Kunjungan Klien,
   Pengajuan (cuti/izin/sakit/lembur + persetujuan tim), Akun Saya.
   ===================================================================== */
'use strict';
const SEMUA_PERAN = ['Admin', 'Supervisor', 'Pegawai'];
const ATASAN = ['Admin', 'Supervisor'];

function ikonAkt(t) {
  return { masuk: ['bg-sage', 'map-pin'], pulang: ['bg-grey', 'log-out'], terlambat: ['bg-coral', 'clock'], kunjungan: ['bg-indigo', 'briefcase'], pengajuan: ['bg-cream', 'file-text'], ket: ['bg-grey', 'info'] }[t] || ['bg-grey', 'circle-dot'];
}
function waktuAkt(w) {
  if (!w) return '';
  const t = String(w).slice(0, 10), j = String(w).slice(11, 16);
  if (t === fmt.hariIni()) return j + ' WIB';
  if (t === fmt.tambahHari(fmt.hariIni(), -1)) return 'Kemarin ' + j;
  return fmt.tgl(t) + (j && j !== '00:00' ? ' ' + j : '');
}
function hariKerjaKe(hk) {
  hk = hk || [1, 2, 3, 4, 5]; const t = fmt.hariIni(), d0 = t.slice(0, 8) + '01'; let n = 0;
  for (let x = d0; x <= t; x = fmt.tambahHari(x, 1)) { const p = x.split('-'); let dw = new Date(+p[0], +p[1] - 1, +p[2]).getDay(); dw = dw === 0 ? 7 : dw; if (hk.indexOf(dw) >= 0) n++; }
  return n;
}

// ============================================================ DASHBOARD
Halaman.dashboard = {
  judul: 'Dashboard', peran: SEMUA_PERAN,
  buka(el) {
    this.el = el;
    this.render(Store.get('c_dash', { d: null }).d);
    swr('dash', 'dashboard', {}, (d) => this.render(d), { maxAge: 20 }).catch((e) => UI.toast(e.message, 'err'));
  },
  onBoot() { this.render(Store.get('c_dash', { d: null }).d); },
  render(d) {
    const b = App.boot || {}, me = Sesi.me || {}, sh = b.shift, st = (d && d.pribadi && d.pribadi.status) || b.status || {}, pr = (d && d.pribadi) || {};
    const lok = (b.lokasi || [])[0];
    const g = Geo.last, dekat = g ? Geo.terdekat(g, b.lokasi) : null;
    const m = st.masuk, p = st.pulang;
    let kartu1;
    if (me.darurat) kartu1 = `<div class="hero c-slate"><span class="no">01</span><div class="glyph">${ic('key-round', 's26')}</div><h4>Akses Darurat</h4><div class="sub">Tidak memiliki data absensi</div><div class="foot"><span>Ganti sandi darurat</span><button class="pill-w" data-href="#/pengaturan?tab=keamanan">Keamanan</button></div></div>`;
    else if (m) kartu1 = `<div class="hero ${m.st === 'Terlambat' ? 'c-coral' : m.st === 'Di Luar Radius' ? 'c-indigo' : 'c-sage'}"><div class="row between"><span class="no">01</span><span class="badge tiny" style="background:rgba(255,255,255,.3);color:#fff">${m.st === 'Terlambat' ? 'Terlambat ' + m.mt + ' mnt' : m.st === 'Di Luar Radius' ? esc(m.md) : 'Tepat Waktu'}</span></div>
        <div class="row" style="margin:16px 0 4px;gap:14px"><div class="glyph" style="margin:0">${ic('fingerprint', 's26')}</div><div class="grow"><h4>${p ? 'Pulang ' + fmt.jam(p.w) : 'Hadir ' + fmt.jam(m.w)} WIB</h4><div class="sub row gap4">${ic('map-pin', 's14')}${m.jr !== null && m.jr !== '' ? fmt.meter(m.jr) + ' dari Titik Geofence' : esc(m.md)}</div></div></div>
        <div class="foot"><span>${esc(sh ? sh.nama : 'Shift')}</span><button class="pill-w" data-act="lihatHariIni">Lihat Foto &amp; Rute</button></div></div>`;
    else if (st.cuti) kartu1 = `<div class="hero c-cream" style="color:var(--ink)"><span class="no">01</span><div class="glyph" style="background:rgba(255,255,255,.5)">${ic('umbrella', 's26')}</div><h4>${esc(st.cuti)} hari ini</h4><div class="sub">Pengajuan disetujui</div><div class="foot"><span>Selamat beristirahat</span></div></div>`;
    else if (st.libur || st.hariKerja === false) kartu1 = `<div class="hero c-slate"><span class="no">01</span><div class="glyph">${ic('sun', 's26')}</div><h4>${st.libur ? esc(st.libur) : 'Hari Libur'}</h4><div class="sub">Bukan hari kerja sesuai shift Anda</div><div class="foot"><span>Lembur? Absen tetap bisa dilakukan</span><button class="pill-w" data-act="absenCepat">Absen</button></div></div>`;
    else kartu1 = `<div class="hero c-sage"><div class="row between"><span class="no">01</span><span class="badge tiny" style="background:rgba(255,255,255,.3);color:#fff">Belum Absen</span></div><div class="glyph">${ic('fingerprint', 's26')}</div><h4>Belum Absen Masuk</h4><div class="sub">${sh ? 'Shift mulai ' + esc(sh.masuk) + ' WIB · toleransi ' + sh.toleransi + ' mnt' : 'Shift belum diatur'}</div><div class="foot"><span>${esc(sh ? sh.nama : '')}</span><button class="pill-w" data-act="absenCepat">Absen Sekarang</button></div></div>`;
    const kj = pr.kunjungan;
    const kartu2 = kj ? `<div class="hero c-indigo"><span class="no">02</span><button class="kebab btn icon sm ghost" data-nav="kunjungan" aria-label="Kunjungan">${ic('ellipsis-vertical', 's18')}</button><div class="glyph">${ic('navigation', 's26')}</div><h4 class="ellipsis">${esc(kj.klien)}</h4><div class="sub ellipsis">Kunjungan Klien • ${esc(kj.alamat || fmt.jam(kj.waktu))}</div><div class="foot"><span class="xs bold">${pr.pingTerakhir ? 'GPS PING ' + fmt.relatif(pr.pingTerakhir).toUpperCase() : pr.jumlahKunjungan + ' KUNJUNGAN HARI INI'}</span><span class="badge" style="background:rgba(255,255,255,.2);color:#fff;padding:3px 6px"><span class="d" style="color:#9EF0C4"></span></span></div></div>`
      : `<div class="hero c-indigo"><span class="no">02</span><div class="glyph">${ic('briefcase', 's26')}</div><h4>Belum ada kunjungan</h4><div class="sub">Catat kunjungan klien saat bertugas di lapangan</div><div class="foot"><span class="xs bold">${pr.pingTerakhir ? 'GPS PING ' + fmt.relatif(pr.pingTerakhir).toUpperCase() : 'LOG KUNJUNGAN'}</span><button class="pill-w" data-nav="kunjungan">Catat</button></div></div>`;
    const kartu3 = `<div class="hero c-slate"><span class="no">03</span><button class="kebab btn icon sm ghost" data-nav="pengajuan" aria-label="Pengajuan">${ic('ellipsis-vertical', 's18')}</button><div class="glyph">${ic('calendar-days', 's26')}</div><h4>Sisa Cuti: ${fmt.angka(pr.sisaCuti !== undefined ? pr.sisaCuti : me.sisaCuti, 1)} Hari</h4><div class="sub">Lembur: ${fmt.angka(pr.lemburBulanIni || 0)} Jam (Bulan ini)</div><div class="foot"><span>Periode ${fmt.hariIni().slice(0, 4)}</span><a href="#/pengajuan?baru=Cuti" style="color:var(--cream);font-weight:700">Ajukan Cuti →</a></div></div>`;
    const k = (d && d.komposisi) || {}, tim = d && d.mode === 'tim';
    const seg = [{ v: k.hadirTepat, c: '#8DBBA3', label: 'Hadir Tepat' }, { v: k.terlambat, c: '#E8574A', label: 'Terlambat' }, { v: k.izinCuti, c: '#E6D3AE', label: 'Izin & Cuti' }, { v: k.dinasLuar, c: '#4B4A88', label: 'Dinas Luar' }, { v: k.belum, c: '#D5D9DB', label: 'Belum Absen' }, { v: k.alpa, c: '#9E9E9E', label: 'Alpa' }];
    const hadirN = (k.hadirTepat || 0) + (k.terlambat || 0) + (k.dinasLuar || 0), totalN = hadirN + (k.izinCuti || 0) + (k.belum || 0) + (k.alpa || 0);
    const persen = tim ? (k.persen || 0) : (totalN ? Math.round(hadirN / totalN * 100) : 0);
    const satuan = tim ? 'Pegawai' : 'Hari';
    const akt = (d && d.aktivitas) || [];
    this.el.innerHTML = `
    <div class="ph"><div>
      <h1>Halo, ${esc(String(me.nama || '').split(' ').slice(0, 2).join(' '))} 👋 <span class="badge red tiny">Hari kerja ke-${hariKerjaKe(sh && sh.hariKerja)}</span></h1>
      <div class="sub"><span class="d"></span>${sh ? esc(sh.nama) + ': ' + esc(sh.masuk) + ' – ' + esc(sh.pulang) + ' WIB' : 'Shift belum diatur'}${lok ? ' • ' + esc(dekat ? dekat.lok.nama : lok.nama) : ''}</div></div>
      <div class="row"><span class="badge" style="background:#fff;padding:9px 16px">${ic('shield-check', 's16')}Biometrik &amp; GPS Terverifikasi</span><button class="btn icon" data-act="segarkan" aria-label="Segarkan">${ic('refresh-cw', 's18')}</button></div>
    </div>
    <div class="carousel" style="grid-auto-columns:minmax(200px,1fr)">
      <button class="dashed hide-m" data-act="absenCepat"><span class="plus">${ic('plus', 's22')}</span><b>Absen Cepat</b><span class="muted small">Validasi Selfie</span></button>
      ${kartu1}${kartu2}${kartu3}
    </div>
    <button class="btn primary block mt16 show-m" data-pasang hidden data-act="pasang">${ic('smartphone', 's18')}Pasang Lacak Kerja di HP</button>
    <div class="grid g-4-8 mt20">
      <div class="card"><div class="card-h"><h3>${esc(k.judul || 'Komposisi Kehadiran')}</h3><button class="btn icon sm ghost" data-nav="${tim ? 'laporan' : 'riwayat'}" aria-label="Detail">${ic('ellipsis-vertical', 's18')}</button></div>
        ${d ? UI.donut(seg, { size: 210, stroke: 30, tengah: persen + '%', sub: tim ? 'Hadir hari ini' : 'Kehadiran', aria: 'Komposisi kehadiran' }) : '<div class="sk h200"></div>'}
        <div class="legend">
          <div><div class="lg"><i style="background:#8DBBA3"></i>Hadir Tepat</div><div class="v"><b>${k.hadirTepat || 0}</b>${satuan}</div></div>
          <div><div class="lg"><i style="background:#E8574A"></i>Terlambat</div><div class="v"><b>${k.terlambat || 0}</b>${satuan}</div></div>
          <div><div class="lg"><i style="background:#E6D3AE"></i>Izin &amp; Cuti</div><div class="v"><b>${k.izinCuti || 0}</b>${satuan}</div></div>
          <div><div class="lg"><i style="background:#4B4A88"></i>${tim ? 'Dinas Luar' : 'Luar Radius'}</div><div class="v"><b>${k.dinasLuar || 0}</b>${satuan}</div></div>
          ${k.belum ? `<div><div class="lg"><i style="background:#D5D9DB"></i>Belum Absen</div><div class="v"><b>${k.belum}</b>${satuan}</div></div>` : ''}
          ${k.alpa ? `<div><div class="lg"><i style="background:#9E9E9E"></i>Alpa</div><div class="v"><b>${k.alpa}</b>${satuan}</div></div>` : ''}
        </div>
        <div class="box mt16 row between"><span class="row gap4">${ic('radar', 's18')}${dekat ? 'Radius ' + esc(dekat.lok.nama) + ' ' + dekat.lok.radius + 'm' : lok ? 'Radius ' + esc(lok.nama) + ' ' + lok.radius + 'm' : 'Belum ada lokasi'}</span><b class="t-sage small">${g ? (dekat && dekat.dalam ? 'Dalam radius · ±' + g.acc + 'm' : 'Jarak ' + (dekat ? fmt.meter(dekat.jarak) : '-')) : 'GPS belum aktif'}</b></div>
      </div>
      <div class="card"><div class="card-h"><h3>Aktivitas &amp; Checkpoint</h3>${tim ? '<span class="badge">' + (Sesi.admin() ? 'Semua Tim' : 'Tim Saya') + '</span>' : '<span class="badge">7 hari terakhir</span>'}</div>
        <div class="list">${d ? (akt.length ? akt.slice(0, 7).map((a) => { const x = ikonAkt(a.tipe); return `<div class="li click" data-href="#/riwayat${tim && a.id ? '?id=' + encodeURIComponent(a.id) : ''}"><span class="ib ${x[0]}">${ic(x[1])}</span><div class="grow"><b>${esc(a.nama)}</b><div class="s ellipsis ${a.tipe === 'terlambat' ? 't-coral' : ''}">${esc(a.ket)}${a.fl ? ' · ⚠ ' + esc(a.fl) : ''}</div></div>${tim ? UI.avatar(a.nama, a.foto) : ''}<span class="when">${esc(waktuAkt(a.waktu))}</span></div>`; }).join('') : UI.kosong('Belum ada aktivitas hari ini.', 'activity')) : UI.skel(4, 'h40')}</div>
        <div class="row between mt12 small muted"><span>Menampilkan ${Math.min(7, akt.length)} dari ${(d && d.ringkas && d.ringkas.totalAktivitas) || akt.length} rekaman</span><a href="#/${tim ? 'laporan' : 'riwayat'}" class="bold">Buka Semua Riwayat ${ic('chevron-right', 's14')}</a></div>
      </div>
    </div>`;
    if (App.installEvt) this.el.querySelectorAll('[data-pasang]').forEach((x) => (x.hidden = false));
  },
  aksi: {
    segarkan(el) { UI.sibuk(el, async () => { await Promise.all([App.muatBoot(), swr('dash', 'dashboard', { _fresh: true }, (d) => Halaman.dashboard.render(d), { paksa: true })]); UI.toast('Data diperbarui.', 'ok'); }); },
    lihatHariIni() { const st = (App.boot || {}).status || {}; Riwayat.detailHari({ tgl: st.tanggal || fmt.hariIni(), masuk: st.masuk, pulang: st.pulang, kode: st.masuk ? st.masuk.st : '' }, Sesi.me.id); }
  }
};

// ============================================================ ABSEN MASUK / PULANG
Halaman.absen = {
  judul: 'Absen Masuk / Pulang', peran: SEMUA_PERAN,
  mode: Store.get('mode_absen', 'WFO'),
  buka(el) {
    this.el = el; this.peta = null;
    this.render();
    this.lepas = (p) => this.perbarui(p);
    Geo.subs.add(this.lepas);
    if (Track.setuju()) Geo.pantau();
  },
  keluar() { Geo.subs.delete(this.lepas); if (!Track.aktif) Geo.henti(); },
  onBoot() { this.render(); },
  status() { return (App.boot || {}).status || {}; },
  jenis() { const s = this.status(); return s.masuk && !s.pulang ? 'Pulang' : s.masuk && s.pulang ? '' : 'Masuk'; },
  render() {
    const st = this.status(), sh = (App.boot || {}).shift, j = this.jenis();
    this.el.innerHTML = `
    <div class="ph"><div><div class="eyebrow"><span class="badge red tiny">${esc(fmt.tglPanjang(st.hariIni || fmt.hariIni()))}</span>${st.cuti ? '<span class="badge cream tiny">' + esc(st.cuti) + '</span>' : ''}${st.libur ? '<span class="badge tiny">' + esc(st.libur) + '</span>' : ''}</div>
      <h1>${j ? 'Absen ' + j : 'Absensi Hari Ini Selesai'}</h1><p>${sh ? esc(sh.nama) + ' · ' + esc(sh.masuk) + '–' + esc(sh.pulang) + ' WIB · toleransi ' + sh.toleransi + ' menit' + (sh.fleksibel ? ' · fleksibel' : '') : 'Shift belum diatur — hubungi HRD.'}</p></div>
      <button class="btn soft" data-act="lokasiUlang">${ic('crosshair', 's18')}Perbarui GPS</button></div>
    <div class="grid g-8-4">
      <div class="card" style="padding:12px"><div class="map md" id="petaAbsen"></div>
        <div class="grid g3 keep2 mt12" style="gap:12px;padding:4px">
          <div class="kpi" style="box-shadow:none;background:var(--floating)"><div><div class="lab">Lokasi terdekat</div><div class="bold" id="aLok">—</div></div></div>
          <div class="kpi" style="box-shadow:none;background:var(--floating)"><div><div class="lab">Jarak ke titik</div><div class="bold" id="aJarak">—</div></div></div>
          <div class="kpi" style="box-shadow:none;background:var(--floating)"><div><div class="lab">Akurasi GPS</div><div class="bold" id="aAcc">—</div></div></div>
        </div></div>
      <div class="card">
        <div class="lbl mb8">Mode kehadiran</div>
        <div class="seg" style="width:100%;display:flex">${['WFO', 'WFH', 'Dinas Luar'].map((m) => '<button style="flex:1" class="' + (this.mode === m ? 'on' : '') + '" data-act="mode" data-m="' + m + '">' + m + '</button>').join('')}</div>
        <div class="help mt8">${this.mode === 'WFO' ? 'WFO wajib berada di dalam radius kantor.' : this.mode === 'WFH' ? 'WFH boleh di luar radius — ditandai pada laporan.' : 'Dinas Luar untuk tugas lapangan/klien — ditandai pada laporan.'}</div>
        <div id="aRing" class="mt20"></div>
        <button class="btn ${j === 'Pulang' ? 'indigo' : 'primary'} lg block mt16" id="btnAbsen" data-act="absen" ${j ? '' : 'disabled'}>${ic('camera', 's22')}<span>${j ? 'Absen ' + j + ' + Selfie' : 'Sudah absen pulang'}</span></button>
        <div class="help mt8" id="aHelp" style="text-align:center"></div>
        <div class="timeline mt20">
          <div class="tl-item"><span class="ib bg-sage">${ic('log-out', 's18')}</span><div class="grow"><b>Absen Masuk</b><div class="small muted">${st.masuk ? esc(st.masuk.md) + ' · ' + (st.masuk.al ? esc(st.masuk.al) : fmt.meter(st.masuk.jr) + ' dari titik') : 'Belum'}</div></div><div style="text-align:right"><b>${fmt.jam(st.masuk && st.masuk.w)}</b><div>${st.masuk ? UI.st(st.masuk.st) : ''}</div></div></div>
          <div class="tl-item"><span class="ib bg-indigo">${ic('house', 's18')}</span><div class="grow"><b>Absen Pulang</b><div class="small muted">${st.pulang ? esc(st.pulang.md) : st.masuk ? 'Jangan lupa absen pulang' : '—'}</div></div><div style="text-align:right"><b>${fmt.jam(st.pulang && st.pulang.w)}</b></div></div>
        </div>
        ${st.masuk && (st.masuk.fl || (st.pulang && st.pulang.fl)) ? '<div class="info warn mt12">' + ic('triangle-alert', 's18') + '<span>Catatan sistem: ' + esc([st.masuk.fl, st.pulang && st.pulang.fl].filter(Boolean).join('; ')) + '</span></div>' : ''}
      </div>
    </div>`;
    this.siapkanPeta();
    this.perbarui(Geo.last);
  },
  async siapkanPeta() {
    const b = App.boot || {}, lok = b.lokasi || [], el = document.getElementById('petaAbsen');
    if (!el) return;
    const g = Geo.last, pusat = g ? [g.lat, g.lng] : lok[0] ? [lok[0].lat, lok[0].lng] : [-6.2, 106.82];
    try {
      this.peta = await Peta.buat(el, { pusat, z: 16 });
      Peta.geofence(this.peta, lok);
      this.perbarui(Geo.last);
    } catch (e) { el.innerHTML = UI.kosong('Peta tidak dapat dimuat (periksa koneksi). Absen tetap bisa dilakukan.', 'map'); }
  },
  perbarui(g) {
    if (!document.getElementById('aRing')) return;
    const b = App.boot || {}, lok = b.lokasi || [], set = b.setelan || {}, j = this.jenis();
    const t = g ? Geo.terdekat(g, lok) : null;
    document.getElementById('aLok').textContent = t ? t.lok.nama : lok.length ? '—' : 'Belum ada lokasi';
    document.getElementById('aJarak').textContent = t ? fmt.meter(t.jarak) + ' / r ' + t.lok.radius + ' m' : '—';
    document.getElementById('aAcc').textContent = g ? '± ' + g.acc + ' m' : Geo.err ? 'Ditolak' : 'Mencari…';
    let warna = 'var(--grey)', ikon = 'crosshair', judul = 'Menunggu GPS…', sub = Geo.err || 'Izinkan akses lokasi bila diminta.', boleh = false;
    if (g) {
      if (t && t.dalam) { warna = 'var(--sage-deep)'; ikon = 'map-pin'; judul = 'Di dalam radius'; sub = t.lok.nama + ' · ' + fmt.meter(t.jarak) + ' dari titik'; boleh = true; }
      else { warna = 'var(--indigo)'; ikon = 'navigation'; judul = 'Di luar radius kantor'; sub = t ? 'Jarak ' + fmt.meter(t.jarak) + ' dari ' + t.lok.nama : 'Belum ada lokasi kantor aktif'; boleh = this.mode !== 'WFO' || set.WFO_LUAR_RADIUS === 'YA'; }
      if (g.acc > Number(set.MAKS_AKURASI_M || 100)) sub += ' · akurasi rendah (±' + g.acc + ' m)';
    }
    document.getElementById('aRing').innerHTML = `<div class="geo-ring" style="color:${warna}"><div class="gi">${ic(ikon, 's32')}</div></div><div style="text-align:center" class="mt12"><b style="font-size:17px">${esc(judul)}</b><div class="small muted">${esc(sub)}</div></div>`;
    const btn = document.getElementById('btnAbsen');
    if (btn && !btn.querySelector('.spin')) btn.disabled = !j || !g || !boleh || (Sesi.me || {}).darurat;
    const help = document.getElementById('aHelp');
    if (help) help.textContent = !j ? 'Absensi hari ini sudah lengkap.' : !g ? 'Tombol aktif setelah lokasi GPS didapat.' : !boleh ? 'Mode WFO hanya bisa di dalam radius. Pilih WFH/Dinas Luar bila tidak di kantor.' : 'Selfie wajib dari kamera langsung (galeri tidak diizinkan).';
    if (this.peta && g) {
      if (!this.mk) { this.mk = Peta.saya(this.peta, g); this.lingkar = L.circle([g.lat, g.lng], { radius: g.acc, color: '#2F80ED', weight: 1, fillOpacity: 0.08 }).addTo(this.peta); this.peta.setView([g.lat, g.lng], 17); }
      else { this.mk.setLatLng([g.lat, g.lng]); this.lingkar.setLatLng([g.lat, g.lng]).setRadius(g.acc); }
    }
  },
  async mulaiAbsen(otomatis) {
    const j = this.jenis();
    if (!j) { UI.toast('Absensi hari ini sudah lengkap.', 'ok'); return; }
    if ((Sesi.me || {}).darurat) { UI.toast('Akses darurat tidak dapat melakukan absen.', 'warn'); return; }
    if (!(await mintaPersetujuan())) return;
    const b0 = document.getElementById('btnAbsen'), btn = b0 && !b0.disabled ? b0 : null;   // tombol nonaktif (GPS belum terkunci) tetap boleh memulai alur
    if (this._jalan) return;
    this._jalan = true;
    await UI.sibuk(btn, async () => {
      let g = Geo.last;
      if (!g || Date.now() - g.ts > 60000) { UI.toast('Mengambil lokasi GPS…'); g = await Geo.satu({ maximumAge: 0 }); }
      const b = App.boot || {}, t = Geo.terdekat(g, b.lokasi || []), set = b.setelan || {};
      if (this.mode === 'WFO' && !(t && t.dalam) && set.WFO_LUAR_RADIUS !== 'YA') throw new Error('Anda di luar radius ' + (t ? t.lok.nama + ' (' + fmt.meter(t.jarak) + ')' : 'kantor') + '. Pilih WFH/Dinas Luar bila sedang tidak di kantor.');
      const alamat = await alamatDari(g.lat, g.lng);
      const foto = await Kamera.ambil({ judul: 'Selfie Absen ' + j, nama: (Sesi.me || {}).nama, label: 'Absen ' + j + ' · ' + this.mode, alamat, tombol: 'Kirim Absen ' + j });
      if (!foto) return;
      const g2 = Geo.last && Geo.last.ts > g.ts ? Geo.last : g;
      UI.toast('Mengirim absen…');
      const r = await api('absen.submit', { jenis: j, mode: this.mode, lat: g2.lat, lng: g2.lng, acc: g2.acc, foto, alamat, perangkat: navigator.userAgent.slice(0, 160), ts: Date.now() });
      if (!r.success) { if (r.data && r.data.tanggal) { App.boot.status = r.data; App.segarkanShell(); this.render(); } throw new Error(r.message); }
      App.boot.status = r.data.status; Store.set('boot', App.boot);
      App.segarkanShell(); this.render();
      cacheHapus('dash'); cacheHapus('riw_');
      if (j === 'Masuk') { Track.mulai(); } else { await Track.kirim(); Track.henti(); }
      UI.modal({ judul: j === 'Masuk' ? 'Absen Masuk Tercatat' : 'Absen Pulang Tercatat', isi: `<div class="geo-ring" style="color:${r.data.rec.st === 'Terlambat' ? 'var(--coral)' : 'var(--sage-deep)'}"><div class="gi">${ic('circle-check', 's32')}</div></div>
        <h2 style="text-align:center;margin:14px 0 4px">${fmt.jam(r.data.rec.w)} WIB</h2><div style="text-align:center">${UI.st(r.data.rec.st)} <span class="badge">${esc(r.data.rec.md)}</span></div>
        <p style="text-align:center" class="muted">${esc(r.message)}</p>${r.data.flag ? '<div class="info warn">' + ic('triangle-alert', 's18') + '<span>Catatan untuk HRD: ' + esc(r.data.flag) + '</span></div>' : ''}
        ${j === 'Masuk' ? '<div class="info mt12">' + ic('satellite', 's18') + '<span>Pelacakan lokasi kini aktif tiap ' + Track.interval() / 60000 + ' menit selama jam kerja. Biarkan tab/aplikasi tetap terbuka.</span></div>' : ''}`,
        kaki: '<button class="btn primary" data-tutup>Selesai</button>' });
      App.muatBoot();
    });
    this._jalan = false;
  },
  aksi: {
    mode(el) { Halaman.absen.mode = el.dataset.m; Store.set('mode_absen', el.dataset.m); Halaman.absen.render(); },
    absen() { Halaman.absen.mulaiAbsen(); },
    lokasiUlang(el) { UI.sibuk(el, async () => { if (!(await mintaPersetujuan())) return; const p = await Geo.satu({ maximumAge: 0 }); UI.toast('Lokasi diperbarui (±' + p.acc + ' m).', 'ok'); }); }
  }
};

// ============================================================ RIWAYAT & RUTE
const Riwayat = {
  async detailHari(h, idPeg, nama) {
    const m = UI.modal({ judul: fmt.tglPanjang(h.tgl) + (nama ? ' · ' + nama : ''), lebar: 'wide', isi: `<div class="grid g-8-4"><div><div class="map md" id="petaRute"></div><div class="row wrap mt12 small" id="ruteInfo"><span class="spin dark"></span> Memuat rute…</div></div>
      <div><div class="timeline">
        <div class="tl-item"><span class="ib bg-sage">${ic('log-out', 's18')}</span><div class="grow"><b>Masuk ${fmt.jam(h.masuk && h.masuk.w)}</b><div class="small muted">${h.masuk ? esc(h.masuk.md) + ' · ' + fmt.meter(h.masuk.jr) + ' · ±' + h.masuk.acc + 'm' : 'Tidak ada'}</div>${h.masuk ? UI.st(h.masuk.st) : ''}</div>${h.masuk ? '<button class="btn sm soft" data-foto="' + h.masuk.id + '">' + ic('camera', 's14') + 'Selfie</button>' : ''}</div>
        <div class="tl-item"><span class="ib bg-indigo">${ic('house', 's18')}</span><div class="grow"><b>Pulang ${fmt.jam(h.pulang && h.pulang.w)}</b><div class="small muted">${h.pulang ? esc(h.pulang.md) + ' · ' + fmt.meter(h.pulang.jr) : 'Tidak ada'}</div></div>${h.pulang ? '<button class="btn sm soft" data-foto="' + h.pulang.id + '">' + ic('camera', 's14') + 'Selfie</button>' : ''}</div>
      </div>${h.masuk && h.masuk.fl ? '<div class="info warn mt12">' + ic('triangle-alert', 's18') + '<span>' + esc(h.masuk.fl) + '</span></div>' : ''}<div id="fotoBox" class="mt12"></div><div id="kunjBox" class="mt12"></div></div></div>` });
    m.$$('[data-foto]').forEach((b) => (b.onclick = () => UI.sibuk(b, async () => {
      const r = await api('absen.foto', { id: b.dataset.foto, tanggal: h.tgl });
      if (!r.success) throw new Error(r.message);
      m.$('#fotoBox').innerHTML = '<img src="' + r.data.src + '" alt="Selfie" style="border-radius:16px;width:100%">';
    })));
    try {
      const r = await api('rute.hari', { tanggal: h.tgl, idPegawai: idPeg });
      if (!r.success) throw new Error(r.message);
      const d = r.data, peta = await Peta.buat(m.$('#petaRute'), { z: 15 });
      Peta.geofence(peta, (App.boot || {}).lokasi);
      const titik = d.ping.map((p) => [p[0], p[1]]), batas = [];
      if (d.masuk && d.masuk.lat) { L.marker([d.masuk.lat, d.masuk.lng], { icon: L.divIcon({ className: '', html: '<div class="visit-pin" style="background:#3b6753">M</div>', iconSize: [30, 30], iconAnchor: [15, 15] }) }).addTo(peta).bindPopup('Masuk ' + fmt.jam(d.masuk.w)); batas.push([d.masuk.lat, d.masuk.lng]); }
      if (titik.length) { L.polyline(titik, { color: '#4B4A88', weight: 4, opacity: 0.8 }).addTo(peta); titik.forEach((t, i) => i % 3 === 0 && L.circleMarker(t, { radius: 3, color: '#4B4A88' }).addTo(peta).bindTooltip(d.ping[i][3].slice(0, 5) + ' ±' + d.ping[i][2] + 'm')); batas.push(...titik); }
      d.kunjungan.forEach((k, i) => { L.marker([k.lat, k.lng], { icon: L.divIcon({ className: '', html: '<div class="visit-pin">' + (i + 1) + '</div>', iconSize: [30, 30], iconAnchor: [15, 15] }) }).addTo(peta).bindPopup('<b>' + esc(k.klien) + '</b><br>' + esc(k.waktu) + ' · ' + esc(k.catatan)); batas.push([k.lat, k.lng]); });
      if (d.pulang && d.pulang.lat) { L.marker([d.pulang.lat, d.pulang.lng], { icon: L.divIcon({ className: '', html: '<div class="visit-pin" style="background:#6B7785">P</div>', iconSize: [30, 30], iconAnchor: [15, 15] }) }).addTo(peta).bindPopup('Pulang ' + fmt.jam(d.pulang.w)); batas.push([d.pulang.lat, d.pulang.lng]); }
      if (batas.length) peta.fitBounds(batas, { padding: [30, 30], maxZoom: 17 });
      m.$('#ruteInfo').innerHTML = '<span class="badge indigo">' + ic('route', 's14') + d.ping.length + ' titik ping</span><span class="badge">' + ic('navigation', 's14') + d.jarakKm + ' km</span><span class="badge">' + ic('briefcase', 's14') + d.kunjungan.length + ' kunjungan</span>' + (d.ping.length ? '<button class="btn sm soft" id="csvPing">' + ic('download', 's14') + 'CSV ping</button>' : '');
      const cb = m.$('#csvPing'); if (cb) cb.onclick = () => unduhCsv(d.ping.map((p) => ({ w: p[3], lat: p[0], lng: p[1], acc: p[2] })), [{ label: 'Waktu', v: 'w' }, { label: 'Latitude', v: 'lat' }, { label: 'Longitude', v: 'lng' }, { label: 'Akurasi_m', v: 'acc' }], 'ping_' + (d.pegawai.id) + '_' + h.tgl + '.csv');
      m.$('#kunjBox').innerHTML = d.kunjungan.map((k, i) => '<div class="tl-item mb8"><span class="visit-pin">' + (i + 1) + '</span><div class="grow"><b>' + esc(k.klien) + '</b><div class="small muted">' + esc(k.waktu) + ' · ' + esc(k.catatan || k.alamat) + '</div></div></div>').join('');
    } catch (e) { m.$('#ruteInfo').innerHTML = '<span class="t-coral">' + esc(e.message) + '</span>'; }
  }
};
Halaman.riwayat = {
  judul: 'Riwayat & Rute', peran: SEMUA_PERAN,
  buka(el, q) {
    this.el = el; this.bulan = q.bulan || this.bulan || fmt.bulanIni(); this.id = q.id || (Sesi.me || {}).id;
    this.render(null);
    if (Sesi.atasan()) swr('tim', 'tim.list', {}, () => this.isiPilih(), { maxAge: 300 }).catch(() => { });
    this.muat();
  },
  muat() {
    const k = 'riw_' + this.id + '_' + this.bulan;
    swr(k, 'absen.riwayat', { bulan: this.bulan, idPegawai: this.id }, (d) => this.render(d), { maxAge: this.bulan === fmt.bulanIni() ? 30 : 600 }).catch((e) => { UI.toast(e.message, 'err'); });
  },
  isiPilih() {
    const s = document.getElementById('rwPeg'); if (!s) return;
    const t = Store.get('c_tim', null), list = (t && t.d.pegawai) || [];
    s.innerHTML = UI.pilihan(list.map((p) => ({ v: p.id, l: p.nama + ' · ' + p.divisi })), this.id);
  },
  render(d) {
    this.data = d;
    const r = (d && d.ringkas) || {}, hari = (d && d.hari) || [];
    const p = this.bulan.split('-'), awal = new Date(+p[0], +p[1] - 1, 1), offset = (awal.getDay() + 6) % 7, jml = new Date(+p[0], +p[1], 0).getDate();
    const peta = {}; hari.forEach((h) => (peta[h.tgl] = h));
    let cal = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'].map((x) => '<div class="hd">' + x + '</div>').join('') + '<div></div>'.repeat(offset);
    for (let i = 1; i <= jml; i++) { const t = this.bulan + '-' + String(i).padStart(2, '0'), h = peta[t]; cal += '<div class="cd ' + (h ? fmt.kelasSt(h.kode) : 'kosong') + '" ' + (h ? 'data-act="hari" data-t="' + t + '"' : '') + ' title="' + (h ? esc(h.kode) : '') + '">' + i + '</div>'; }
    this.el.innerHTML = `
    <div class="ph"><div><h1>Riwayat &amp; Rute</h1><p>${d ? esc(d.pegawai.nama) + ' · ' + esc(d.pegawai.divisi || '') : 'Memuat…'} — klik tanggal untuk melihat selfie dan jejak rute (polyline).</p></div>
      <div class="row wrap">${Sesi.atasan() ? '<select class="inp white pill" id="rwPeg" data-ubah="pegawai" style="min-width:220px"><option value="' + esc(this.id) + '">' + esc(d ? d.pegawai.nama : 'Memuat…') + '</option></select>' : ''}
      <input class="inp white pill" type="month" value="${this.bulan}" data-ubah="bulan" style="width:170px" aria-label="Bulan"><button class="btn soft" data-act="unduh">${ic('download', 's18')}CSV</button></div></div>
    <div class="grid g4 keep2">
      <div class="kpi"><div><div class="lab">Hadir</div><div class="val">${(r.Hadir || 0) + (r.Terlambat || 0) + (r['Di Luar Radius'] || 0)}<small> hari</small></div></div><span class="ico bg-sage">${ic('circle-check')}</span></div>
      <div class="kpi"><div><div class="lab">Terlambat</div><div class="val">${r.Terlambat || 0}<small> × · ${r.menitTelat || 0} mnt</small></div></div><span class="ico bg-coral">${ic('clock')}</span></div>
      <div class="kpi"><div><div class="lab">Izin / Cuti / Sakit</div><div class="val">${(r.Izin || 0) + (r.Cuti || 0) + (r.Sakit || 0)}<small> hari</small></div></div><span class="ico bg-cream">${ic('umbrella')}</span></div>
      <div class="kpi"><div><div class="lab">Alpa</div><div class="val">${r.Alpa || 0}<small> hari</small></div></div><span class="ico bg-grey">${ic('ban')}</span></div>
    </div>
    <div class="grid g-4-8 mt20">
      <div class="card"><div class="card-h"><h3>${esc(fmt.periode(this.bulan))}</h3></div><div class="cal">${cal}</div>
        <div class="row wrap mt16 xs">${['Hadir', 'Terlambat', 'Di Luar Radius', 'Izin', 'Alpa'].map((s) => UI.st(s)).join('')}</div></div>
      <div class="card"><div class="card-h"><h3>Detail Harian</h3><span class="badge">${hari.length} hari</span></div>
        <div class="list">${d ? (hari.length ? hari.map((h) => `<div class="li click" data-act="hari" data-t="${h.tgl}"><span class="ib ${h.kode === 'Terlambat' || h.kode === 'Alpa' ? 'bg-coral' : /Izin|Cuti|Sakit/.test(h.kode) ? 'bg-cream' : h.kode === 'Di Luar Radius' ? 'bg-indigo' : h.kode === 'Hadir' ? 'bg-sage' : 'bg-grey'}"><b style="font-size:15px">${+h.tgl.slice(8)}</b></span>
          <div class="grow"><b>${esc(fmt.hari(h.tgl))}</b><div class="s">${h.masuk ? 'Masuk ' + fmt.jam(h.masuk.w) + ' · Pulang ' + fmt.jam(h.pulang && h.pulang.w) + ' · ' + esc(h.masuk.md) : esc(h.ket || '—')}${h.masuk && h.masuk.fl ? ' · <span class="t-coral">⚠ ' + esc(h.masuk.fl) + '</span>' : ''}</div></div>${UI.st(h.kode)}${h.masuk ? ic('route', 's18') : ''}</div>`).join('') : UI.kosong('Belum ada data bulan ini.', 'calendar-days')) : UI.skel(6)}</div></div>
    </div>`;
    if (Sesi.atasan()) this.isiPilih();
  },
  aksi: {
    bulan(el) { const h = Halaman.riwayat; h.bulan = el.value || fmt.bulanIni(); h.render(null); h.muat(); },
    pegawai(el) { const h = Halaman.riwayat; h.id = el.value; h.render(null); h.muat(); },
    hari(el) { const h = Halaman.riwayat, x = (h.data.hari || []).find((y) => y.tgl === el.dataset.t); if (!x) return; if (!x.masuk && !x.pulang) { UI.toast(fmt.tglPanjang(x.tgl) + ': ' + x.kode + (x.ket ? ' (' + x.ket + ')' : '')); return; } Riwayat.detailHari(x, h.id, h.data.pegawai.nama); },
    unduh() {
      const d = Halaman.riwayat.data; if (!d) return;
      unduhCsv(d.hari, [{ label: 'Tanggal', v: 'tgl' }, { label: 'Status', v: 'kode' }, { label: 'Masuk', v: (h) => h.masuk ? h.masuk.w : '' }, { label: 'Pulang', v: (h) => h.pulang ? h.pulang.w : '' }, { label: 'Mode', v: (h) => h.masuk ? h.masuk.md : '' },
        { label: 'Menit Terlambat', v: (h) => h.masuk ? h.masuk.mt : '' }, { label: 'Jarak (m)', v: (h) => h.masuk ? h.masuk.jr : '' }, { label: 'Anomali', v: (h) => h.masuk ? h.masuk.fl : '' }], 'riwayat_' + d.pegawai.id + '_' + Halaman.riwayat.bulan + '.csv');
    }
  }
};

// ============================================================ KUNJUNGAN KLIEN
Halaman.kunjungan = {
  judul: 'Kunjungan Klien', peran: SEMUA_PERAN,
  buka(el) {
    this.el = el; this.foto = null; this.scope = this.scope || 'saya';
    this.render(null);
    this.muat();
  },
  muat() { swr('kj_' + this.scope, 'kunjungan.list', { scope: this.scope }, (d) => this.render(d), { maxAge: 30 }).catch((e) => UI.toast(e.message, 'err')); },
  render(d) {
    const list = (d && d.kunjungan) || [];
    this.data = d;
    this.el.innerHTML = `
    <div class="ph"><div><h1>Kunjungan Klien</h1><p>Catat kunjungan lapangan: nama klien, foto lokasi dari kamera, catatan hasil, dan koordinat otomatis.</p></div>
      ${Sesi.atasan() ? '<div class="seg"><button class="' + (this.scope === 'saya' ? 'on' : '') + '" data-act="scope" data-s="saya">Saya</button><button class="' + (this.scope === 'tim' ? 'on' : '') + '" data-act="scope" data-s="tim">Tim</button></div>' : ''}</div>
    <div class="grid g-4-8">
      <form class="card" data-kirim="simpan" id="fKunj"><div class="card-h"><h3>Catat Kunjungan</h3><span class="badge indigo">${ic('briefcase', 's14')}Log</span></div>
        <div class="grid" style="gap:14px">
          <div class="field"><label>Nama Klien / Lokasi</label><input class="inp" name="namaKlien" placeholder="mis. PT Megatama Tech" required maxlength="120"></div>
          <div class="field"><label>Catatan Hasil</label><textarea class="inp" name="catatan" placeholder="Hasil pertemuan, tindak lanjut, dll." maxlength="1000"></textarea></div>
          <div class="field"><label>Foto Lokasi (kamera)</label><div class="drop" data-act="foto" id="kjFoto">${this.foto ? '<img src="' + this.foto + '" style="border-radius:12px;max-height:200px">' : '<div class="ci">' + ic('camera', 's22') + '</div>Ketuk untuk membuka kamera'}</div></div>
          <div class="info blue">${ic('map-pin', 's18')}<span id="kjGps">${Geo.last ? 'GPS siap (±' + Geo.last.acc + ' m)' : 'Lokasi diambil otomatis saat menyimpan.'}</span></div>
          <button class="btn primary lg block" type="submit">${ic('send', 's18')}Simpan Kunjungan</button>
        </div></form>
      <div class="card"><div class="card-h"><div><h3>${this.scope === 'tim' ? 'Kunjungan Tim' : 'Kunjungan Saya'}</h3><p>${d ? esc(fmt.tgl(d.dari)) + ' – ' + esc(fmt.tgl(d.sampai)) : ''}</p></div><span class="badge">${list.length} kunjungan</span></div>
        <div class="list">${d ? (list.length ? list.map((k) => `<div class="li"><span class="ib bg-indigo">${ic('briefcase')}</span><div class="grow"><b>${esc(k.klien)}</b><div class="s ellipsis">${this.scope === 'tim' ? esc(k.nama) + ' · ' : ''}${esc(fmt.tgl(k.tanggal))} ${esc(k.waktu)} · ${esc(k.catatan || k.alamat || '')}</div></div><button class="btn sm soft" data-act="lihat" data-id="${k.id}">${ic('map', 's14')}Peta</button></div>`).join('') : UI.kosong('Belum ada kunjungan bulan ini.', 'briefcase')) : UI.skel(5)}</div></div>
    </div>`;
  },
  aksi: {
    scope(el) { const h = Halaman.kunjungan; h.scope = el.dataset.s; h.render(null); h.muat(); },
    async foto() {
      const h = Halaman.kunjungan;
      if (!(await mintaPersetujuan())) return;
      Geo.satu().catch(() => { });
      const g = Geo.last, alamat = g ? await alamatDari(g.lat, g.lng) : '';
      const f = await Kamera.ambil({ arah: 'belakang', judul: 'Foto Lokasi Kunjungan', nama: (Sesi.me || {}).nama, label: 'Kunjungan', alamat, tombol: 'Gunakan Foto' });
      if (f) { h.foto = f; document.getElementById('kjFoto').innerHTML = '<img src="' + f + '" style="border-radius:12px;max-height:200px">'; }
    },
    simpan(form) {
      const h = Halaman.kunjungan, d = UI.isiForm(form);
      UI.sibuk(form.querySelector('[type=submit]'), async () => {
        if (!h.foto) throw new Error('Ambil foto lokasi terlebih dahulu.');
        const g = await Geo.satu({ maximumAge: 30000 });
        const r = await api('kunjungan.simpan', Object.assign(d, { lat: g.lat, lng: g.lng, acc: g.acc, foto: h.foto, alamat: await alamatDari(g.lat, g.lng) }));
        if (!r.success) throw new Error(r.message);
        UI.toast(r.message, 'ok'); h.foto = null; cacheHapus('kj_'); cacheHapus('dash');
        h.scope = 'saya'; h.render(null); h.muat();
      });
    },
    lihat(el) {
      const k = (Halaman.kunjungan.data.kunjungan || []).find((x) => x.id === el.dataset.id); if (!k) return;
      const m = UI.modal({ judul: k.klien, lebar: 'wide', isi: `<div class="grid g-8-4"><div class="map md" id="pk"></div><div><dl class="kv"><dt>Pegawai</dt><dd>${esc(k.nama)}</dd><dt>Waktu</dt><dd>${esc(fmt.tgl(k.tanggal))} ${esc(k.waktu)}</dd><dt>Alamat</dt><dd>${esc(k.alamat || '-')}</dd><dt>Koordinat</dt><dd>${k.lat.toFixed(6)}, ${k.lng.toFixed(6)}</dd><dt>Catatan</dt><dd>${esc(k.catatan || '-')}</dd></dl>${k.foto ? '<button class="btn soft mt12" id="kjF">' + ic('camera', 's16') + 'Lihat foto</button><div id="kjFB" class="mt12"></div>' : ''}</div></div>` });
      Peta.buat(m.$('#pk'), { pusat: [k.lat, k.lng], z: 16 }).then((p) => L.marker([k.lat, k.lng], { icon: L.divIcon({ className: '', html: '<div class="visit-pin">' + ic('briefcase', 's16') + '</div>', iconSize: [30, 30], iconAnchor: [15, 15] }) }).addTo(p)).catch(() => { });
      const b = m.$('#kjF'); if (b) b.onclick = () => UI.sibuk(b, async () => { const r = await api('absen.foto', { id: k.id, tanggal: k.tanggal, sumber: 'kunjungan' }); if (!r.success) throw new Error(r.message); m.$('#kjFB').innerHTML = '<img src="' + r.data.src + '" style="border-radius:14px">'; });
    }
  }
};

// ============================================================ PENGAJUAN
Halaman.pengajuan = {
  judul: 'Pengajuan Cuti & Lembur', peran: SEMUA_PERAN,
  buka(el, q) {
    this.el = el; this.tab = q.tab === 'tim' && Sesi.atasan() ? 'tim' : 'saya'; this.jenis = q.baru || this.jenis || 'Cuti'; this.form = !!q.baru || window.innerWidth >= 1100; this.lamp = null; this.filter = '';
    this.render(null);
    this.muat();
  },
  muat() { swr('pgj_' + this.tab, 'pengajuan.list', { scope: this.tab }, (d) => this.render(d), { maxAge: 20 }).catch((e) => UI.toast(e.message, 'err')); },
  render(d) {
    this.data = d;
    const s = (d && d.saya) || { sisaCuti: (Sesi.me || {}).sisaCuti || 0, jatahCuti: (Sesi.me || {}).jatahCuti || 12, lemburBulanIni: 0, menunggu: 0 };
    const list = ((d && d.pengajuan) || []).filter((p) => !this.filter || p.status === this.filter);
    const menunggu = ((d && d.pengajuan) || []).filter((p) => p.status === 'Menunggu').length;
    const persen = s.jatahCuti ? Math.min(100, s.sisaCuti / s.jatahCuti * 100) : 0;
    const ikJ = { Cuti: ['bg-cream', 'calendar-check'], Izin: ['bg-indigo', 'file-text'], Sakit: ['bg-coral', 'stethoscope'], Lembur: ['bg-indigo', 'clock'] };
    this.el.innerHTML = `
    <div class="grid ${this.form ? 'g-8-4' : ''}" style="align-items:start">
      <div>
        <div class="ph" style="margin-bottom:14px"><div><h1>Pengajuan Cuti &amp; Lembur ${menunggu ? '<span class="badge red tiny">' + menunggu + ' Menunggu</span>' : ''}</h1>
          ${Sesi.atasan() ? '<div class="seg mt12"><button class="' + (this.tab === 'saya' ? 'on' : '') + '" data-act="tab" data-t="saya">Pengajuan Saya</button><button class="' + (this.tab === 'tim' ? 'on' : '') + '" data-act="tab" data-t="tim">Persetujuan Tim</button></div>' : ''}</div>
          ${(Sesi.me || {}).darurat ? '' : '<button class="btn primary lg" data-act="baru">' + ic('plus', 's18') + 'Ajukan Baru</button>'}</div>
        ${this.tab === 'saya' ? `<div class="grid g2 keep2" style="gap:16px">
          <div class="card stat"><span class="ico bg-sage">${ic('calendar-check', 's26')}</span><div class="grow"><div class="lab">Sisa Cuti Tahunan</div><div class="val">${fmt.angka(s.sisaCuti)} Hari</div></div>${UI.donut([{ v: persen, c: '#8DBBA3' }, { v: 100 - persen, c: '#EDEFEF' }], { size: 54, stroke: 7 })}</div>
          <div class="card stat"><span class="ico bg-indigo">${ic('clock', 's26')}</span><div class="grow"><div class="lab">Lembur Disetujui (bulan ini)</div><div class="val">${fmt.angka(s.lemburBulanIni)} Jam</div></div><div class="mini-bars hide-m"><i style="height:30%"></i><i style="height:55%"></i><i style="height:40%"></i><i style="height:${Math.min(100, 20 + s.lemburBulanIni * 8)}%"></i></div></div>
        </div>` : ''}
        <div class="card mt20"><div class="card-h"><h3>${this.tab === 'tim' ? 'Pengajuan Tim' : 'Riwayat Pengajuan Saya'}</h3><div class="row"><select class="inp white pill" style="min-height:36px;padding:6px 14px" data-ubah="filter">${UI.pilihan(['Menunggu', 'Disetujui', 'Ditolak', 'Dibatalkan'], this.filter, 'Semua status')}</select><span class="small muted hide-m">${list.length} Pengajuan</span></div></div>
          <div class="grid" style="gap:12px">${d ? (list.length ? list.map((p) => { const x = ikJ[p.jenis] || ['bg-grey', 'file-text']; return `<div class="box"><div class="row top"><span class="ib ${x[0]}" style="width:50px;height:50px;border-radius:14px;display:grid;place-items:center">${ic(x[1])}</span>
            <div class="grow"><b style="font-size:16px">${this.tab === 'tim' ? esc(p.nama) + ' · ' : ''}${esc(p.jenis === 'Cuti' ? 'Cuti Tahunan' : p.jenis)} • ${p.mulai === p.selesai ? esc(fmt.tgl(p.mulai)) : esc(fmt.tgl(p.mulai)) + ' – ' + esc(fmt.tgl(p.selesai))} (${p.jenis === 'Lembur' ? fmt.angka(p.jamLembur) + ' Jam' : p.hari + ' Hari'})</b>
              <div class="muted mt8">${esc(p.alasan)}</div>
              <div class="row wrap mt8">${p.lampiran ? '<button class="btn sm soft" data-act="lampiran" data-id="' + p.id + '">' + ic('paperclip', 's14') + 'Lampiran</button>' : ''}${p.catatan ? '<span class="small muted">Catatan: ' + esc(p.catatan) + '</span>' : ''}${p.approver && p.status !== 'Menunggu' ? '<span class="xs muted">oleh ' + esc(p.approver) + ' · ' + esc(p.waktuKeputusan.slice(0, 16)) + '</span>' : ''}${this.tab === 'tim' && p.jenis !== 'Lembur' && p.status === 'Menunggu' ? '<span class="xs muted">Sisa cuti pegawai: ' + p.sisaCuti + ' hari</span>' : ''}</div></div>
            <div style="display:flex;flex-direction:column;gap:8px;align-items:flex-end">${UI.st(p.status)}
              ${this.tab === 'tim' && p.status === 'Menunggu' && p.idPegawai !== (Sesi.me || {}).id ? '<div class="row"><button class="btn sm coral" data-act="putus" data-k="Ditolak" data-id="' + p.id + '">Tolak</button><button class="btn sm deep" data-act="putus" data-k="Disetujui" data-id="' + p.id + '">Setujui</button></div>' : ''}
              ${this.tab === 'saya' && p.status === 'Menunggu' ? '<button class="btn sm soft danger-out" data-act="batal" data-id="' + p.id + '">Batalkan</button>' : ''}
              ${Sesi.admin() && p.status === 'Disetujui' && /Cuti|Izin|Sakit/.test(p.jenis) && this.tab === 'tim' ? '<button class="btn sm soft" data-href="#/dokumen?tab=buat&kode=CUTI&id=' + encodeURIComponent(p.idPegawai) + '&ref=' + encodeURIComponent(p.id) + '">' + ic('file-badge', 's14') + 'Surat Izin</button>' : ''}</div></div></div>`; }).join('') : UI.kosong(this.tab === 'tim' ? 'Tidak ada pengajuan tim.' : 'Belum ada pengajuan.', 'calendar-days')) : UI.skel(3, 'h120')}</div></div>
      </div>
      ${this.form ? this.htmlForm(s) : ''}
    </div>`;
  },
  htmlForm(s) {
    const j = this.jenis;
    return `<form class="card" data-kirim="kirim" id="fPgj" style="position:sticky;top:20px"><div class="card-h"><h3>Form Pengajuan Baru</h3><button type="button" class="btn icon sm soft" data-act="tutupForm" aria-label="Tutup">${ic('x', 's18')}</button></div>
      <div class="grid" style="gap:14px">
        <div class="field"><label>Jenis Pengajuan</label><div class="chips">${['Cuti', 'Izin', 'Sakit', 'Lembur'].map((x) => '<button type="button" class="chip ' + (j === x ? 'on' : '') + '" data-act="jenis" data-j="' + x + '">' + (x === 'Cuti' ? 'Cuti Tahunan' : x) + '</button>').join('')}</div></div>
        <div class="fgrid"><div class="field"><label>${j === 'Lembur' ? 'Tanggal Lembur' : 'Tanggal Mulai'}</label><input class="inp" type="date" name="mulai" required value="${j === 'Lembur' ? fmt.hariIni() : ''}"></div>
          ${j === 'Lembur' ? '<div class="field"><label>Jam Lembur</label><input class="inp" type="number" name="jamLembur" step="0.5" min="0.5" max="12" placeholder="Contoh: 2.5" required></div>' : '<div class="field"><label>Tanggal Selesai</label><input class="inp" type="date" name="selesai" required></div>'}</div>
        ${j === 'Cuti' ? '<div class="info">' + ic('info', 's18') + '<span>Sisa cuti tahunan Anda saat ini: <b>' + fmt.angka(s.sisaCuti) + ' hari</b>. Jumlah hari dihitung otomatis dari hari kerja.</span></div>' : j === 'Lembur' ? '<div class="help">Diisi khusus untuk pengajuan lembur (0,5–12 jam).</div>' : ''}
        <div class="field"><label>Alasan Pengajuan</label><textarea class="inp" name="alasan" required minlength="5" maxlength="1000" placeholder="Tuliskan alasan atau keperluan secara singkat…"></textarea></div>
        <div class="field"><label>Lampiran ${j === 'Sakit' ? '(surat dokter disarankan)' : '(opsional)'}</label><label class="drop ${this.lamp ? 'on' : ''}" id="dropL"><input type="file" hidden accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png" data-ubah="lampiran"><div class="ci">${ic('cloud-upload', 's22')}</div><b class="small" style="color:var(--ink)">${this.lamp ? esc(this.lamp.nama) : 'Tarik &amp; lepas file di sini atau klik untuk unggah'}</b><div class="small">Format PDF, JPG, PNG (Maks. 5 MB)</div></label></div>
        <div class="row"><button type="button" class="btn soft grow" data-act="tutupForm">Batal</button><button class="btn primary grow" type="submit">Kirim Pengajuan</button></div>
      </div></form>`;
  },
  aksi: {
    tab(el) { const h = Halaman.pengajuan; h.tab = el.dataset.t; h.render(null); h.muat(); },
    filter(el) { const h = Halaman.pengajuan; h.filter = el.value; h.render(h.data); },
    baru() { const h = Halaman.pengajuan; h.form = true; h.tab = 'saya'; h.render(h.data); h.muat(); setTimeout(() => { const f = document.getElementById('fPgj'); if (f) f.scrollIntoView({ behavior: 'smooth' }); }, 60); },
    tutupForm() { const h = Halaman.pengajuan; h.form = false; h.lamp = null; h.render(h.data); },
    jenis(el) { const h = Halaman.pengajuan; h.jenis = el.dataset.j; h.render(h.data); },
    async lampiran(el) {
      const h = Halaman.pengajuan;
      if (el.tagName === 'INPUT') {
        const f = el.files[0]; if (!f) return;
        if (f.size > 5 * 1024 * 1024 && !/^image\//.test(f.type)) return UI.toast('Lampiran maksimal 5 MB.', 'err');
        if (!/pdf|jpeg|jpg|png/i.test(f.type + f.name)) return UI.toast('Lampiran harus PDF, JPG, atau PNG.', 'err');
        const data = /^image\//.test(f.type) ? await kompresGambar(f, 1600, 0.8) : await bacaFileDataUrl(f);
        if (data.length * 0.75 > 5 * 1024 * 1024) return UI.toast('Lampiran maksimal 5 MB.', 'err');
        h.lamp = { nama: f.name, data }; const d = document.getElementById('dropL'); d.classList.add('on'); d.querySelector('b').textContent = f.name;
        return;
      }
      UI.sibuk(el, async () => { const r = await api('pengajuan.lampiran', { id: el.dataset.id }); if (!r.success) throw new Error(r.message); if (/^data:image/.test(r.data.src)) UI.modal({ judul: r.data.nama, lebar: 'wide', isi: '<img src="' + r.data.src + '" style="border-radius:14px;width:100%">' }); else unduhBlob(dataUrlKeBlob(r.data.src), r.data.nama); });
    },
    kirim(form) {
      const h = Halaman.pengajuan, d = UI.isiForm(form);
      UI.sibuk(form.querySelector('[type=submit]'), async () => {
        const r = await api('pengajuan.simpan', { jenis: h.jenis, mulai: d.mulai, selesai: d.selesai || d.mulai, jamLembur: d.jamLembur, alasan: d.alasan, lampiran: h.lamp });
        if (!r.success) throw new Error(r.message);
        UI.toast(r.message, 'ok'); h.lamp = null; h.form = window.innerWidth >= 1100; cacheHapus('pgj_');
        h.tab = 'saya'; h.render(null); h.muat();
      });
    },
    async batal(el) {
      if (!(await UI.konfirmasi('Batalkan pengajuan', 'Pengajuan ini akan dibatalkan.', 'Batalkan', 'coral'))) return;
      UI.sibuk(el, async () => { const r = await api('pengajuan.batal', { id: el.dataset.id }); if (!r.success) throw new Error(r.message); UI.toast(r.message, 'ok'); cacheHapus('pgj_'); Halaman.pengajuan.muat(); });
    },
    async putus(el) {
      const k = el.dataset.k, h = Halaman.pengajuan;
      const cat = await UI.tanya(k === 'Disetujui' ? 'Setujui pengajuan' : 'Tolak pengajuan', k === 'Disetujui' ? 'Catatan (opsional)' : 'Alasan penolakan', { area: true, tombol: k === 'Disetujui' ? 'Setujui' : 'Tolak', gaya: k === 'Disetujui' ? 'deep' : 'coral' });
      if (cat === null) return;
      const kartu = el.closest('.box');
      UI.sibuk(el, async () => {
        const r = await api('pengajuan.putus', { id: el.dataset.id, keputusan: k, catatan: cat });
        if (!r.success) throw new Error(r.message);
        UI.toast(r.message, 'ok');
        if (kartu) { const s = kartu.querySelector('.st'); if (s) s.outerHTML = UI.st(k); kartu.querySelectorAll('[data-act="putus"]').forEach((b) => b.remove()); }
        cacheHapus('pgj_'); cacheHapus('dash'); h.muat(); App.muatBoot();
      });
    }
  }
};

// ============================================================ AKUN SAYA
Halaman.akun = {
  judul: 'Akun Saya', peran: SEMUA_PERAN,
  buka(el) {
    const me = Sesi.me || {}, b = App.boot || {}, sh = b.shift;
    el.innerHTML = `
    <div class="ph"><div><h1>Akun Saya</h1><p>Profil, keamanan login, aplikasi di perangkat, dan privasi pelacakan.</p></div></div>
    <div class="grid g-4-8">
      <div class="card" style="text-align:center">${UI.avatar(me.nama, me.foto, 'xl')}<h2 style="margin:12px 0 2px">${esc(me.nama)}</h2><div class="muted">${esc(me.jabatan || '')} · ${esc(me.divisi || '')}</div>
        <div class="row wrap mt12" style="justify-content:center"><span class="badge indigo">${esc(me.peran)}</span>${me.statusKerja ? '<span class="badge">' + esc(me.statusKerja) + '</span>' : ''}</div>
        <dl class="kv mt20" style="text-align:left"><dt>ID Pegawai</dt><dd>${esc(me.id)}</dd><dt>Email</dt><dd>${esc(me.email)}</dd><dt>WhatsApp</dt><dd>${esc(me.noWa || '-')}</dd><dt>Shift</dt><dd>${sh ? esc(sh.nama) + ' (' + esc(sh.masuk) + '–' + esc(sh.pulang) + ')' : '-'}</dd><dt>Sisa cuti</dt><dd>${fmt.angka(me.sisaCuti)} / ${me.jatahCuti} hari</dd></dl></div>
      <div class="grid" style="gap:20px">
        <form class="card" data-kirim="sandi"><div class="card-h"><div><h3>${me.punyaSandi ? 'Ganti Kata Sandi' : 'Buat Kata Sandi'}</h3><p>${me.punyaSandi ? 'Sesi di perangkat lain akan diakhiri.' : 'Agar bisa masuk dengan email & sandi (selain Google).'}</p></div><span class="ico">${ic('key-round')}</span></div>
          <div class="fgrid">${me.punyaSandi ? '<div class="field full"><label>Sandi saat ini</label><input class="inp" type="password" name="lama" autocomplete="current-password" required></div>' : ''}
          <div class="field"><label>Sandi baru</label><input class="inp" type="password" name="baru" autocomplete="new-password" minlength="${me.darurat ? 12 : 8}" required></div><div class="field"><label>Ulangi sandi baru</label><input class="inp" type="password" name="ulang" autocomplete="new-password" required></div></div>
          <div class="help mt8">Minimal ${me.darurat ? 12 : 8} karakter, memuat huruf dan angka.</div><button class="btn primary mt12" type="submit">${ic('lock', 's18')}Simpan Sandi</button></form>
        <div class="card"><div class="card-h"><div><h3>Aplikasi &amp; Pelacakan</h3><p>Lokasi hanya dikirim antara Absen Masuk dan Absen Pulang.</p></div></div>
          <div class="list">
            <div class="li"><span class="ib bg-sage">${ic('smartphone')}</span><div class="grow"><b>Pasang di HP / Laptop</b><div class="s">Buka layar penuh seperti aplikasi, lebih stabil untuk pelacakan.</div></div><button class="btn sm primary" data-act="pasang">Pasang</button></div>
            <div class="li"><span class="ib bg-indigo">${ic('shield-check')}</span><div class="grow"><b>Persetujuan privasi</b><div class="s">${Track.setuju() ? 'Sudah disetujui' : 'Belum disetujui'}</div></div>${Track.setuju() ? '<span class="badge green">Aktif</span>' : '<button class="btn sm soft" data-act="setuju">Setujui</button>'}</div>
            <div class="li"><span class="ib bg-cream">${ic('sun')}</span><div class="grow"><b>Jaga layar tetap menyala</b><div class="s">Membantu pelacakan tidak terputus selama jam kerja.</div></div><label class="switch"><input type="checkbox" data-ubah="wake" ${Store.get('wake', false) ? 'checked' : ''}><span></span></label></div>
            <div class="li"><span class="ib bg-grey">${ic('gauge')}</span><div class="grow"><b>Diagnostik sensor</b><div class="s">Cek izin lokasi/kamera dan akurasi GPS.</div></div><button class="btn sm soft" data-act="diagnostik">Buka</button></div>
          </div></div>
        <div class="card"><div class="card-h"><h3>Sesi</h3></div><div class="row wrap"><button class="btn soft" data-act="keluar">${ic('log-out', 's18')}Keluar</button><button class="btn soft danger-out" data-act="keluarSemua">${ic('power', 's18')}Keluar dari semua perangkat</button></div>
          <p class="xs muted mt12">Lacak Kerja v${esc(b.v || '1.0.0')} · ${esc(((b.setelan || {}).NAMA_ORGANISASI) || '')}</p></div>
      </div>
    </div>`;
  },
  aksi: {
    sandi(form) {
      const d = UI.isiForm(form);
      if (d.baru !== d.ulang) return UI.toast('Ulangi sandi baru tidak sama.', 'err');
      UI.sibuk(form.querySelector('[type=submit]'), async () => {
        const r = await api('auth.gantiSandi', { lama: d.lama, baru: d.baru });
        if (!r.success) throw new Error(r.message);
        if (r.data && r.data.keluar) { UI.toast(r.message, 'ok'); setTimeout(() => App.sesiHabis('Silakan masuk dengan sandi baru.'), 1200); return; }
        if (r.data && r.data.token) Sesi.simpan(r.data.token, Object.assign(Sesi.me, { punyaSandi: true }));
        UI.toast(r.message, 'ok'); form.reset(); Halaman.akun.buka(document.getElementById('page'));
      });
    },
    async setuju() { if (await mintaPersetujuan()) { Track.sinkron(); Halaman.akun.buka(document.getElementById('page')); } },
    wake(el) { Store.set('wake', el.checked); Track.jagaLayar(el.checked); },
    keluarSemua() { App.keluar(true); }
  }
};
