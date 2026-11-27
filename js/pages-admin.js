/* =====================================================================
   pages-admin.js — Kelola (Lokasi & radius, Shift, Pegawai + impor massal, Hari Libur, Payroll)
   dan Pengaturan (Umum, Keamanan & rahasia, Migrasi data, Sistem, Log Audit).
   ===================================================================== */
'use strict';
const HARI_PENDEK = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];

// ============================================================ KELOLA
Halaman.kelola = {
  judul: 'Kelola Lokasi, Shift & Pegawai', peran: ['Admin'],
  buka(el, q) { this.el = el; this.tab = q.tab || this.tab || 'lokasi'; this.render(); },
  render() {
    const t = this.tab;
    this.el.innerHTML = `<div class="ph"><div><h1>Kelola Lokasi Kerja <span class="badge red tiny">Admin / HRD</span></h1><p>Titik geofence &amp; radius, jam kerja (shift), data pegawai &amp; peran, hari libur, serta komponen payroll.</p></div></div>
      <div class="seg mb12">${[['lokasi', 'Lokasi & Radius'], ['shift', 'Shift'], ['pegawai', 'Pegawai'], ['libur', 'Hari Libur'], ['payroll', 'Payroll']].map((x) => '<button class="' + (t === x[0] ? 'on' : '') + '" data-act="tab" data-t="' + x[0] + '">' + x[1] + '</button>').join('')}</div>
      <div id="kTab"></div>`;
    this['tab_' + t]();
  },
  isi(h) { const e = document.getElementById('kTab'); if (e) e.innerHTML = h; },

  // ---------------- LOKASI
  tab_lokasi() {
    this.isi(UI.skel(1, 'h200'));
    swr('lok', 'lokasi.list', {}, (d) => {
      this.lokasi = d;
      const warna = { Kantor: 'c-sage', Cabang: 'c-slate', Klien: 'c-indigo' };
      this.isi(`<div class="carousel">${d.map((l, i) => `<div class="hero ${l.aktif ? warna[l.tipe] || 'c-sage' : 'c-slate'}" style="${l.aktif ? '' : 'opacity:.6'}"><span class="no">${String(i + 1).padStart(2, '0')}</span><button class="kebab btn icon sm ghost" data-act="editLok" data-id="${esc(l.id)}" aria-label="Ubah">${ic('pencil', 's18')}</button>
          <div class="glyph">${ic(l.tipe === 'Klien' ? 'briefcase' : 'building-2', 's26')}</div><h4 class="ellipsis">${esc(l.nama)}</h4><div class="sub">${esc(l.tipe)} · radius ${l.radius} m${l.aktif ? '' : ' · nonaktif'}</div>
          <div class="foot"><span class="xs bold">${l.hadir} PEGAWAI HADIR</span><button class="pill-w" data-act="editLok" data-id="${esc(l.id)}">Atur Titik</button></div></div>`).join('')}
        <button class="dashed" data-act="editLok"><span class="plus">${ic('plus', 's22')}</span><b>Tambah Lokasi</b><span class="muted small">Kantor, cabang, atau klien</span></button></div>
        <div class="card mt20" style="padding:12px"><div class="map md" id="petaLok"></div></div>`);
      Peta.buat(document.getElementById('petaLok'), { z: 12 }).then((m) => { const ak = d.filter((x) => x.aktif); Peta.geofence(m, ak); if (ak.length) m.fitBounds(ak.map((x) => [x.lat, x.lng]), { padding: [60, 60], maxZoom: 16 }); }).catch(() => { });
    }, { maxAge: 30 }).catch((e) => UI.toast(e.message, 'err'));
  },
  async editorLokasi(l) {
    l = l || { nama: '', tipe: 'Kantor', lat: '', lng: '', radius: 100, aktif: true, alamat: '' };
    const m = UI.modal({ judul: l.id ? 'Ubah Lokasi ' + l.id : 'Tambah Lokasi', lebar: 'wide', isi: `<div class="grid g-8-4"><div><div class="map md" id="petaEd"></div><div class="help mt8">Klik peta atau geser penanda untuk memilih titik. Lingkaran = radius geofence.</div></div>
      <form class="grid" style="gap:12px" id="fLok"><div class="field"><label>Nama lokasi</label><input class="inp" name="nama" value="${esc(l.nama)}" required maxlength="100"></div>
        <div class="field"><label>Tipe</label><select class="inp" name="tipe">${UI.pilihan(['Kantor', 'Cabang', 'Klien'], l.tipe)}</select></div>
        <div class="fgrid"><div class="field"><label>Latitude</label><input class="inp" name="lat" value="${l.lat}" inputmode="decimal" required></div><div class="field"><label>Longitude</label><input class="inp" name="lng" value="${l.lng}" inputmode="decimal" required></div></div>
        <div class="help">Bisa tempel "lat, lng" dari Google Maps ke kolom Latitude.</div>
        <div class="field"><label>Radius: <b id="rVal">${l.radius}</b> meter</label><input type="range" min="10" max="1000" step="5" name="radius" value="${l.radius}" style="accent-color:#3b6753"></div>
        <div class="field"><label>Alamat</label><textarea class="inp" name="alamat" style="min-height:70px">${esc(l.alamat)}</textarea></div>
        <label class="row"><span class="switch"><input type="checkbox" name="aktif" ${l.aktif !== false ? 'checked' : ''}><span></span></span>Lokasi aktif</label>
        <button type="button" class="btn soft" data-saya>${ic('locate-fixed', 's18')}Gunakan lokasi saya</button></form></div>`,
      kaki: '<button class="btn soft" data-tutup>Batal</button><button class="btn primary" data-simpan>' + ic('check', 's18') + 'Simpan Lokasi</button>' });
    const f = m.$('#fLok'), inLat = f.lat, inLng = f.lng, inR = f.radius;
    let peta, mk, cl;
    const set = (lat, lng, geser) => {
      inLat.value = (+lat).toFixed(7); inLng.value = (+lng).toFixed(7);
      if (!peta) return;
      if (!mk) { mk = L.marker([lat, lng], { draggable: true }).addTo(peta); mk.on('dragend', () => { const p = mk.getLatLng(); set(p.lat, p.lng); }); cl = L.circle([lat, lng], { radius: +inR.value, color: '#3b6753', fillOpacity: 0.15 }).addTo(peta); }
      mk.setLatLng([lat, lng]); cl.setLatLng([lat, lng]);
      if (geser) peta.setView([lat, lng], 17);
      if (!f.alamat.value) alamatDari(+lat, +lng).then((a) => { if (!f.alamat.value) f.alamat.value = a; });
    };
    inR.oninput = () => { m.$('#rVal').textContent = inR.value; if (cl) cl.setRadius(+inR.value); };
    inLat.onchange = () => { const p = inLat.value.split(/[,\s]+/).filter(Boolean); if (p.length === 2) { set(p[0], p[1], true); } else if (inLng.value) set(inLat.value, inLng.value, true); };
    inLng.onchange = () => set(inLat.value, inLng.value, true);
    m.$('[data-saya]').onclick = (e) => UI.sibuk(e.currentTarget, async () => { const g = await Geo.satu({ maximumAge: 0 }); set(g.lat, g.lng, true); });
    try {
      peta = await Peta.buat(m.$('#petaEd'), { pusat: l.lat ? [l.lat, l.lng] : [-6.2, 106.82], z: l.lat ? 17 : 12 });
      peta.on('click', (e) => set(e.latlng.lat, e.latlng.lng));
      if (l.lat) set(l.lat, l.lng);
    } catch (e) { m.$('#petaEd').innerHTML = UI.kosong('Peta gagal dimuat — isi koordinat manual.', 'map'); }
    m.$('[data-simpan]').onclick = (e) => UI.sibuk(e.currentTarget, async () => {
      const d = UI.isiForm(f);
      const r = await api('lokasi.simpan', { id: l.id, nama: d.nama, tipe: d.tipe, lat: Number(d.lat), lng: Number(d.lng), radius: Number(d.radius), aktif: d.aktif, alamat: d.alamat });
      if (!r.success) throw new Error(r.message);
      UI.toast(r.message, 'ok'); m.tutup(); cacheHapus('lok'); this.tab_lokasi(); App.muatBoot();
    });
  },

  // ---------------- SHIFT
  tab_shift() {
    this.isi(UI.skel(1, 'h200'));
    swr('shf', 'shift.list', {}, (d) => {
      this.shift = d;
      this.isi(`<div class="carousel">${d.map((s, i) => `<div class="hero ${s.fleksibel ? 'c-indigo' : 'c-sage'}"><span class="no">${String(i + 1).padStart(2, '0')}</span><button class="kebab btn icon sm ghost" data-act="editShift" data-id="${esc(s.id)}" aria-label="Ubah">${ic('pencil', 's18')}</button>
          <div class="glyph">${ic('clock', 's26')}</div><h4>${esc(s.nama)}</h4><div class="sub">${esc(s.masuk)} – ${esc(s.pulang)} WIB · toleransi ${s.toleransi} mnt${s.fleksibel ? ' · fleksibel' : ''}</div>
          <div class="foot"><span class="xs bold">${s.hariKerja.map((x) => HARI_PENDEK[x - 1]).join(' · ')}</span><span class="badge" style="background:rgba(255,255,255,.25);color:#fff">${s.pegawai} pegawai</span></div></div>`).join('')}
        <button class="dashed" data-act="editShift"><span class="plus">${ic('plus', 's22')}</span><b>Tambah Shift</b><span class="muted small">Jam kerja, toleransi, hari</span></button></div>
        <div class="info mt20">${ic('info', 's18')}<span>Status <b>Terlambat</b> dihitung bila absen masuk melewati jam masuk + toleransi. Shift <b>fleksibel</b> tidak menghitung keterlambatan. Shift malam (jam pulang lebih kecil dari jam masuk) didukung: absen pulang setelah tengah malam ditempelkan ke tanggal masuk.</span></div>`);
    }, { maxAge: 30 }).catch((e) => UI.toast(e.message, 'err'));
  },
  editorShift(s) {
    s = s || { nama: '', masuk: '08:00', pulang: '17:00', toleransi: 10, hariKerja: [1, 2, 3, 4, 5], fleksibel: false };
    const m = UI.modal({ judul: s.id ? 'Ubah Shift' : 'Tambah Shift', isi: `<form class="grid" style="gap:14px" id="fSh"><div class="field"><label>Nama shift</label><input class="inp" name="nama" value="${esc(s.nama)}" required maxlength="60"></div>
      <div class="fgrid"><div class="field"><label>Jam masuk</label><input class="inp" type="time" name="masuk" value="${esc(s.masuk)}" required></div><div class="field"><label>Jam pulang</label><input class="inp" type="time" name="pulang" value="${esc(s.pulang)}" required></div></div>
      <div class="field"><label>Toleransi keterlambatan (menit)</label><input class="inp" type="number" name="toleransi" min="0" max="180" value="${s.toleransi}"></div>
      <div class="field"><label>Hari kerja</label><div class="chips" id="hk">${HARI_PENDEK.map((h, i) => '<button type="button" class="chip ' + (s.hariKerja.indexOf(i + 1) >= 0 ? 'on' : '') + '" data-h="' + (i + 1) + '">' + h + '</button>').join('')}</div></div>
      <label class="row"><span class="switch"><input type="checkbox" name="fleksibel" ${s.fleksibel ? 'checked' : ''}><span></span></span>Jam fleksibel (tanpa status terlambat)</label></form>`,
      kaki: '<button class="btn soft" data-tutup>Batal</button><button class="btn primary" data-simpan>Simpan Shift</button>' });
    m.$$('#hk .chip').forEach((c) => (c.onclick = () => c.classList.toggle('on')));
    m.$('[data-simpan]').onclick = (e) => UI.sibuk(e.currentTarget, async () => {
      const d = UI.isiForm(m.$('#fSh')), hk = [...m.$$('#hk .chip.on')].map((c) => +c.dataset.h);
      const r = await api('shift.simpan', { id: s.id, nama: d.nama, masuk: d.masuk, pulang: d.pulang, toleransi: Number(d.toleransi), hariKerja: hk, fleksibel: d.fleksibel });
      if (!r.success) throw new Error(r.message);
      UI.toast(r.message, 'ok'); m.tutup(); cacheHapus('shf'); this.tab_shift();
    });
  },

  // ---------------- PEGAWAI
  tab_pegawai() {
    this.fp = this.fp || { cari: '', divisi: '', peran: '', aktif: 'aktif' };
    this.isi(UI.skel(6));
    swr('peg', 'pegawai.list', {}, (d) => { this.peg = d; this.renderPegawai(); }, { maxAge: 30 }).catch((e) => UI.toast(e.message, 'err'));
  },
  renderPegawai() {
    const d = this.peg, f = this.fp, q = f.cari.toLowerCase();
    const rows = d.pegawai.filter((p) => (!q || (p.nama + p.email + p.id + p.jabatan).toLowerCase().includes(q)) && (!f.divisi || p.divisi === f.divisi) && (!f.peran || p.peran === f.peran) && (f.aktif === '' || (f.aktif === 'aktif') === p.aktif));
    this.isi(`<div class="card"><div class="row wrap mb12">
      <input class="inp white pill grow" placeholder="Cari nama, email, ID…" value="${esc(f.cari)}" data-ketik="cariPeg" style="min-width:180px">
      <select class="inp white pill" data-ubah="fpDiv" style="width:auto">${UI.pilihan(d.divisi, f.divisi, 'Semua divisi')}</select>
      <select class="inp white pill" data-ubah="fpPeran" style="width:auto">${UI.pilihan(['Admin', 'Supervisor', 'Pegawai'], f.peran, 'Semua peran')}</select>
      <select class="inp white pill" data-ubah="fpAktif" style="width:auto">${UI.pilihan([{ v: 'aktif', l: 'Aktif' }, { v: 'non', l: 'Nonaktif' }], f.aktif, 'Semua status')}</select>
      <button class="btn soft" data-act="imporPeg">${ic('upload', 's18')}Impor Excel/CSV</button><button class="btn soft" data-act="eksporPeg">${ic('download', 's18')}Ekspor</button><button class="btn primary" data-act="editPeg">${ic('user-plus', 's18')}Tambah Pegawai</button></div>
      <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Pegawai</th><th>Divisi / Jabatan</th><th>Peran</th><th>Supervisor</th><th>Shift</th><th class="num">Cuti</th><th>WhatsApp</th><th>Login</th><th></th></tr></thead><tbody>
      ${rows.length ? rows.map((p) => `<tr style="${p.aktif ? '' : 'opacity:.55'}"><td><div class="row">${UI.avatar(p.nama, p.foto)}<div style="min-width:0"><b class="ellipsis" style="display:block;max-width:190px">${esc(p.nama)}</b><span class="xs muted">${esc(p.id)} · ${esc(p.email)}</span></div></div></td>
        <td>${esc(p.divisi || '-')}<div class="xs muted">${esc(p.jabatan)}${p.tipeTugas ? ' · ' + esc(p.tipeTugas) : ''}</div></td><td><span class="badge ${p.peran === 'Admin' ? 'red' : p.peran === 'Supervisor' ? 'indigo' : ''}">${esc(p.peran)}</span></td>
        <td class="small">${esc(p.namaSupervisor || '-')}</td><td class="small">${esc(p.shift || '-')}</td><td class="num">${fmt.angka(p.sisaCuti)}/${p.jatahCuti}</td>
        <td class="small">${p.noWa ? esc(p.noWa) + (p.statusWA === 'Terdaftar' ? ' <span class="t-sage">✓</span>' : p.statusWA ? ' <span class="t-coral">✕</span>' : '') : '-'}</td>
        <td>${p.punyaSandi ? '<span class="badge green tiny">Sandi</span>' : '<span class="badge tiny">Google</span>'}</td>
        <td><div class="row" style="justify-content:flex-end"><button class="btn sm soft" data-act="editPeg" data-id="${esc(p.id)}">${ic('pencil', 's14')}Ubah</button><button class="btn sm soft" data-act="resetPeg" data-id="${esc(p.id)}" title="Reset sandi">${ic('key-round', 's14')}</button></div></td></tr>`).join('') : '<tr><td colspan="9">' + UI.kosong('Tidak ada pegawai sesuai filter.', 'users') + '</td></tr>'}
      </tbody></table></div><div class="small muted mt12">${rows.length} dari ${d.pegawai.length} pegawai</div></div>`);
  },
  editorPegawai(p) {
    const d = this.peg, baru = !p;
    p = p || { nama: '', email: '', divisi: '', jabatan: '', peran: 'Pegawai', idSupervisor: '', idShift: (d.shift[0] || {}).id || '', jatahCuti: 12, sisaCuti: 12, aktif: true, noWa: '', statusKerja: 'Tetap', tanggalMasuk: fmt.hariIni(), tanggalKeluar: '', tipeTugas: 'Kantor' };
    const m = UI.modal({ judul: baru ? 'Tambah Pegawai' : 'Ubah ' + p.nama, lebar: 'wide', isi: `<form class="fgrid" id="fPeg">
      <div class="field"><label>Nama lengkap</label><input class="inp" name="nama" value="${esc(p.nama)}" required></div>
      <div class="field"><label>Email (untuk login)</label><input class="inp" type="email" name="email" value="${esc(p.email)}" required></div>
      <div class="field"><label>No. WhatsApp</label><input class="inp" name="noWa" value="${esc(p.noWa)}" placeholder="08xxxxxxxxxx" inputmode="tel"></div>
      <div class="field"><label>Peran</label><select class="inp" name="peran">${UI.pilihan(['Pegawai', 'Supervisor', 'Admin'], p.peran)}</select></div>
      <div class="field"><label>Divisi</label><input class="inp" name="divisi" value="${esc(p.divisi)}" list="dlDiv"><datalist id="dlDiv">${d.divisi.map((x) => '<option value="' + esc(x) + '">').join('')}</datalist></div>
      <div class="field"><label>Jabatan</label><input class="inp" name="jabatan" value="${esc(p.jabatan)}"></div>
      <div class="field"><label>Supervisor (atasan langsung)</label><select class="inp" name="idSupervisor">${UI.pilihan(d.supervisor.filter((s) => s.id !== p.id).map((s) => ({ v: s.id, l: s.nama })), p.idSupervisor, '— Tidak ada —')}</select></div>
      <div class="field"><label>Shift</label><select class="inp" name="idShift">${UI.pilihan(d.shift.map((s) => ({ v: s.id, l: s.nama })), p.idShift, '— Belum diatur —')}</select></div>
      <div class="field"><label>Status kepegawaian</label><select class="inp" name="statusKerja">${UI.pilihan(['Tetap', 'Kontrak', 'Magang', 'Harian', 'Paruh Waktu'], p.statusKerja, '-')}</select></div>
      <div class="field"><label>Tipe tugas</label><select class="inp" name="tipeTugas">${UI.pilihan(['Kantor', 'Lapangan', 'Hybrid', 'Sales', 'Teknisi', 'Kurir'], p.tipeTugas, '-')}</select></div>
      <div class="field"><label>Tanggal masuk</label><input class="inp" type="date" name="tanggalMasuk" value="${esc(p.tanggalMasuk)}"></div>
      <div class="field"><label>Tanggal keluar (bila resign)</label><input class="inp" type="date" name="tanggalKeluar" value="${esc(p.tanggalKeluar)}"></div>
      <div class="field"><label>Jatah cuti / tahun</label><input class="inp" type="number" min="0" max="60" name="jatahCuti" value="${p.jatahCuti}"></div>
      <div class="field"><label>Sisa cuti</label><input class="inp" type="number" min="0" max="60" step="0.5" name="sisaCuti" value="${p.sisaCuti}"></div>
      <label class="row full"><span class="switch"><input type="checkbox" name="aktif" ${p.aktif ? 'checked' : ''}><span></span></span>Akun aktif (nonaktif = tidak bisa login & tidak dihitung alpa)</label>
      <label class="row full"><input type="checkbox" name="buatSandi" ${baru ? 'checked' : ''}> ${baru ? 'Buat sandi awal & kirim via WhatsApp/Email (bila notifikasi aktif)' : 'Reset sandi & kirim sandi baru'}</label></form>`,
      kaki: '<button class="btn soft" data-tutup>Batal</button><button class="btn primary" data-simpan>' + ic('check', 's18') + 'Simpan</button>' });
    m.$('[data-simpan]').onclick = (e) => UI.sibuk(e.currentTarget, async () => {
      const f = UI.isiForm(m.$('#fPeg'));
      const r = await api('pegawai.simpan', Object.assign(f, { id: p.id }));
      if (!r.success) throw new Error(r.message);
      m.tutup(); cacheHapus('peg'); cacheHapus('tim'); this.tab_pegawai();
      if (r.data.sandi) this.tampilSandi(f.email, r.data.sandi); else UI.toast(r.message, 'ok');
    });
  },
  tampilSandi(email, sandi) {
    UI.modal({ judul: 'Sandi Awal', isi: `<p>Sandi untuk <b>${esc(email)}</b>:</p><div class="box row between"><b style="font-size:22px;letter-spacing:1px" class="mono">${esc(sandi)}</b><button class="btn sm soft" data-salin>${ic('copy', 's14')}Salin</button></div><div class="info warn mt12">${ic('triangle-alert', 's18')}<span>Catat sekarang — sandi hanya tampil sekali. Bila notifikasi WA/Email aktif, sandi juga dikirim ke pegawai.</span></div>`, kaki: '<button class="btn primary" data-tutup>Selesai</button>',
      onBuka: (m) => { m.$('[data-salin]').onclick = () => { navigator.clipboard.writeText(sandi).then(() => UI.toast('Disalin.', 'ok')); }; } });
  },
  imporPegawai() {
    let rows = [];
    const PETA = { nama: ['nama', 'namalengkap', 'name'], email: ['email', 'surel'], divisi: ['divisi', 'departemen', 'bagian'], jabatan: ['jabatan', 'posisi'], peran: ['peran', 'role'], emailSupervisor: ['emailsupervisor', 'emailatasan', 'supervisor', 'atasan'],
      shift: ['shift', 'namashift'], jatahCuti: ['jatahcuti', 'cuti'], sisaCuti: ['sisacuti'], noWa: ['nowa', 'wa', 'whatsapp', 'nohp', 'hp', 'telepon'], statusKerja: ['statuskerja', 'status'], tanggalMasuk: ['tanggalmasuk', 'tglmasuk'], tipeTugas: ['tipetugas', 'tipe'] };
    const norm = (s) => String(s).toLowerCase().replace(/[^a-z0-9]/g, '');
    const m = UI.modal({ judul: 'Impor Pegawai dari Excel/CSV', lebar: 'wide', isi: `<p class="muted" style="margin-top:0">Kolom yang dikenali: nama, email, divisi, jabatan, peran, emailSupervisor, shift, jatahCuti, noWa, statusKerja, tanggalMasuk (YYYY-MM-DD), tipeTugas. Pegawai dengan email yang sudah ada akan diperbarui.</p>
      <div class="row wrap"><label class="btn soft">${ic('upload', 's18')}Pilih berkas<input type="file" hidden accept=".csv,.xlsx,.xls" data-file></label><button class="btn ghost" data-templat>${ic('download', 's18')}Unduh templat</button></div>
      <div id="impInfo" class="mt12"></div>
      <label class="row mt12"><input type="checkbox" data-timpa> Timpa kolom yang sudah terisi pada pegawai lama</label><label class="row mt8"><input type="checkbox" data-sandi checked> Buat sandi awal untuk pegawai baru &amp; kirim (bila notifikasi aktif)</label>`,
      kaki: '<button class="btn soft" data-tutup>Tutup</button><button class="btn" data-dry disabled>Pratinjau</button><button class="btn primary" data-run disabled>Jalankan Impor</button>' });
    m.$('[data-templat]').onclick = () => unduhCsv([{ nama: 'Budi Santoso', email: 'budi@perusahaan.co.id', divisi: 'Sales', jabatan: 'Sales Lapangan', peran: 'Pegawai', emailSupervisor: 'siti@perusahaan.co.id', shift: 'Shift Reguler Pagi', jatahCuti: 12, noWa: '081234567890', statusKerja: 'Tetap', tanggalMasuk: '2024-01-15', tipeTugas: 'Lapangan' }],
      Object.keys(PETA).filter((k) => k !== 'sisaCuti').map((k) => ({ label: k, v: k })), 'templat_impor_pegawai.csv');
    m.$('[data-file]').onchange = async (e) => {
      const f = e.target.files[0]; if (!f) return;
      try {
        const raw = await bacaTabel(f);
        rows = raw.map((r) => { const o = {}; Object.keys(r).forEach((k) => { const n = norm(k); Object.keys(PETA).forEach((t) => { if (PETA[t].indexOf(n) >= 0 && o[t] === undefined) o[t] = String(r[k]).trim(); }); }); return o; }).filter((o) => o.email || o.nama);
        m.$('#impInfo').innerHTML = '<div class="info">' + ic('file-check', 's18') + '<span>' + esc(f.name) + ': <b>' + rows.length + '</b> baris terbaca.</span></div>';
        m.$('[data-dry]').disabled = !rows.length;
      } catch (x) { UI.toast('Gagal membaca berkas: ' + x.message, 'err'); }
    };
    const jalan = (dry, btn) => UI.sibuk(btn, async () => {
      const r = await api('pegawai.import', { rows, dryRun: dry, timpa: m.$('[data-timpa]').checked, buatSandi: m.$('[data-sandi]').checked });
      if (!r.success) throw new Error(r.message);
      const x = r.data;
      m.$('#impInfo').innerHTML = `<div class="grid g3 keep2"><div class="kpi"><div><div class="lab">Ditambah</div><div class="val">${x.ditambah}</div></div></div><div class="kpi"><div><div class="lab">Diperbarui</div><div class="val">${x.diperbarui}</div></div></div><div class="kpi"><div><div class="lab">Dilewati</div><div class="val">${x.dilewati}</div></div></div></div>` +
        (x.peringatan.length ? '<div class="info warn mt12" style="display:block;max-height:160px;overflow:auto">' + x.peringatan.map(esc).join('<br>') + '</div>' : '') + '<p class="small ' + (dry ? 'muted' : 't-sage bold') + '">' + esc(r.message) + '</p>';
      m.$('[data-run]').disabled = !dry;
      if (!dry) { cacheHapus('peg'); cacheHapus('tim'); this.tab_pegawai(); }
    });
    m.$('[data-dry]').onclick = (e) => jalan(true, e.currentTarget);
    m.$('[data-run]').onclick = (e) => jalan(false, e.currentTarget);
  },

  // ---------------- HARI LIBUR
  tab_libur() {
    this.isi(UI.skel(4));
    swr('libur', 'libur.list', {}, (d) => {
      const th = fmt.hariIni().slice(0, 4), ini = d.filter((x) => x.tanggal >= fmt.hariIni());
      this.isi(`<div class="grid g-4-8"><form class="card" data-kirim="tambahLibur"><div class="card-h"><h3>Tambah Hari Libur</h3></div>
        <div class="grid" style="gap:12px"><div class="field"><label>Tanggal</label><input class="inp" type="date" name="tanggal" required></div><div class="field"><label>Keterangan</label><input class="inp" name="ket" placeholder="mis. Hari Raya Idulfitri" required></div>
        <button class="btn primary" type="submit">${ic('plus', 's18')}Tambah</button>
        <details class="mt8"><summary class="small bold" style="cursor:pointer">Tambah banyak sekaligus</summary><textarea class="inp mt8" id="liburMassal" placeholder="${th}-12-25 | Hari Raya Natal&#10;${th}-12-26 | Cuti bersama"></textarea><button type="button" class="btn soft mt8" data-act="liburMassal">Simpan semua</button></details>
        <div class="info mt8">${ic('info', 's18')}<span>Hari libur tidak dihitung sebagai hari kerja (tidak ada alpa & tidak memotong cuti).</span></div></div></form>
        <div class="card"><div class="card-h"><h3>Daftar Hari Libur</h3><span class="badge">${ini.length} mendatang</span></div><div class="list">${d.length ? d.slice().reverse().map((x) => `<div class="li"><span class="ib ${x.tanggal >= fmt.hariIni() ? 'bg-cream' : 'bg-grey'}"><b>${+x.tanggal.slice(8)}</b></span><div class="grow"><b>${esc(x.ket)}</b><div class="s">${esc(fmt.tglPanjang(x.tanggal))}</div></div><button class="btn sm soft danger-out" data-act="hapusLibur" data-t="${x.tanggal}">${ic('trash-2', 's14')}</button></div>`).join('') : UI.kosong('Belum ada hari libur.', 'sun')}</div></div></div>`);
    }, { maxAge: 60 }).catch((e) => UI.toast(e.message, 'err'));
  },

  // ---------------- PAYROLL
  tab_payroll() {
    this.isi(UI.skel(6));
    api('payroll.list', {}).then((r) => {
      if (!r.success) throw new Error(r.message);
      this.pay = r.data;
      const kol = [['gajiPokok', 'Gaji Pokok'], ['tunjanganTetap', 'Tunjangan Tetap'], ['uangMakanHarian', 'Uang Makan /hari'], ['tarifLemburJam', 'Lembur /jam'], ['potonganPerMenit', 'Potongan /menit telat']];
      this.isi(`<div class="card"><div class="card-h"><div><h3>Komponen Payroll</h3><p>Dipakai untuk Slip Gaji dan ringkasan payroll di Laporan. Kosong = memakai nilai bawaan di Pengaturan.</p></div><button class="btn primary" data-act="simpanPay">${ic('check', 's18')}Simpan Perubahan</button></div>
        <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Pegawai</th>${kol.map((k) => '<th class="num">' + k[1] + '</th>').join('')}</tr></thead><tbody>
        ${r.data.filter((p) => p.aktif).map((p) => `<tr data-pay="${esc(p.id)}"><td><b>${esc(p.nama)}</b><div class="xs muted">${esc(p.id)} · ${esc(p.divisi)}${p.diatur ? '' : ' · <span class="t-coral">bawaan</span>'}</div></td>${kol.map((k) => '<td class="num"><input class="inp white" style="min-height:36px;padding:6px 10px;text-align:right;width:130px" type="number" min="0" step="500" data-k="' + k[0] + '" value="' + p[k[0]] + '"></td>').join('')}</tr>`).join('')}
        </tbody></table></div></div>`);
      document.getElementById('kTab').addEventListener('input', (e) => { const tr = e.target.closest('[data-pay]'); if (tr) tr.dataset.ubah = '1'; });
    }).catch((e) => UI.toast(e.message, 'err'));
  },
  aksi: {
    tab(el) { const h = Halaman.kelola; h.tab = el.dataset.t; history.replaceState(null, '', '#/kelola?tab=' + h.tab); h.render(); },
    editLok(el) { const h = Halaman.kelola; h.editorLokasi((h.lokasi || []).find((x) => x.id === el.dataset.id)); },
    editShift(el) { const h = Halaman.kelola; h.editorShift((h.shift || []).find((x) => x.id === el.dataset.id)); },
    editPeg(el) { const h = Halaman.kelola; h.editorPegawai((h.peg.pegawai || []).find((x) => x.id === el.dataset.id)); },
    cariPeg(el) { const h = Halaman.kelola; h.fp.cari = el.value; h.renderPegawai(); const i = document.querySelector('[data-ketik="cariPeg"]'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } },
    fpDiv(el) { Halaman.kelola.fp.divisi = el.value; Halaman.kelola.renderPegawai(); },
    fpPeran(el) { Halaman.kelola.fp.peran = el.value; Halaman.kelola.renderPegawai(); },
    fpAktif(el) { Halaman.kelola.fp.aktif = el.value; Halaman.kelola.renderPegawai(); },
    imporPeg() { Halaman.kelola.imporPegawai(); },
    eksporPeg() {
      const d = Halaman.kelola.peg;
      unduhXlsx([{ nama: 'Pegawai', rows: d.pegawai, kolom: [{ label: 'ID_Pegawai', v: 'id' }, { label: 'Nama', v: 'nama', w: 24 }, { label: 'Email', v: 'email', w: 26 }, { label: 'Divisi', v: 'divisi' }, { label: 'Jabatan', v: 'jabatan', w: 18 }, { label: 'Peran', v: 'peran' }, { label: 'Supervisor', v: 'namaSupervisor', w: 20 }, { label: 'Shift', v: 'shift', w: 18 }, { label: 'Jatah Cuti', v: 'jatahCuti' }, { label: 'Sisa Cuti', v: 'sisaCuti' }, { label: 'No WA', v: 'noWa' }, { label: 'Status Kerja', v: 'statusKerja' }, { label: 'Tanggal Masuk', v: 'tanggalMasuk' }, { label: 'Tipe Tugas', v: 'tipeTugas' }, { label: 'Aktif', v: (p) => (p.aktif ? 'YA' : 'TIDAK') }] }], 'Pegawai_LacakKerja.xlsx').catch((e) => UI.toast(e.message, 'err'));
    },
    async resetPeg(el) {
      const p = (Halaman.kelola.peg.pegawai || []).find((x) => x.id === el.dataset.id);
      if (!(await UI.konfirmasi('Reset sandi', 'Buat sandi baru untuk <b>' + esc(p.nama) + '</b>? Sesi lama pegawai ini akan diakhiri.', 'Reset Sandi', 'coral'))) return;
      UI.sibuk(el, async () => { const r = await api('pegawai.resetSandi', { id: p.id }); if (!r.success) throw new Error(r.message); Halaman.kelola.tampilSandi(r.data.email, r.data.sandi); cacheHapus('peg'); });
    },
    tambahLibur(form) { UI.sibuk(form.querySelector('[type=submit]'), async () => { const d = UI.isiForm(form); const r = await api('libur.simpan', d); if (!r.success) throw new Error(r.message); UI.toast(r.message, 'ok'); cacheHapus('libur'); Halaman.kelola.tab_libur(); }); },
    liburMassal(el) {
      const daftar = document.getElementById('liburMassal').value.split('\n').map((b) => b.split('|')).filter((x) => /^\d{4}-\d{2}-\d{2}$/.test((x[0] || '').trim())).map((x) => ({ tanggal: x[0].trim(), ket: (x[1] || 'Libur').trim() }));
      if (!daftar.length) return UI.toast('Format: YYYY-MM-DD | Keterangan (satu per baris).', 'err');
      UI.sibuk(el, async () => { const r = await api('libur.simpan', { daftar }); if (!r.success) throw new Error(r.message); UI.toast(r.message, 'ok'); cacheHapus('libur'); Halaman.kelola.tab_libur(); });
    },
    async hapusLibur(el) { if (!(await UI.konfirmasi('Hapus hari libur', 'Hapus ' + fmt.tglPanjang(el.dataset.t) + ' dari daftar libur?', 'Hapus', 'coral'))) return; UI.sibuk(el, async () => { const r = await api('libur.simpan', { aksi: 'hapus', tanggal: el.dataset.t }); if (!r.success) throw new Error(r.message); cacheHapus('libur'); Halaman.kelola.tab_libur(); }); },
    simpanPay(el) {
      const rows = [...document.querySelectorAll('[data-pay][data-ubah]')].map((tr) => { const o = { id: tr.dataset.pay }; tr.querySelectorAll('[data-k]').forEach((i) => (o[i.dataset.k] = Number(i.value) || 0)); return o; });
      if (!rows.length) return UI.toast('Belum ada perubahan.', 'warn');
      UI.sibuk(el, async () => { const r = await api('payroll.simpan', { rows }); if (!r.success) throw new Error(r.message); UI.toast(r.message, 'ok'); Halaman.kelola.tab_payroll(); });
    }
  }
};

// ============================================================ PENGATURAN
Halaman.pengaturan = {
  judul: 'Pengaturan', peran: ['Admin'],
  buka(el, q) {
    this.el = el; this.tab = q.tab || this.tab || 'umum'; this.halA = 1; this.cariA = '';
    el.innerHTML = `<div class="ph"><div><h1>Pengaturan Sistem</h1><p>Parameter global, keamanan login &amp; rahasia, migrasi data dari aplikasi lama, kondisi server, dan log audit.</p></div></div>
      <div class="seg mb12">${[['umum', 'Umum'], ['keamanan', 'Keamanan'], ['migrasi', 'Migrasi Data'], ['sistem', 'Sistem'], ['audit', 'Log Audit']].map((x) => '<button class="' + (this.tab === x[0] ? 'on' : '') + '" data-act="tab" data-t="' + x[0] + '">' + x[1] + '</button>').join('')}</div><div id="pTab">${UI.skel(4)}</div>`;
    this['tab_' + this.tab]();
  },
  isi(h) { const e = document.getElementById('pTab'); if (e) e.innerHTML = h; },
  tab_umum() {
    api('pengaturan.get', {}).then((r) => {
      if (!r.success) throw new Error(r.message);
      const pilihan = { WFO_LUAR_RADIUS: ['TIDAK', 'YA'], INTERVAL_PING_MENIT: ['5', '6', '7', '8', '9', '10'] };
      this.isi(`<form class="card" data-kirim="simpanUmum"><div class="fgrid">${r.data.map((s) => `<div class="field ${/TEKS|ALAMAT/.test(s.kunci) ? 'full' : ''}"><label>${esc(s.kunci.replace(/_/g, ' ').toLowerCase().replace(/^\w/, (c) => c.toUpperCase()))}</label>
        ${pilihan[s.kunci] ? '<select class="inp" name="' + s.kunci + '">' + UI.pilihan(pilihan[s.kunci], s.nilai) + '</select>' : /TEKS/.test(s.kunci) ? '<textarea class="inp" name="' + s.kunci + '">' + esc(s.nilai) + '</textarea>' : '<input class="inp" name="' + s.kunci + '" value="' + esc(s.nilai) + '">'}<span class="help">${esc(s.ket)}</span></div>`).join('')}</div>
        <button class="btn primary mt16" type="submit">${ic('check', 's18')}Simpan Pengaturan</button></form>`);
    }).catch((e) => this.isi(UI.kosong(e.message, 'triangle-alert')));
  },
  tab_keamanan() {
    api('rahasia.status', {}).then((r) => {
      if (!r.success) throw new Error(r.message);
      const s = r.data, baris = (k, ph, tipe) => `<div class="li"><span class="ib ${s[k].ada ? 'bg-sage' : 'bg-grey'}">${ic(s[k].ada ? 'shield-check' : 'key-round')}</span><div class="grow"><b>${esc(s[k].label)}</b><div class="s mono">${s[k].ada ? esc(s[k].samar) : 'belum diisi'}</div>
        <div class="row mt8"><input class="inp white" type="${tipe || 'password'}" autocomplete="off" data-r="${k}" placeholder="${esc(ph)}" style="min-height:38px"><button class="btn sm primary" data-act="simpanRahasia" data-k="${k}">Simpan</button>${s[k].ada ? '<button class="btn sm soft danger-out" data-act="hapusRahasia" data-k="' + k + '">Hapus</button>' : ''}</div></div></div>`;
      this.isi(`<div class="grid g2"><div class="card"><div class="card-h"><div><h3>Login Google</h3><p>Client ID dari Google Cloud Console (OAuth → Web application).</p></div></div><div class="list">${baris('GOOGLE_CLIENT_ID', 'xxxx.apps.googleusercontent.com', 'text')}</div>
        <div class="info mt12">${ic('info', 's18')}<span>Tambahkan alamat situs ini (<b>${esc(location.origin)}</b>) ke <b>Authorized JavaScript origins</b>. Client ID bukan rahasia, tetapi disimpan di Script Properties agar bisa diganti tanpa mengubah kode.</span></div></div>
        <form class="card" data-kirim="rotasiDarurat"><div class="card-h"><div><h3>Akses Darurat</h3><p>Nama pengguna: <span class="code">darurat</span> · halaman: <span class="code">#darurat</span></p></div></div>
          <div class="fgrid"><div class="field"><label>Sandi darurat baru</label><input class="inp" type="password" name="baru" minlength="12" autocomplete="new-password" required></div><div class="field"><label>Ulangi</label><input class="inp" type="password" name="ulang" autocomplete="new-password" required></div></div>
          <div class="help mt8">Minimal 12 karakter berisi huruf &amp; angka. Sesi darurat lama akan dicabut.</div><button class="btn coral mt12" type="submit">${ic('key-round', 's18')}Ganti Sandi Darurat</button></form>
        <div class="card"><div class="card-h"><div><h3>Verifikasi Pusat (opsional)</h3><p>Melaporkan dokumen terbit ke layanan verifikasi terpusat lintas aplikasi.</p></div></div><div class="list">${baris('VP_URL', 'https://script.google.com/macros/s/…/exec', 'text')}${baris('VP_KODE_APP', 'mis. LACAK', 'text')}${baris('VP_KUNCI', 'kunci rahasia dari pusat')}</div></div>
        <div class="card"><div class="card-h"><div><h3>Prinsip Penyimpanan Rahasia</h3></div></div><ul class="small muted" style="padding-left:18px;margin:0"><li>Token Fonnte, kunci sesi, hash sandi &amp; PIN disimpan di <b>Script Properties</b>, bukan di kode/Sheets/browser.</li><li>Nilai rahasia hanya ditampilkan tersamar dan tidak pernah dicatat di Log Audit.</li><li>Batasi editor proyek Apps Script hanya untuk orang tepercaya.</li><li>Bila curiga bocor: ganti token di layanan terkait lalu jalankan <span class="code">rotasiSecretSesi()</span> di editor.</li></ul></div></div>`);
    }).catch((e) => this.isi(UI.kosong(e.message, 'triangle-alert')));
  },
  tab_migrasi() {
    const sheets = ['Shift', 'Lokasi', 'Pegawai', 'Hari_Libur', 'Payroll', 'Pengajuan', 'Absensi', 'Kunjungan'];
    this.isi(`<div class="grid g-4-8"><form class="card" data-kirim="migrasi"><div class="card-h"><div><h3>Impor dari Aplikasi Lama</h3><p>Spreadsheet lama hanya <b>dibaca</b> — tidak diubah.</p></div><span class="ico">${ic('database')}</span></div>
      <div class="field"><label>URL atau ID spreadsheet lama</label><input class="inp" name="source" placeholder="https://docs.google.com/spreadsheets/d/…/edit" required></div>
      <div class="field mt12"><label>Data yang diimpor</label><div class="chips" id="mgSheets">${sheets.map((s) => '<label class="chip on" style="display:inline-flex;gap:6px"><input type="checkbox" value="' + s + '" checked style="display:none" onchange="this.parentNode.classList.toggle(\'on\',this.checked)">' + s.replace('_', ' ') + '</label>').join('')}</div></div>
      <label class="row mt12"><input type="checkbox" name="timpa"> Timpa data yang sudah ada (default: hanya menambah yang belum ada)</label>
      <div class="row mt16"><button class="btn" type="submit" name="aksi" value="dry" data-mode="dry">${ic('search', 's18')}Pindai (Dry-run)</button><button class="btn primary" type="button" data-act="migrasiJalan">${ic('upload', 's18')}Jalankan Impor</button></div>
      <div class="info mt16">${ic('info', 's18')}<span>Header lama dibaca berdasarkan nama (mis. "Nama Lengkap", "NIP", "No HP" dikenali otomatis). Aman diulang: data yang sama tidak dobel. Jalankan sekali lagi tepat sebelum pindah (delta sync).</span></div></form>
      <div class="card"><div class="card-h"><h3>Hasil</h3></div><div id="mgHasil">${UI.kosong('Tempel URL spreadsheet lama lalu tekan Pindai.', 'database')}</div></div></div>`);
  },
  hasilMigrasi(d) {
    document.getElementById('mgHasil').innerHTML = `<div class="small muted mb8">Sumber: <b>${esc(d.sumber.nama)}</b> · ${d.dryRun ? '<span class="badge cream">Dry-run, belum ditulis</span>' : '<span class="badge green">Sudah ditulis</span>'}</div>
      <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Data</th><th class="num">Di app lama</th><th class="num">Ditambah</th><th class="num">Diperbarui</th><th class="num">Dilewati</th></tr></thead><tbody>${Object.keys(d.laporan).map((k) => { const x = d.laporan[k]; return '<tr><td><b>' + esc(k) + '</b>' + (x.catatan ? '<div class="xs muted">' + esc(x.catatan) + '</div>' : '') + '</td><td class="num">' + x.sumber + '</td><td class="num t-sage bold">' + x.ditambah + '</td><td class="num">' + x.diperbarui + '</td><td class="num muted">' + x.dilewati + '</td></tr>'; }).join('')}</tbody></table></div>
      ${d.peringatan.length ? '<div class="info warn mt12" style="display:block;max-height:180px;overflow:auto">' + d.peringatan.map(esc).join('<br>') + '</div>' : ''}`;
  },
  tab_sistem() {
    api('sistem.status', {}).then((r) => {
      if (!r.success) throw new Error(r.message);
      const s = r.data;
      this.isi(`<div class="grid g4 keep2"><div class="kpi"><div><div class="lab">Versi backend</div><div class="val">${esc(s.versi)}</div><div class="note muted">skema ${esc(s.skema)}</div></div><span class="ico bg-sage">${ic('badge-check')}</span></div>
        <div class="kpi"><div><div class="lab">Cache server</div><div class="val">${s.cache === 'HANGAT' ? 'Hangat' : 'Dingin'}</div><div class="note muted">${s.warmTerakhir ? esc(s.warmTerakhir.at.slice(11, 16)) + ' · ' + s.warmTerakhir.ms + ' ms' : '-'}</div></div><span class="ico ${s.cache === 'HANGAT' ? 'bg-sage' : 'bg-cream'}">${ic('zap')}</span></div>
        <div class="kpi"><div><div class="lab">Script Properties</div><div class="val">${s.propertiKB}<small> KB</small></div><div class="note muted">${s.propertiJumlah} kunci · batas 500 KB</div></div><span class="ico bg-indigo">${ic('lock')}</span></div>
        <div class="kpi"><div><div class="lab">Kuota email tersisa</div><div class="val">${s.kuotaEmail}</div><div class="note muted">hari ini</div></div><span class="ico bg-cream">${ic('mail')}</span></div></div>
        <div class="grid g2 mt20"><div class="card"><div class="card-h"><h3>Trigger &amp; Antrean</h3><button class="btn sm soft" data-act="segarkanSistem">${ic('refresh-cw', 's14')}Muat ulang</button></div><dl class="kv">
          <dt>Trigger aktif</dt><dd>${s.trigger.length ? s.trigger.map(esc).join(', ') : '<span class="t-coral">Belum ada — jalankan pasangTrigger()</span>'}</dd><dt>Keep-warm</dt><dd>${s.keepWarm ? 'Aktif (tiap ±5 menit)' : 'Dimatikan'}</dd>
          <dt>Antrean notifikasi</dt><dd>${s.antreanNotif ? 'Ada yang menunggu' : 'Kosong'}</dd><dt>Antrean dokumen</dt><dd>${s.antreanDokumen ? 'Sedang diproses' : 'Kosong'}</dd></dl>
          <div class="info mt16">${ic('info', 's18')}<span>Mengubah data langsung di Google Sheets? Tekan <b>Segarkan Cache Server</b> agar aplikasi membaca ulang data terbaru.</span></div>
          <div class="row wrap mt12"><button class="btn sm primary" data-act="segarkanCache">${ic('zap', 's14')}Segarkan Cache Server</button>${s.spreadsheet ? '<a class="btn sm" target="_blank" rel="noopener" href="' + esc(s.spreadsheet) + '">' + ic('file-spreadsheet', 's14') + 'Buka Database</a>' : ''}${s.folder ? '<a class="btn sm" target="_blank" rel="noopener" href="' + esc(s.folder) + '">' + ic('external-link', 's14') + 'Folder Drive</a>' : ''}</div></div>
        <div class="card"><div class="card-h"><h3>Jumlah Baris per Sheet</h3></div><div class="tbl-wrap" style="max-height:320px"><table class="tbl"><tbody>${Object.keys(s.baris).map((k) => '<tr><td>' + esc(k) + '</td><td class="num">' + fmt.angka(s.baris[k], 0) + '</td></tr>').join('')}</tbody></table></div></div></div>
        <div class="card mt20"><div class="card-h"><h3>Performa di Browser Ini</h3></div><div id="perfBox">${this.perfHtml()}</div></div>`);
    }).catch((e) => this.isi(UI.kosong(e.message, 'triangle-alert')));
  },
  perfHtml() {
    const m = {}; Perf.log.forEach((x) => { const s = m[x.aksi] || (m[x.aksi] = { n: 0, t: 0, s: 0 }); s.n++; s.t += x.total; s.s += x.server || 0; });
    const k = Object.keys(m); if (!k.length) return '<p class="muted small">Belum ada panggilan tercatat.</p>';
    return '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Aksi</th><th class="num">Panggilan</th><th class="num">Rata total (ms)</th><th class="num">Rata server (ms)</th></tr></thead><tbody>' + k.map((a) => '<tr><td>' + esc(a) + '</td><td class="num">' + m[a].n + '</td><td class="num">' + Math.round(m[a].t / m[a].n) + '</td><td class="num">' + Math.round(m[a].s / m[a].n) + '</td></tr>').join('') + '</tbody></table></div><p class="xs muted">Selisih total − server = waktu jaringan + antrean Google. Ketik <span class="code">Perf.table()</span> di console untuk detail.</p>';
  },
  tab_audit() {
    api('audit.list', { halaman: this.halA, cari: this.cariA }).then((r) => {
      if (!r.success) throw new Error(r.message);
      const d = r.data;
      this.isi(`<div class="card"><div class="row mb12"><input class="inp white pill grow" placeholder="Cari email, aksi, detail…" value="${esc(this.cariA)}" data-ketik="cariAudit"></div>
        <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Waktu</th><th>Pengguna</th><th>Aksi</th><th>Detail</th></tr></thead><tbody>${d.rows.length ? d.rows.map((x) => '<tr><td class="mono small">' + esc(x.waktu) + '</td><td class="small">' + esc(x.email) + '</td><td><span class="badge ' + (/GAGAL|DITOLAK|DARURAT/.test(x.aksi) ? 'soft-red' : '') + '">' + esc(x.aksi) + '</span></td><td class="small" style="max-width:420px;word-break:break-word">' + esc(x.detail) + '</td></tr>').join('') : '<tr><td colspan="4">' + UI.kosong('Tidak ada log.', 'list') + '</td></tr>'}</tbody></table></div>${UI.pager(d.total, d.halaman, d.per, 'halAudit')}</div>`);
    }).catch((e) => this.isi(UI.kosong(e.message, 'triangle-alert')));
  },
  aksi: {
    tab(el) { const h = Halaman.pengaturan; h.tab = el.dataset.t; history.replaceState(null, '', '#/pengaturan?tab=' + h.tab); h.buka(h.el, { tab: h.tab }); },
    simpanUmum(form) { UI.sibuk(form.querySelector('[type=submit]'), async () => { const r = await api('pengaturan.simpan', { nilai: UI.isiForm(form) }); if (!r.success) throw new Error(r.message); UI.toast(r.message, 'ok'); App.muatBoot(); }); },
    simpanRahasia(el) {
      const k = el.dataset.k, v = document.querySelector('[data-r="' + k + '"]').value.trim();
      if (!v) return UI.toast('Isi nilainya dahulu.', 'warn');
      UI.sibuk(el, async () => { const r = await api('rahasia.simpan', { kunci: k, nilai: v }); if (!r.success) throw new Error(r.message); UI.toast('Tersimpan: ' + r.data.samar, 'ok'); Halaman.pengaturan.tab_keamanan(); });
    },
    async hapusRahasia(el) { if (!(await UI.konfirmasi('Hapus', 'Hapus nilai ' + el.dataset.k + '?', 'Hapus', 'coral'))) return; UI.sibuk(el, async () => { const r = await api('rahasia.simpan', { kunci: el.dataset.k, nilai: '__HAPUS__' }); if (!r.success) throw new Error(r.message); Halaman.pengaturan.tab_keamanan(); }); },
    rotasiDarurat(form) {
      const d = UI.isiForm(form); if (d.baru !== d.ulang) return UI.toast('Ulangi sandi tidak sama.', 'err');
      UI.sibuk(form.querySelector('[type=submit]'), async () => { const r = await api('darurat.rotasi', { baru: d.baru }); if (!r.success) throw new Error(r.message); UI.toast(r.message, 'ok'); form.reset(); if (r.data && r.data.keluar) setTimeout(() => App.sesiHabis('Masuk ulang dengan sandi darurat baru.'), 1200); });
    },
    migrasi(form, e) { Halaman.pengaturan.jalankanMigrasi(form, true, form.querySelector('[data-mode="dry"]')); },
    async migrasiJalan(el) {
      const form = el.closest('form');
      if (!form.source.value.trim()) return UI.toast('Tempel URL spreadsheet lama.', 'warn');
      if (!(await UI.konfirmasi('Jalankan impor', 'Data dari spreadsheet lama akan <b>ditulis</b> ke database Lacak Kerja. Sebaiknya jalankan Pindai dulu. Lanjutkan?', 'Jalankan Impor'))) return;
      Halaman.pengaturan.jalankanMigrasi(form, false, el);
    },
    segarkanSistem(el) { UI.sibuk(el, async () => Halaman.pengaturan.tab_sistem()); },
    segarkanCache(el) { UI.sibuk(el, async () => { const r = await api('sistem.segarkan', {}); if (!r.success) throw new Error(r.message); cacheHapus(''); UI.toast('Cache server disegarkan. Data dibaca ulang dari Sheets.', 'ok'); }); },
    cariAudit(el) { const h = Halaman.pengaturan; h.cariA = el.value; h.halA = 1; h.tab_audit(); },
    halAudit(el) { const h = Halaman.pengaturan; h.halA = +el.dataset.hal; h.tab_audit(); }
  },
  jalankanMigrasi(form, dry, btn) {
    const sheets = [...form.querySelectorAll('#mgSheets input:checked')].map((i) => i.value);
    UI.sibuk(btn, async () => {
      const r = await api('migrasi.jalankan', { source: form.source.value.trim(), sheets, dryRun: dry, timpa: form.timpa.checked }, { timeout: 330000 });
      if (!r.success) throw new Error(r.message);
      this.hasilMigrasi(r.data); UI.toast(r.message, 'ok');
      if (!dry) { Store.bersihkan(); App.muatBoot(); }
    });
  }
};
