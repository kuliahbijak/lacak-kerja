/* =====================================================================
   pages-tim.js — Live Map (supervisor/admin) & Laporan + Rekap siap payroll.
   ===================================================================== */
'use strict';

// ============================================================ LIVE MAP (F-14)
Halaman.livemap = {
  judul: 'Live Map', peran: ATASAN,
  buka(el) {
    this.el = el; this.pilih = null; this.filter = 'Semua'; this.cari = ''; this.lapis = Store.get('lapis', 'std'); this.auto = Store.get('auto_live', true); this.marker = {}; this.terakhir = 0;
    this.render(Store.get('c_live', { d: null }).d);
    this.muat();
    this.timer = setInterval(() => { if (this.auto && document.visibilityState === 'visible' && Date.now() - this.terakhir >= 60000) this.muat(); }, 15000);
  },
  keluar() { clearInterval(this.timer); this.peta = null; },
  muat(paksa) {
    this.terakhir = Date.now();
    return swr('live', 'peta.live', paksa ? { _fresh: true } : {}, (d) => this.render(d), { maxAge: 15, paksa }).catch((e) => UI.toast(e.message, 'err'));
  },
  render(d) {
    this.data = d;
    if (!this.el.querySelector('#petaLive')) this.kerangka();
    if (!d) return;
    const r = d.ring || {}, list = d.pegawai || [], aktif = list.filter((p) => p.aktif);
    document.getElementById('lvBadge').textContent = aktif.length + ' pegawai sedang bertugas';
    document.getElementById('lvKpi').innerHTML = `
      <div class="kpi"><div><div class="lab">Dalam Radius Kantor</div><div class="val">${r.dalamRadius || 0}<small> / ${aktif.length} orang</small></div><div class="note t-sage">${ic('circle-check', 's14')}${(d.lokasi || []).length} geofence aktif</div></div><span class="ico bg-sage">${ic('map-pin')}</span></div>
      <div class="kpi"><div><div class="lab">Kunjungan Klien (Luar)</div><div class="val">${r.kunjungan || 0}<small> kunjungan</small></div><div class="note t-indigo">${ic('car', 's14')}${r.dinasLuar || 0} dinas luar</div></div><span class="ico bg-indigo">${ic('briefcase')}</span></div>
      <div class="kpi"><div><div class="lab">Terlambat / Anomali</div><div class="val">${r.peringatan || 0}<small> peringatan</small></div><div class="note t-coral">${ic('triangle-alert', 's14')}perlu ditinjau</div></div><span class="ico bg-coral">${ic('triangle-alert')}</span></div>
      <div class="kpi"><div><div class="lab">Rata-rata Akurasi GPS</div><div class="val">${r.akurasi === null || r.akurasi === undefined ? '—' : fmt.angka(r.akurasi)}<small> meter</small></div><div class="note t-sage">${ic('satellite', 's14')}${r.akurasi && r.akurasi <= 20 ? 'Sinyal satelit prima' : r.akurasi ? 'Sinyal cukup' : 'Belum ada ping'}</div></div><span class="ico bg-indigo">${ic('signal')}</span></div>`;
    const kat = {}; list.forEach((p) => { const k = p.tipe || p.divisi || 'Lainnya'; kat[k] = (kat[k] || 0) + 1; });
    const chips = ['Semua'].concat(Object.keys(kat).sort((a, b) => kat[b] - kat[a]).slice(0, 4));
    document.getElementById('lvChips').innerHTML = chips.map((c) => '<button class="chip ' + (this.filter === c ? 'on deep' : '') + '" data-act="filter" data-f="' + esc(c) + '">' + esc(c) + ' (' + (c === 'Semua' ? list.length : kat[c]) + ')</button>').join('');
    this.daftar();
    this.gambar();
    const kantor = Math.max(0, (r.dalamRadius || 0)), kj = r.dinasLuar || 0, al = list.filter((p) => p.aktif && (p.anomali || p.status === 'Terlambat')).length, tot = Math.max(1, aktif.length);
    document.getElementById('lvDist').innerHTML = UI.donut([{ v: kantor, c: '#8DBBA3', label: 'Kantor' }, { v: Math.max(0, aktif.length - kantor - kj), c: '#E6D3AE', label: 'WFH/lainnya' }, { v: kj, c: '#4B4A88', label: 'Kunjungan' }], { size: 180, stroke: 24, tengah: String(aktif.length), sub: 'Pegawai Aktif' }) +
      `<div class="grid g3 mt16" style="gap:10px">${[[kantor, 'Kantor', '#8DBBA3'], [kj, 'Kunjungan', '#4B4A88'], [al, 'Alert', '#E8574A']].map((x) => '<div class="box" style="text-align:center;padding:12px"><i style="display:inline-block;width:8px;height:8px;border-radius:50%;background:' + x[2] + '"></i><div class="bold" style="font-size:18px">' + Math.round(x[0] / tot * 100) + '%</div><div class="xs muted bold">' + x[1].toUpperCase() + '</div></div>').join('')}</div>`;
    const ins = [];
    list.forEach((p) => {
      if (p.anomali) ins.push({ t: p.masuk, ik: ['bg-coral', 'triangle-alert'], j: 'Peringatan GPS • ' + p.nama, s: p.anomali, b: '<span class="badge soft-red tiny">Butuh klarifikasi</span>' });
      if (p.kunjungan) ins.push({ t: p.masuk, ik: ['bg-indigo', 'map-pin'], j: 'Kunjungan Klien • ' + p.kunjTerakhir, s: p.nama + ' (' + (p.jabatan || p.divisi) + ') · ' + p.kunjungan + ' kunjungan', b: '<span class="badge indigo tiny">Klien</span>' });
      if (p.masuk) ins.push({ t: p.masuk, ik: ['bg-sage', 'scan-face'], j: 'Verifikasi Selfie Kedatangan • ' + (p.lokasi || p.mode), s: p.nama + ' · ' + p.mode + (p.jarak !== null && p.jarak !== '' ? ' · ' + fmt.meter(p.jarak) + ' dari titik' : ''), b: p.status === 'Terlambat' ? '<span class="badge soft-red tiny">Terlambat ' + p.mt + 'm</span>' : '<span class="badge green tiny">Tervalidasi</span>' });
    });
    ins.sort((a, b) => String(b.t).localeCompare(String(a.t)));
    document.getElementById('lvIns').innerHTML = ins.length ? ins.slice(0, 8).map((x) => `<div class="tl-item"><span class="ib ${x.ik[0]}">${ic(x.ik[1])}</span><div class="grow" style="min-width:0"><b class="ellipsis" style="display:block">${esc(x.j)}</b><div class="small muted ellipsis">${esc(x.s)}</div></div>${x.b}<span class="small muted">${fmt.jam(x.t)}</span></div>`).join('') : UI.kosong('Belum ada sinyal hari ini.', 'radar');
    document.getElementById('lvWaktu').textContent = 'Data ' + (d.cached ? '(cache) ' : '') + 'pukul ' + String(d.waktu || '').slice(11, 16) + ' WIB · ping tiap ' + d.interval + ' menit';
  },
  kerangka() {
    this.el.innerHTML = `
    <div class="ph"><div><h1>Live Tracking Pegawai Lapangan</h1><div class="eyebrow mt8"><span class="badge red tiny"><span class="d"></span><span id="lvBadge">memuat…</span></span></div><p>Pantau sebaran koordinat, batas geofence kantor, dan rute telemetri tim secara langsung.</p></div>
      <div class="row wrap"><label class="badge" style="background:#fff;padding:8px 14px;cursor:pointer">${ic('refresh-cw', 's16')}<span class="small">Pembaruan<br><b>tiap 60 dtk</b></span><span class="switch" style="transform:scale(.8)"><input type="checkbox" data-ubah="auto" ${this.auto ? 'checked' : ''}><span></span></span></label>
        <button class="btn" data-act="lapis">${ic('layers', 's18')}Layer Peta</button>${Sesi.admin() ? '<button class="btn deep" data-nav="kelola">' + ic('sliders-horizontal', 's18') + 'Sesuaikan Geofence</button>' : ''}</div></div>
    <div class="grid g4 keep2" id="lvKpi">${UI.skel(4, 'h40')}</div>
    <div class="map-shell mt20"><div class="map" id="petaLive"></div>
      <div class="map-tools"><div class="seg" style="background:#fff;box-shadow:var(--sh-card)"><button class="${this.lapis === 'std' ? 'on' : ''}" data-act="lapis" data-l="std">Standard</button><button class="${this.lapis === 'sat' ? 'on' : ''}" data-act="lapis" data-l="sat">Satelit</button></div></div>
      <div class="map-legend hide-m"><span><i style="background:#8DBBA3"></i>Hadir di Radius</span><span><i style="background:#4B4A88"></i>Kunjungan/Luar Radius</span><span><i style="background:#E8574A"></i>Terlambat/Alert</span></div>
      <div class="map-panel"><div class="mp-h"><div class="row between"><div><b style="font-size:17px">Daftar Pegawai</b><div class="xs muted">GPS telemetri real-time</div></div><span class="badge green" id="lvLive">Live</span></div>
        <div class="search mt12" style="position:relative"><span style="position:absolute;left:14px;top:12px;color:var(--muted)">${ic('search', 's16')}</span><input class="inp pill" style="padding-left:38px;min-height:40px" placeholder="Cari nama atau tujuan klien…" data-ketik="cari"></div>
        <div class="chips mt12" id="lvChips"></div></div>
        <div class="mp-list list" id="lvList"></div>
        <div class="mp-f"><button class="btn deep block" data-act="rute">${ic('route', 's18')}Lihat Riwayat Rute Polyline</button><button class="btn block" data-act="csv">${ic('download', 's18')}Ekspor Log Ping GPS (.CSV)</button></div></div>
    </div>
    <div class="grid g-4-8 mt20">
      <div class="card"><div class="card-h"><div><h3>Distribusi Lokasi</h3><p>Status koordinat saat ini</p></div></div><div id="lvDist"><div class="sk h200"></div></div></div>
      <div class="card"><div class="card-h"><div><h3>Timeline Sinyal &amp; Insiden Terkini</h3><p>Verifikasi selfie, geofencing &amp; anomali</p></div><a href="#/laporan?tab=harian" class="small bold">Lihat Semua Log</a></div><div class="timeline" id="lvIns">${UI.skel(3)}</div>
        <div class="row between mt12 small muted"><span id="lvWaktu"></span><a href="#" data-act="segarkan" class="bold">${ic('refresh-cw', 's14')} Segarkan Data Log</a></div></div>
    </div>`;
    Peta.buat(document.getElementById('petaLive'), { z: 13 }).then((m) => { this.peta = m; Peta.lapis(m, this.lapis); this.lapisFence = Peta.geofence(m, (this.data || {}).lokasi || (App.boot || {}).lokasi); this.gambar(true); }).catch(() => { document.getElementById('petaLive').innerHTML = UI.kosong('Peta tidak dapat dimuat. Periksa koneksi internet.', 'map'); });
  },
  saring() {
    const q = this.cari.toLowerCase();
    return ((this.data || {}).pegawai || []).filter((p) => (this.filter === 'Semua' || (p.tipe || p.divisi || 'Lainnya') === this.filter) && (!q || (p.nama + ' ' + p.kunjTerakhir + ' ' + p.lokasi + ' ' + p.divisi).toLowerCase().includes(q)));
  },
  daftar() {
    const el = document.getElementById('lvList'); if (!el) return;
    const list = this.saring();
    el.innerHTML = list.length ? list.map((p) => `<div class="li click" data-act="pilih" data-id="${esc(p.id)}" style="${this.pilih === p.id ? 'background:var(--floating)' : ''}">
      <span class="avatar-dot ${kelasPin(p.status) || ''}">${UI.avatar(p.nama, p.foto, 'lg')}</span><div class="grow" style="min-width:0"><b class="ellipsis">${esc(p.nama)}</b><div class="s ellipsis ${p.anomali ? 't-coral' : ''}">${esc(p.divisi || p.jabatan)} • ${esc(p.anomali ? '⚠ ' + p.anomali : p.kunjTerakhir || p.lokasi || p.status)}</div></div>
      <div style="text-align:right" class="xs"><div class="${p.sumber === 'ping' ? 't-sage' : 'muted'} bold">${p.pos && p.pos.t ? fmt.relatif(p.pos.t) : p.masuk ? 'masuk ' + fmt.jam(p.masuk) : ''}</div><div class="muted">${p.aktif ? (p.pos && p.pos.acc ? '±' + Math.round(p.pos.acc) + 'm' : '') : esc(p.status)}</div></div></div>`).join('') : UI.kosong('Tidak ada pegawai.', 'users');
  },
  gambar(awal) {
    if (!this.peta || !this.data) return;
    const ada = {}, batas = [];
    this.saring().forEach((p) => {
      if (!p.pos || !p.pos.lat) return;
      ada[p.id] = 1;
      const ll = [p.pos.lat, p.pos.lng];
      batas.push(ll);
      const pop = `<b>${esc(p.nama)}</b><br>${esc(p.status)} · ${esc(p.mode || '')}<br>Masuk ${fmt.jam(p.masuk)}${p.pulang ? ' · Pulang ' + fmt.jam(p.pulang) : ''}<br>Ping terakhir: ${p.pos.t ? fmt.relatif(p.pos.t) : '—'} ${p.pos.acc ? '(±' + Math.round(p.pos.acc) + 'm)' : ''}${p.anomali ? '<br><span style="color:#E8574A">⚠ ' + esc(p.anomali) + '</span>' : ''}`;
      if (this.marker[p.id]) { this.marker[p.id].setLatLng(ll).setIcon(Peta.pinOrang(p)).setPopupContent(pop); }
      else this.marker[p.id] = L.marker(ll, { icon: Peta.pinOrang(p) }).addTo(this.peta).bindPopup(pop).on('click', () => { this.pilih = p.id; this.daftar(); });
    });
    Object.keys(this.marker).forEach((id) => { if (!ada[id]) { this.peta.removeLayer(this.marker[id]); delete this.marker[id]; } });
    if ((awal || !this.sudahFit) && batas.length) { this.peta.fitBounds(batas.concat(((this.data.lokasi) || []).map((l) => [l.lat, l.lng])), { padding: [40, 40], maxZoom: 15 }); this.sudahFit = true; }
    else if (!batas.length && awal && (this.data.lokasi || []).length) this.peta.setView([this.data.lokasi[0].lat, this.data.lokasi[0].lng], 14);
  },
  aksi: {
    auto(el) { Halaman.livemap.auto = el.checked; Store.set('auto_live', el.checked); UI.toast(el.checked ? 'Pembaruan otomatis aktif.' : 'Pembaruan otomatis dimatikan.'); },
    lapis(el) { const h = Halaman.livemap; h.lapis = el.dataset.l || (h.lapis === 'std' ? 'sat' : 'std'); Store.set('lapis', h.lapis); if (h.peta) Peta.lapis(h.peta, h.lapis); document.querySelectorAll('.map-tools [data-l]').forEach((b) => b.classList.toggle('on', b.dataset.l === h.lapis)); },
    filter(el) { const h = Halaman.livemap; h.filter = el.dataset.f; h.render(h.data); },
    cari(el) { const h = Halaman.livemap; h.cari = el.value; h.daftar(); h.gambar(); },
    pilih(el) {
      const h = Halaman.livemap; h.pilih = el.dataset.id; h.daftar();
      const mk = h.marker[h.pilih]; if (mk && h.peta) { h.peta.flyTo(mk.getLatLng(), 16, { duration: 0.6 }); mk.openPopup(); }
      else UI.toast('Belum ada posisi untuk pegawai ini.', 'warn');
    },
    rute() {
      const h = Halaman.livemap, p = ((h.data || {}).pegawai || []).find((x) => x.id === h.pilih);
      if (!p) return UI.toast('Pilih pegawai di daftar terlebih dahulu.', 'warn');
      Riwayat.detailHari({ tgl: fmt.hariIni(), masuk: p.masuk ? { w: p.masuk, md: p.mode, st: p.status, jr: p.jarak, acc: p.pos ? p.pos.acc : 0, fl: p.anomali } : null, pulang: p.pulang ? { w: p.pulang, md: p.mode, jr: '' } : null }, p.id, p.nama);
    },
    csv(el) {
      const h = Halaman.livemap, p = ((h.data || {}).pegawai || []).find((x) => x.id === h.pilih);
      if (!p) return UI.toast('Pilih pegawai di daftar terlebih dahulu.', 'warn');
      UI.sibuk(el, async () => { const r = await api('rute.hari', { tanggal: fmt.hariIni(), idPegawai: p.id }); if (!r.success) throw new Error(r.message); if (!r.data.ping.length) throw new Error('Belum ada ping hari ini.'); unduhCsv(r.data.ping.map((x) => ({ w: x[3], lat: x[0], lng: x[1], acc: x[2] })), [{ label: 'Waktu', v: 'w' }, { label: 'Latitude', v: 'lat' }, { label: 'Longitude', v: 'lng' }, { label: 'Akurasi_m', v: 'acc' }], 'ping_' + p.id + '_' + fmt.hariIni() + '.csv'); });
    },
    segarkan(el, e) { e && e.preventDefault(); Halaman.livemap.muat(true); }
  }
};

// ============================================================ LAPORAN & REKAP (F-21 … F-24)
Halaman.laporan = {
  judul: 'Laporan & Rekap', peran: ATASAN,
  buka(el, q) {
    this.el = el; this.tab = q.tab === 'harian' ? 'harian' : 'rekap'; this.periode = this.periode || fmt.bulanIni(); this.divisi = ''; this.cari = ''; this.hal = 1;
    this.f = this.f || { dari: fmt.hariIni().slice(0, 8) + '01', sampai: fmt.hariIni(), divisi: '', idPegawai: '', status: '', mode: '', cari: '' }; this.halD = 1;
    this.tab === 'rekap' ? this.muatRekap() : this.muatHarian();
  },
  kepala() {
    return `<div class="ph"><div><div class="eyebrow"><span class="badge red tiny">Periode ${esc(fmt.periode(this.periode).replace(/(\w{3})\w*/, '$1'))}</span><span class="small muted"><span class="badge" style="padding:2px 6px"><span class="d" style="color:var(--sage)"></span></span>Terintegrasi Google Sheets</span></div>
      <h1>Laporan &amp; Rekapitulasi Presensi</h1><p>Rekapitulasi otomatis berbasis Google Sheets, siap ekspor untuk kalkulasi payroll &amp; tunjangan.</p></div>
      <div class="row wrap"><button class="btn" data-act="excel">${ic('file-spreadsheet', 's18')}Unduh Excel / CSV</button><button class="btn primary" data-act="pdf">${ic('download', 's18')}Unduh PDF Siap Payroll</button></div></div>
      <div class="seg mb12"><button class="${this.tab === 'rekap' ? 'on' : ''}" data-act="tab" data-t="rekap">Rekap Bulanan</button><button class="${this.tab === 'harian' ? 'on' : ''}" data-act="tab" data-t="harian">Data Harian &amp; Grafik</button></div>`;
  },
  // ---------------- rekap bulanan
  muatRekap(paksa) {
    this.renderRekap(Store.get('c_rkp_' + this.periode, { d: null }).d);
    swr('rkp_' + this.periode, 'laporan.rekap', { periode: this.periode, _fresh: paksa ? 1 : undefined }, (d) => this.renderRekap(d), { maxAge: 60, paksa }).catch((e) => UI.toast(e.message, 'err'));
  },
  renderRekap(d) {
    this.rkp = d;
    const m = (d && d.metrik) || {}, pay = (d && d.payroll) || {}, jam = (d && d.jam) || {}, ic2 = (d && d.ic) || {};
    const q = this.cari.toLowerCase();
    const rows = ((d && d.rekap) || []).filter((r) => (!this.divisi || r.divisi === this.divisi) && (!q || (r.nama + ' ' + r.id).toLowerCase().includes(q)));
    const per = 10, hal = Math.min(this.hal, Math.max(1, Math.ceil(rows.length / per)));
    const totJam = (jam.reguler || 0) + (jam.dinasLuar || 0) + (jam.lembur || 0);
    this.el.innerHTML = this.kepala() + `
    <div class="card" style="padding:14px"><div class="row wrap">
      <input class="inp white pill" type="month" value="${this.periode}" data-ubah="periode" style="width:180px" aria-label="Periode">
      <select class="inp white pill" data-ubah="divisi" style="width:auto;min-width:200px">${UI.pilihan((d && d.divisi) || [], this.divisi, 'Semua Divisi')}</select>
      <input class="inp white pill grow" placeholder="Filter nama atau ID pegawai…" value="${esc(this.cari)}" data-ketik="cari" style="min-width:180px">
      <button class="btn icon soft" data-act="segarkan" aria-label="Segarkan">${ic('refresh-cw', 's18')}</button></div></div>
    <div class="grid g4 keep2 mt20">
      <div class="metric c-sage"><div class="lab">Metrik 01 ${ic('badge-check', 's18')}</div><div class="big">${d ? fmt.angka(m.persen) + '%' : '…'}</div><div class="cap">Rata-rata Kehadiran</div><span class="chip">${ic('activity', 's14')} On-time ${fmt.angka(m.ontime || 0)}%</span></div>
      <div class="metric c-coral"><div class="lab">Metrik 02 ${ic('clock', 's18')}</div><div class="big">${fmt.angka(m.menitTelat || 0, 0)} <small>Mnt</small></div><div class="cap">Total Keterlambatan</div><span class="chip">${ic('triangle-alert', 's14')} ${m.terlambat || 0} insiden bulan ini</span></div>
      <div class="metric c-cream" style="color:var(--ink)"><div class="lab">Metrik 03 ${ic('calendar-days', 's18')}</div><div class="big">${m.izinCuti || 0}</div><div class="cap">Izin &amp; Cuti Karyawan (hari)</div><span class="chip" style="background:rgba(255,255,255,.5)">${ic('list-checks', 's14')} ${ic2.disetujui || 0} Disetujui, ${ic2.menunggu || 0} Menunggu</span></div>
      <div class="metric c-indigo"><div class="lab">Metrik 04 ${ic('map-pin', 's18')}</div><div class="big">${m.kunjungan || 0}</div><div class="cap">Kunjungan Klien Valid</div><span class="chip">${ic('satellite', 's14')} Terverifikasi GPS &amp; Foto</span></div>
    </div>
    <div class="grid g-4-8 mt20">
      <div class="card"><div class="card-h"><div><h3>Rasio Komposisi Jam</h3><p>Total ${fmt.angka(totJam, 0)} jam operasional tercatat</p></div></div>
        ${UI.donut([{ v: jam.reguler, c: '#8DBBA3', label: 'Jam Reguler' }, { v: jam.dinasLuar, c: '#4B4A88', label: 'Dinas Luar' }, { v: jam.lembur, c: '#E6D3AE', label: 'Lembur' }, { v: (jam.telatMenit || 0) / 60, c: '#E8574A', label: 'Telat' }], { size: 190, stroke: 26, tengah: fmt.angka(m.ontime || 0) + '%', sub: 'On-Time Index' })}
        <div class="grid g2 mt16" style="gap:10px">${[['Jam Reguler', fmt.angka(jam.reguler, 0) + ' Jam', '#8DBBA3'], ['Dinas Luar', fmt.angka(jam.dinasLuar, 0) + ' Jam', '#4B4A88'], ['Lembur Valid', fmt.angka(jam.lembur) + ' Jam', '#E6D3AE'], ['Potongan Telat', fmt.angka(jam.telatMenit, 0) + ' Mnt', '#E8574A']].map((x) => '<div class="box" style="padding:10px 12px"><div class="xs muted row gap4"><i style="width:9px;height:9px;border-radius:50%;background:' + x[2] + ';display:inline-block"></i>' + x[0] + '</div><b>' + x[1] + '</b></div>').join('')}</div></div>
      <div class="card"><div class="card-h"><div><h3>Status Verifikasi Payroll Bulanan</h3><p>${m.pegawai || 0} pegawai · ${esc(d ? fmt.tgl(d.dari) + ' – ' + fmt.tgl(d.sampai) : '')}</p></div><span class="badge green"><span class="d"></span>Formula payroll aktif</span></div>
        <div class="grid g3" style="gap:14px">
          <div class="box"><div class="row between small muted">Tunjangan Kehadiran ${ic('wallet', 's18')}</div><div style="font-size:24px;font-weight:800" class="mt8">${fmt.rpRingkas(pay.tunjanganKehadiran)}</div><div class="progress mt8"><i style="width:${m.pegawai ? Math.round((pay.penerimaPenuh || 0) / m.pegawai * 100) : 0}%"></i></div><div class="xs muted mt8">${m.pegawai ? Math.round((pay.penerimaPenuh || 0) / m.pegawai * 100) : 0}% staf hadir penuh tanpa telat</div></div>
          <div class="box"><div class="row between small muted">Total Lembur Disetujui ${ic('clock', 's18')}</div><div style="font-size:24px;font-weight:800" class="mt8">${fmt.angka(m.lembur)} Jam</div><div class="progress mt8"><i style="width:100%;background:var(--indigo)"></i></div><div class="xs muted mt8">≈ ${fmt.rpRingkas(pay.lemburRp)} · tervalidasi atasan</div></div>
          <div class="box"><div class="row between small muted">Potongan Keterlambatan ${ic('receipt', 's18')}</div><div style="font-size:24px;font-weight:800" class="mt8 t-coral" style="white-space:nowrap">–&nbsp;${fmt.rpRingkas(pay.potonganTelat)}</div><div class="progress mt8"><i style="width:100%;background:var(--coral)"></i></div><div class="xs muted mt8">Sesuai tarif potongan per menit</div></div>
        </div>
        <div class="box mt16 row wrap between" style="background:var(--floating)"><div class="row"><span class="ib bg-sage" style="width:40px;height:40px;border-radius:12px;display:grid;place-items:center">${ic('refresh-cw', 's18')}</span><div><b>Google Sheets Auto-Sync Enabled</b><div class="xs muted">Sheet: Rekap_Bulanan · dibangun otomatis tiap awal bulan</div></div></div>
          ${Sesi.admin() ? '<div class="row"><button class="btn sm soft" data-act="bangun">' + ic('database', 's14') + 'Bangun Rekap_Bulanan</button>' + (d && d.sheetUrl ? '<a class="btn sm" href="' + esc(d.sheetUrl) + '" target="_blank" rel="noopener">' + ic('external-link', 's14') + 'Buka Spreadsheet Master</a>' : '') + '</div>' : ''}</div>
      </div>
    </div>
    <div class="card mt20"><div class="card-h"><div class="row"><span class="ib bg-sage" style="width:44px;height:44px;border-radius:12px;display:grid;place-items:center">${ic('clipboard-list')}</span><div><h3>Rekapitulasi Individual Karyawan</h3><p>Data absensi ${rows.length} staf terverifikasi selfie &amp; geolokasi</p></div></div></div>
      <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Pegawai &amp; ID</th><th>Divisi</th><th class="num">Hadir</th><th>Terlambat</th><th class="num">Izin / Cuti</th><th class="num">Alpa</th><th class="num">Lembur</th><th class="num">Sisa Cuti</th><th></th></tr></thead><tbody>
      ${d ? (rows.length ? rows.slice((hal - 1) * per, hal * per).map((r) => `<tr><td><div class="row">${UI.avatar(r.nama, r.foto)}<div style="min-width:0"><b class="ellipsis" style="display:block;max-width:170px">${esc(r.nama)}</b><span class="xs muted">${esc(r.id)}${r.statusKerja ? ' • ' + esc(r.statusKerja) : ''}</span></div></div></td>
        <td><span class="badge ${r.divisi ? 'indigo' : ''}">${esc(r.divisi || '-')}</span></td><td class="num"><b>${r.hadir}</b><span class="muted">/${r.hariKerja}</span></td>
        <td>${r.menitTelat ? '<span class="st Terlambat">' + r.menitTelat + ' Menit</span>' : '<span class="st Hadir">0 Menit</span>'}</td><td class="num">${r.izin + r.sakit + r.cuti} Hari</td><td class="num ${r.alpa ? 't-coral bold' : ''}">${r.alpa}</td>
        <td class="num">${r.lembur ? ic('timer', 's14') + ' ' + fmt.angka(r.lembur) + ' Jam' : '0 Jam'}</td><td class="num">${fmt.angka(r.sisaCuti)} Hari</td>
        <td><div class="row" style="justify-content:flex-end"><button class="btn sm soft" data-href="#/riwayat?id=${encodeURIComponent(r.id)}&bulan=${this.periode}">Lihat Detail</button>${Sesi.admin() ? '<button class="btn sm soft" data-href="#/dokumen?tab=buat&kode=SLIP&id=' + encodeURIComponent(r.id) + '&periode=' + this.periode + '" title="Buat slip gaji">' + ic('receipt', 's14') + '</button>' : ''}</div></td></tr>`).join('') : '<tr><td colspan="9">' + UI.kosong('Tidak ada data.', 'users') + '</td></tr>') : '<tr><td colspan="9">' + UI.skel(5) + '</td></tr>'}
      </tbody></table></div>
      ${UI.pager(rows.length, hal, per, 'halR')}
      <div class="xs muted mt8"><span class="badge green tiny"><span class="d"></span>Sinkron</span> Data dihitung langsung dari sheet Absensi, Pengajuan &amp; Kunjungan.</div></div>`;
  },
  // ---------------- data harian
  muatHarian() {
    this.renderHarian(null);
    api('laporan.data', Object.assign({}, this.f, { halaman: this.halD, per: 25 })).then((r) => { if (!r.success) throw new Error(r.message); this.renderHarian(r.data); }).catch((e) => { UI.toast(e.message, 'err'); });
  },
  renderHarian(d) {
    this.hr = d;
    const f = this.f, o = (d && d.opsi) || { divisi: [], pegawai: [] };
    const tren = ((d && d.tren) || []).map((t) => ({ label: fmt.tgl(t.tgl).replace(/ \d{4}$/, ''), nilai: [t.hadir - t.terlambat, t.terlambat, t.izin, t.alpa] }));
    const komp = (d && d.komposisi) || {}, rank = (d && d.peringkat) || [], maksR = Math.max(1, ...rank.map((x) => x.menit));
    this.el.innerHTML = this.kepala() + `
    <form class="card" style="padding:14px" data-kirim="filterH"><div class="row wrap">
      <input class="inp white pill" type="date" name="dari" value="${f.dari}" style="width:160px" aria-label="Dari"><span class="muted">s.d.</span><input class="inp white pill" type="date" name="sampai" value="${f.sampai}" style="width:160px" aria-label="Sampai">
      <select class="inp white pill" name="divisi" style="width:auto">${UI.pilihan(o.divisi, f.divisi, 'Semua divisi')}</select>
      <select class="inp white pill" name="idPegawai" style="width:auto;max-width:220px">${UI.pilihan(o.pegawai.map((p) => ({ v: p.id, l: p.nama })), f.idPegawai, 'Semua pegawai')}</select>
      <select class="inp white pill" name="status" style="width:auto">${UI.pilihan(['Hadir', 'Terlambat', 'Di Luar Radius', 'Izin', 'Cuti', 'Sakit', 'Alpa', 'Belum Absen'], f.status, 'Semua status')}</select>
      <select class="inp white pill" name="mode" style="width:auto">${UI.pilihan(['WFO', 'WFH', 'Dinas Luar'], f.mode, 'Semua mode')}</select>
      <input class="inp white pill grow" name="cari" value="${esc(f.cari)}" placeholder="Cari nama/ID…" style="min-width:140px"><button class="btn primary" type="submit">${ic('filter', 's18')}Terapkan</button></div></form>
    <div class="grid g-8-4 mt20">
      <div class="card"><div class="card-h"><div><h3>Tren Kehadiran Harian</h3><p>${d ? fmt.tgl(d.dari) + ' – ' + fmt.tgl(d.sampai) : ''}</p></div><div class="row wrap xs">${[['Tepat', '#8DBBA3'], ['Terlambat', '#E8574A'], ['Izin/Cuti', '#E6D3AE'], ['Alpa', '#9E9E9E']].map((x) => '<span class="row gap4"><i style="width:9px;height:9px;border-radius:3px;background:' + x[1] + ';display:inline-block"></i>' + x[0] + '</span>').join('')}</div></div>
        ${d ? UI.bars(tren, ['#8DBBA3', '#E8574A', '#E6D3AE', '#9E9E9E'], ['Tepat', 'Terlambat', 'Izin/Cuti', 'Alpa']) : '<div class="sk h200"></div>'}</div>
      <div class="card"><div class="card-h"><h3>Komposisi Status</h3></div>${d ? UI.donut(Object.keys(komp).map((k) => ({ v: komp[k], c: WARNA[k] || '#C5CAD0', label: k })), { size: 170, stroke: 24, tengah: String(Object.values(komp).reduce((a, b) => a + b, 0)), sub: 'hari-orang' }) + '<div class="row wrap mt12 xs">' + Object.keys(komp).map((k) => UI.st(k, k + ' ' + komp[k])).join('') + '</div>' : '<div class="sk h200"></div>'}</div>
    </div>
    <div class="grid g-4-8 mt20">
      <div class="card"><div class="card-h"><h3>Peringkat Keterlambatan per Divisi</h3></div><div class="rank">${rank.length ? rank.map((x) => '<div class="rr"><span class="ellipsis bold">' + esc(x.divisi) + '</span><div class="track"><i style="width:' + Math.round(x.menit / maksR * 100) + '%"></i></div><span class="small muted">' + x.menit + ' mnt · ' + x.insiden + '×</span></div>').join('') : UI.kosong(d ? 'Tidak ada keterlambatan.' : 'Memuat…', 'clock')}</div></div>
      <div class="card"><div class="card-h"><div><h3>Data Absensi</h3><p>${d ? fmt.angka(d.total, 0) + ' baris hari-pegawai' : ''}</p></div></div>
        <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Tanggal</th><th>Pegawai</th><th>Status</th><th>Mode</th><th>Masuk</th><th>Pulang</th><th class="num">Telat</th><th>Lokasi · Jarak</th><th>Anomali</th></tr></thead><tbody>
        ${d ? (d.rows.length ? d.rows.map((x) => `<tr><td class="mono">${esc(fmt.tgl(x.tgl))}</td><td><b>${esc(x.nama)}</b><div class="xs muted">${esc(x.divisi)}</div></td><td>${UI.st(x.status)}</td><td>${esc(x.mode || '-')}</td><td class="mono">${x.idMasuk ? '<a href="#" data-act="foto" data-id="' + x.idMasuk + '" data-t="' + x.tgl + '">' + fmt.jam(x.masuk) + '</a>' : '-'}</td><td class="mono">${x.idPulang ? '<a href="#" data-act="foto" data-id="' + x.idPulang + '" data-t="' + x.tgl + '">' + fmt.jam(x.pulang) + '</a>' : '-'}</td><td class="num ${x.telat ? 't-coral' : ''}">${x.telat || '-'}</td><td class="small">${esc(x.lokasi || '-')}${x.jarak !== '' && x.jarak !== null ? ' · ' + fmt.meter(x.jarak) : ''}</td><td class="small t-coral">${esc(x.anomali || '')}</td></tr>`).join('') : '<tr><td colspan="9">' + UI.kosong('Tidak ada data sesuai filter.', 'filter') + '</td></tr>') : '<tr><td colspan="9">' + UI.skel(6) + '</td></tr>'}
        </tbody></table></div>${d ? UI.pager(d.total, d.halaman, d.per, 'halD') : ''}</div>
    </div>`;
  },
  async ambilSemuaHarian() { const r = await api('laporan.data', Object.assign({}, this.f, { semua: true })); if (!r.success) throw new Error(r.message); return r.data.rows; },
  kolomRekap() {
    return [{ label: 'ID Pegawai', v: 'id', w: 14 }, { label: 'Nama', v: 'nama', w: 26 }, { label: 'Divisi', v: 'divisi', w: 16 }, { label: 'Jabatan', v: 'jabatan', w: 18 }, { label: 'Hari Kerja', v: 'hariKerja', w: 10 }, { label: 'Hadir', v: 'hadir', w: 8 },
      { label: 'Terlambat (x)', v: 'terlambat', w: 12 }, { label: 'Menit Terlambat', v: 'menitTelat', w: 14 }, { label: 'Izin', v: 'izin', w: 7 }, { label: 'Sakit', v: 'sakit', w: 7 }, { label: 'Cuti', v: 'cuti', w: 7 }, { label: 'Alpa', v: 'alpa', w: 7 },
      { label: 'WFO', v: 'wfo', w: 7 }, { label: 'WFH', v: 'wfh', w: 7 }, { label: 'Dinas Luar', v: 'dinasLuar', w: 10 }, { label: 'Lembur (jam)', v: 'lembur', w: 12 }, { label: 'Kunjungan', v: 'kunjungan', w: 10 }, { label: 'Sisa Cuti', v: 'sisaCuti', w: 10 }, { label: 'Kehadiran %', v: 'persen', w: 12 }];
  },
  kolomHarian() {
    return [{ label: 'Tanggal', v: 'tgl', w: 12 }, { label: 'ID', v: 'id', w: 14 }, { label: 'Nama', v: 'nama', w: 24 }, { label: 'Divisi', v: 'divisi', w: 14 }, { label: 'Status', v: 'status', w: 14 }, { label: 'Mode', v: 'mode', w: 10 },
      { label: 'Masuk', v: 'masuk', w: 10 }, { label: 'Pulang', v: 'pulang', w: 10 }, { label: 'Menit Telat', v: 'telat', w: 11 }, { label: 'Lokasi', v: 'lokasi', w: 18 }, { label: 'Jarak (m)', v: 'jarak', w: 10 }, { label: 'Akurasi (m)', v: 'akurasi', w: 11 }, { label: 'Anomali', v: 'anomali', w: 30 }, { label: 'Alamat', v: 'alamat', w: 30 }];
  },
  aksi: {
    tab(el) { const h = Halaman.laporan; h.tab = el.dataset.t; h.tab === 'rekap' ? h.muatRekap() : h.muatHarian(); },
    periode(el) { const h = Halaman.laporan; h.periode = el.value || fmt.bulanIni(); h.hal = 1; h.muatRekap(); },
    divisi(el) { const h = Halaman.laporan; h.divisi = el.value; h.hal = 1; h.renderRekap(h.rkp); },
    cari(el) { const h = Halaman.laporan; h.cari = el.value; h.hal = 1; h.renderRekap(h.rkp); const i = h.el.querySelector('[data-ketik="cari"]'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } },
    halR(el) { const h = Halaman.laporan; h.hal = +el.dataset.hal; h.renderRekap(h.rkp); },
    halD(el) { const h = Halaman.laporan; h.halD = +el.dataset.hal; h.muatHarian(); },
    segarkan(el) { UI.sibuk(el, async () => Halaman.laporan.muatRekap(true)); },
    filterH(form) { const h = Halaman.laporan; Object.assign(h.f, UI.isiForm(form)); h.halD = 1; h.muatHarian(); },
    foto(el) { UI.sibuk(null, async () => { const r = await api('absen.foto', { id: el.dataset.id, tanggal: el.dataset.t }); if (!r.success) throw new Error(r.message); UI.modal({ judul: 'Selfie ' + fmt.tgl(el.dataset.t), isi: '<img src="' + r.data.src + '" style="border-radius:16px;width:100%">' }); }); },
    bangun(el) { UI.sibuk(el, async () => { const r = await api('rekap.bangun', { periode: Halaman.laporan.periode }); if (!r.success) throw new Error(r.message); UI.toast(r.message, 'ok'); }); },
    excel(el) {
      const h = Halaman.laporan;
      const m = UI.modal({ judul: 'Unduh Data', isi: '<p class="muted" style="margin-top:0">Pilih data dan format.</p><div class="grid g2"><button class="btn block" data-x="rx">' + ic('file-spreadsheet', 's18') + 'Rekap ' + esc(fmt.periode(h.periode)) + ' (.xlsx)</button><button class="btn block" data-x="rc">' + ic('file-text', 's18') + 'Rekap (.csv)</button><button class="btn block" data-x="hx">' + ic('file-spreadsheet', 's18') + 'Data harian (.xlsx)</button><button class="btn block" data-x="hc">' + ic('file-text', 's18') + 'Data harian (.csv)</button></div><p class="xs muted">Data harian mengikuti filter di tab Data Harian (' + fmt.tgl(h.f.dari) + ' – ' + fmt.tgl(h.f.sampai) + ').</p>' });
      m.$$('[data-x]').forEach((b) => (b.onclick = () => UI.sibuk(b, async () => {
        const x = b.dataset.x;
        if (x[0] === 'r') {
          const d = h.rkp || (await api('laporan.rekap', { periode: h.periode })).data; if (!d) throw new Error('Data rekap belum tersedia.');
          if (x === 'rx') await unduhXlsx([{ nama: 'Rekap ' + h.periode, kolom: h.kolomRekap(), rows: d.rekap }], 'Rekap_Presensi_' + h.periode + '.xlsx'); else unduhCsv(d.rekap, h.kolomRekap(), 'Rekap_Presensi_' + h.periode + '.csv');
        } else {
          const rows = await h.ambilSemuaHarian();
          if (x === 'hx') await unduhXlsx([{ nama: 'Data Harian', kolom: h.kolomHarian(), rows }], 'Absensi_' + h.f.dari + '_' + h.f.sampai + '.xlsx'); else unduhCsv(rows, h.kolomHarian(), 'Absensi_' + h.f.dari + '_' + h.f.sampai + '.csv');
        }
        m.tutup(); UI.toast('Berkas diunduh.', 'ok');
      })));
    },
    pdf(el) {
      const h = Halaman.laporan;
      UI.sibuk(el, async () => {
        const d = h.rkp || (await api('laporan.rekap', { periode: h.periode })).data; if (!d) throw new Error('Data rekap belum tersedia.');
        await LIB.pdf();
        const doc = new window.jspdf.jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' });
        const org = ((App.boot || {}).setelan || {}).NAMA_ORGANISASI || '';
        doc.setFillColor(141, 187, 163); doc.rect(0, 0, 842, 64, 'F');
        doc.setTextColor(255); doc.setFontSize(17); doc.setFont('helvetica', 'bold'); doc.text('Rekapitulasi Presensi Siap Payroll — ' + fmt.periode(h.periode), 36, 30);
        doc.setFontSize(10); doc.setFont('helvetica', 'normal'); doc.text(org + ' · ' + fmt.tgl(d.dari) + ' s.d. ' + fmt.tgl(d.sampai) + ' · Dicetak ' + new Date().toLocaleString('id-ID'), 36, 48);
        doc.setTextColor(58, 43, 43);
        const m = d.metrik;
        doc.setFontSize(10); doc.text('Rata-rata kehadiran: ' + fmt.angka(m.persen) + '%   ·   Total keterlambatan: ' + m.menitTelat + ' menit (' + m.terlambat + ' insiden)   ·   Izin/cuti: ' + m.izinCuti + ' hari   ·   Lembur: ' + fmt.angka(m.lembur) + ' jam   ·   Potongan telat: ' + fmt.rp(d.payroll.potonganTelat), 36, 84);
        doc.autoTable({ startY: 96, head: [['ID', 'Nama', 'Divisi', 'Hari Kerja', 'Hadir', 'Telat (x)', 'Telat (mnt)', 'Izin', 'Sakit', 'Cuti', 'Alpa', 'Dinas Luar', 'Lembur (jam)', 'Sisa Cuti', '%']],
          body: d.rekap.map((r) => [r.id, r.nama, r.divisi, r.hariKerja, r.hadir, r.terlambat, r.menitTelat, r.izin, r.sakit, r.cuti, r.alpa, r.dinasLuar, fmt.angka(r.lembur), fmt.angka(r.sisaCuti), fmt.angka(r.persen)]),
          styles: { fontSize: 8.5, cellPadding: 4 }, headStyles: { fillColor: [107, 119, 133] }, alternateRowStyles: { fillColor: [246, 246, 245] }, margin: { left: 36, right: 36 } });
        const y = doc.lastAutoTable.finalY + 30;
        doc.setFontSize(10); doc.text('Mengetahui,', 640, y); doc.text('HRD / Payroll', 640, y + 60);
        doc.save('Rekap_Payroll_' + h.periode + '.pdf');
      });
    }
  }
};
