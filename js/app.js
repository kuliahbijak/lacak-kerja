/* =====================================================================
   app.js — kerangka aplikasi: login (Google / email+sandi / darurat), shell + menu per peran,
   router SPA (hash, tanpa reload), boot, pelacakan lokasi berkala (batch + antrean offline),
   persetujuan privasi, PWA (service worker + tombol pasang).
   ===================================================================== */
'use strict';
const Halaman = {};
const App = {
  boot: Store.get('boot', null), hal: null, rute: '', param: {}, installEvt: null,

  // ---------------------------------------------- mulai
  async mulai() {
    this.delegasi();
    if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => { });
    window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); this.installEvt = e; document.querySelectorAll('[data-pasang]').forEach((b) => (b.hidden = false)); });
    if (!KONFIG_OK) return this.layarKonfig();
    if (!Sesi.token) return this.layarLogin();
    this.shell();
    this.navigasi();
    window.addEventListener('hashchange', () => this.navigasi());
    await this.muatBoot();
  },
  async muatBoot(paksa) {
    try {
      const r = await api('boot', { origin: location.origin + location.pathname.replace(/\/index\.html$/, '').replace(/\/$/, '') });
      if (!r.success) throw new Error(r.message);
      this.boot = r.data; Store.set('boot', r.data);
      Sesi.simpan(Sesi.token, r.data.me);
      this.segarkanShell();
      Track.sinkron();
      if (this.hal && this.hal.onBoot) this.hal.onBoot();
    } catch (e) { if (Sesi.token) UI.toast(e.message, 'err'); }
  },
  sesiHabis(pesan) {
    if (!Sesi.token) return;
    Track.henti();
    Sesi.hapus();
    UI.toast(pesan || 'Sesi berakhir. Silakan masuk kembali.', 'warn');
    setTimeout(() => location.replace(location.pathname), 600);
  },
  async keluar(semua) {
    if (!(await UI.konfirmasi('Keluar', semua ? 'Akhiri sesi di <b>semua perangkat</b>? Anda harus masuk ulang di setiap perangkat.' : 'Keluar dari Lacak Kerja di perangkat ini?' + (Track.aktif ? '<br><br><b>Perhatian:</b> pelacakan lokasi akan berhenti.' : ''), 'Keluar', 'coral'))) return;
    if (semua) { try { await api('auth.keluarSemua', {}); } catch (e) { } }
    Track.henti(); Sesi.hapus(); Store.del('pingq');
    location.replace(location.pathname);
  },

  // ---------------------------------------------- layar konfigurasi & login
  layarKonfig() {
    document.getElementById('app').innerHTML = '<div class="login-wrap"><div class="card" style="max-width:560px"><div class="row"><div class="brand-logo">' + ic('map-pin', 's22') + '</div><h2 style="margin:0">Konfigurasi belum lengkap</h2></div><p class="muted">Berkas <span class="code">js/config.js</span> belum berisi alamat server (URL Web App Apps Script yang berakhiran <span class="code">/exec</span>).</p><div class="info warn">Buka js/config.js, ganti nilai GAS_URL dengan URL /exec dari langkah Deploy, simpan, lalu kirim ulang ke GitHub (git add . → git commit → git push).</div></div></div>';
  },
  layarLogin() {
    warmUp('pub');
    const darurat = location.hash === '#darurat';
    const slides = [
      { j: 'Presensi Akurat dengan GPS & Selfie', p: 'Validasi kehadiran real-time dalam radius kantor yang aman.' },
      { j: 'Pantau Tim Lapangan Secara Langsung', p: 'Live map, riwayat rute, dan log kunjungan klien dalam satu layar.' },
      { j: 'Rekap Otomatis Siap Payroll', p: 'Laporan bulanan, slip gaji, dan surat keterangan kerja sekali klik.' }
    ];
    const org = (this.boot && this.boot.setelan && this.boot.setelan.NAMA_ORGANISASI) || Store.get('org', '') || '';
    document.getElementById('app').innerHTML = `
    <div class="login-wrap"><div class="login">
      <div class="art">
        <div class="row between"><span class="badge" style="background:#fff"><span class="d" style="color:var(--sage)"></span>Lacak Kerja v1.0</span>
          <div class="row"><button class="btn icon sm" data-act="slide" data-d="-1" aria-label="Sebelumnya">${ic('chevron-left', 's16')}</button><button class="btn icon sm" data-act="slide" data-d="1" aria-label="Berikutnya">${ic('chevron-right', 's16')}</button></div></div>
        <div class="slide">
          <div class="demo"><div class="row"><span class="avatar lg" style="background:var(--sage-soft);color:var(--sage-deep)">AR</span><div class="grow"><b>Andi Rahmawan</b><div class="small muted">Staff Operasional</div></div><span class="badge solid-green">Hadir</span></div>
            <div class="box mt12" style="background:#F7F8F8"><div class="row between small"><span class="row gap4 muted">${ic('map-pin', 's14')} Kantor Pusat</span><b>08:02 WIB</b></div><div class="progress mt8"><i style="width:64%"></i></div><div class="row between xs mt8"><span class="muted">Radius GPS: <b style="color:var(--ink)">18m / 50m</b></span><span class="t-sage">Terverifikasi Selfie</span></div></div></div>
          <h3 id="slJ">${slides[0].j}</h3><p id="slP">${slides[0].p}</p>
          <div class="dots">${slides.map((s, i) => '<i class="' + (i ? '' : 'on') + '" data-act="slide" data-i="' + i + '"></i>').join('')}</div>
        </div>
      </div>
      <div class="form">
        <div class="row"><div class="brand-logo">${ic('map-pin', 's22')}</div><b style="font-size:20px">Lacak Kerja</b></div>
        <h2>${darurat ? 'Akses Darurat' : 'Selamat Datang Kembali!'}</h2>
        <p class="muted" style="margin:0 0 22px">${darurat ? 'Khusus admin saat login Google/sandi belum tersedia.' : 'Masuk menggunakan akun perusahaan Anda' + (org ? ' · ' + esc(org) : '')}</p>
        <form id="fLogin" class="grid" style="gap:14px" autocomplete="on">
          <div class="field"><label for="lgUser">${darurat ? 'Nama Pengguna' : 'Email Perusahaan'}</label><input class="inp white" id="lgUser" name="user" ${darurat ? 'value="darurat" autocomplete="username"' : 'type="email" placeholder="nama@perusahaan.com" autocomplete="email"'} required></div>
          <div class="field"><label for="lgPass">Kata Sandi</label><div class="rel"><input class="inp white" id="lgPass" name="pass" type="password" placeholder="Masukkan kata sandi" autocomplete="current-password" required style="padding-right:48px"><button type="button" class="btn icon sm ghost" data-act="lihatSandi" style="position:absolute;right:6px;top:5px" aria-label="Tampilkan sandi">${ic('eye', 's18')}</button></div></div>
          <div class="row between small"><label class="row gap4" style="cursor:pointer"><input type="checkbox" name="ingat" checked> Ingat saya</label>${darurat ? '<a href="#" data-act="loginBiasa">Kembali ke login biasa</a>' : '<a href="#" data-act="lupaSandi">Lupa kata sandi?</a>'}</div>
          <button class="btn primary lg block" type="submit" id="btnMasuk">Masuk</button>
        </form>
        ${darurat ? '' : '<div class="or mt12">atau</div><div class="gsi-box mt8" id="gsiBox"><button class="btn block lg" data-act="googleInfo">' + '<svg width="18" height="18" viewBox="0 0 48 48"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9 3.5l6.7-6.7C35.6 2.4 30.2 0 24 0 14.6 0 6.6 5.4 2.6 13.2l7.8 6.1C12.3 13.6 17.6 9.5 24 9.5z"/><path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.5 5.8c4.4-4.1 7.1-10.1 7.1-17.5z"/><path fill="#FBBC05" d="M10.4 28.7c-.5-1.4-.8-3-.8-4.7s.3-3.2.8-4.7l-7.8-6.1C1 16.6 0 20.2 0 24s1 7.4 2.6 10.8l7.8-6.1z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.5-5.8c-2.1 1.4-4.8 2.3-8.4 2.3-6.4 0-11.7-4.1-13.6-9.8l-7.8 6.1C6.6 42.6 14.6 48 24 48z"/></svg> Masuk dengan Google</button></div>'}
        <p class="small muted" style="text-align:center;margin-top:16px">Gunakan email perusahaan yang terdaftar di sistem HRD.</p>
      </div>
    </div></div>`;
    let si = 0;
    App.aksi.slide = (el) => { si = el.dataset.i !== undefined ? +el.dataset.i : (si + +el.dataset.d + slides.length) % slides.length; document.getElementById('slJ').textContent = slides[si].j; document.getElementById('slP').textContent = slides[si].p; document.querySelectorAll('.dots i').forEach((d, i) => d.classList.toggle('on', i === si)); };
    App.aksi.loginBiasa = (el, e) => { e.preventDefault(); location.hash = ''; this.layarLogin(); };
    App.aksi.lupaSandi = (el, e) => { e.preventDefault(); UI.modal({ judul: 'Lupa kata sandi?', isi: '<p>Minta Admin/HRD mereset sandi Anda dari menu <b>Kelola → Pegawai</b>. Sandi baru dikirim lewat WhatsApp/email bila notifikasi aktif.</p><p class="muted">Bila akun Google Anda sama dengan email terdaftar, Anda juga bisa memakai <b>Masuk dengan Google</b>.</p>', kaki: '<button class="btn primary" data-tutup>Mengerti</button>' }); };
    App.aksi.googleInfo = () => UI.toast('Login Google belum diaktifkan Admin. Gunakan email & sandi.', 'warn');
    document.getElementById('fLogin').addEventListener('submit', (e) => {
      e.preventDefault();
      const f = UI.isiForm(e.target), btn = document.getElementById('btnMasuk');
      UI.sibuk(btn, async () => {
        const origin = location.origin + location.pathname.replace(/\/index\.html$/, '').replace(/\/$/, '');
        const r = darurat ? await api('auth.darurat', { username: f.user, password: f.pass, origin }) : await api('auth.sandi', { email: f.user, password: f.pass, ingat: f.ingat, origin });
        if (!r.success) throw new Error(r.message);
        this.setelahLogin(r.data);
      });
    });
    if (!darurat) this.siapkanGoogle();
  },
  async siapkanGoogle() {
    try {
      const r = await api('auth.config', {});
      if (!r.success) return;
      if (r.data.org) Store.set('org', r.data.org);
      if (!r.data.googleClientId) return;
      await muatScript('https://accounts.google.com/gsi/client');
      google.accounts.id.initialize({
        client_id: r.data.googleClientId, auto_select: false, cancel_on_tap_outside: true,
        callback: (resp) => UI.sibuk(null, async () => {
          UI.toast('Memverifikasi akun Google…');
          const x = await api('auth.google', { idToken: resp.credential, ingat: true, origin: location.origin + location.pathname.replace(/\/index\.html$/, '').replace(/\/$/, '') });
          if (!x.success) throw new Error(x.message);
          this.setelahLogin(x.data);
        })
      });
      const box = document.getElementById('gsiBox');
      if (box) { box.innerHTML = ''; google.accounts.id.renderButton(box, { theme: 'outline', size: 'large', shape: 'pill', text: 'signin_with', width: Math.min(400, box.clientWidth || 320), locale: 'id' }); }
    } catch (e) { }
  },
  setelahLogin(d) {
    Sesi.simpan(d.token, d.me);
    Store.del('boot'); this.boot = null;
    if (location.hash === '#darurat') history.replaceState(null, '', location.pathname);
    location.hash = '#/dashboard';
    this.shell(); this.navigasi();
    window.addEventListener('hashchange', () => this.navigasi());
    this.muatBoot();
    if (d.me && !d.me.punyaSandi && !d.me.darurat) setTimeout(() => UI.toast('Tips: buat kata sandi di menu Akun agar bisa masuk tanpa Google.', 'warn', 6000), 2500);
    if (d.me && d.me.darurat) setTimeout(() => UI.toast('Anda masuk dengan akses darurat. Segera ganti sandinya di Pengaturan → Keamanan.', 'warn', 7000), 1500);
  },

  // ---------------------------------------------- menu
  menu() {
    const p = Sesi.peran(), b = this.boot || {}, bd = b.badge || {};
    const m = [{ r: 'dashboard', l: 'Dashboard', i: 'layout-grid' },
      { r: 'absen', l: 'Absensi', i: 'timer', sub: [{ r: 'absen', l: 'Absen Masuk/Pulang' }, { r: 'riwayat', l: 'Riwayat & Rute' }, { r: 'kunjungan', l: 'Kunjungan Klien' }] }];
    if (p !== 'Pegawai') m.push({ r: 'livemap', l: 'Live Map', i: 'navigation', live: true });
    m.push({ r: 'pengajuan', l: 'Pengajuan', i: 'calendar-days', cnt: (bd.menunggu || 0) + (bd.keputusanBaru || 0) });
    if (p !== 'Pegawai') m.push({ r: 'laporan', l: 'Laporan & Rekap', i: 'chart-column' });
    m.push({ r: 'dokumen', l: p === 'Admin' ? 'Dokumen & Surat' : 'Dokumen Saya', i: 'file-text' });
    if (p === 'Admin') m.push({ g: 'Admin / HRD' }, { r: 'kelola', l: 'Kelola Lokasi & Shift', i: 'map-pin' }, { r: 'notifikasi', l: 'WhatsApp & Notifikasi', i: 'message-circle' }, { r: 'crm', l: 'CRM Kontak', i: 'contact' }, { r: 'pengaturan', l: 'Pengaturan', i: 'settings' });
    m.push({ r: 'akun', l: 'Akun Saya', i: 'user' });
    return m;
  },
  shell() {
    const me = Sesi.me || {};
    document.getElementById('app').innerHTML = `
    <div class="shell">
      <aside class="sidebar" id="sidebar">
        <div class="brand"><div class="brand-logo">${ic('map-pin', 's22')}</div><div><b>Lacak<br>Kerja</b><small>Presensi &amp; GPS</small></div></div>
        <div class="profile" data-nav="akun">${UI.avatar(me.nama, me.foto, 'lg avatar-dot')}<div class="grow"><b class="ellipsis" id="sbNama">${esc(me.nama || '')}</b><small id="sbJab">${esc(me.jabatan || me.peran || '')}</small></div></div>
        <nav class="nav" id="nav"></nav>
        <div class="quick"><div class="qi">${ic('camera', 's22')}</div><b>Absen Cepat</b><small>Validasi GPS Real-time</small><button class="btn" data-act="absenCepat">${ic('plus', 's18')}<span>Buka Kamera</span></button></div>
      </aside>
      <div class="scrim" id="scrim" hidden data-act="tutupMenu"></div>
      <main class="main"><div class="floating">
        <div class="mtop"><button class="btn icon sm soft" data-act="bukaMenu" aria-label="Menu">${ic('menu', 's18')}</button><h2 id="mJudul">Lacak Kerja</h2><span id="mBadge"></span><button class="btn icon sm soft rel" data-act="lonceng" aria-label="Notifikasi">${ic('bell', 's18')}<span class="ping" id="mPing" hidden></span></button></div>
        <header class="topbar">
          <span id="hbAktif"></span><span id="hbGeo"></span>
          <div class="search"><span>${ic('search', 's18')}</span><input id="cari" placeholder="Cari menu${Sesi.atasan() ? ', pegawai' : ''}…" autocomplete="off" aria-label="Cari"><div class="popover" id="cariHasil" hidden style="top:48px;left:0;right:auto;width:100%"></div></div>
          <span class="spacer"></span>
          <div class="rel"><button class="btn icon" data-act="lonceng" aria-label="Notifikasi">${ic('bell', 's18')}<span class="ping" id="hPing" hidden></span></button><div class="popover" id="pop" hidden></div></div>
          <button class="btn primary" data-act="absenCepat" id="hbAbsen">${ic('locate-fixed', 's18')}<span>+ Absen Sekarang</span></button>
          <button class="btn icon" data-act="keluar" aria-label="Keluar" style="color:var(--coral)">${ic('log-out', 's18')}</button>
        </header>
        <section class="page" id="page"></section>
        <div class="statusbar" id="statusbar"></div>
      </div></main>
      <nav class="bnav" id="bnav">
        <button data-nav="dashboard">${ic('house', 's22')}Beranda</button>
        <button data-nav="riwayat">${ic('history', 's22')}Riwayat</button>
        <button class="fab" id="fab" data-act="absenCepat" aria-label="Absen">${ic('fingerprint', 's26')}</button>
        <button data-nav="pengajuan">${ic('calendar-days', 's22')}Pengajuan<span class="cnt" id="bnCnt" hidden></span></button>
        <button data-act="bukaMenu">${ic('menu', 's22')}Menu</button>
      </nav>
    </div>`;
    this.segarkanShell();
    const cari = document.getElementById('cari');
    cari.addEventListener('input', () => this.cari(cari.value));
    cari.addEventListener('focus', () => { this.cari(cari.value); if (Sesi.atasan()) swr('tim', 'tim.list', {}, null, { maxAge: 300 }).catch(() => { }); });
    cari.addEventListener('keydown', (e) => { if (e.key === 'Enter') { const a = document.querySelector('#cariHasil [data-nav], #cariHasil [data-href]'); if (a) a.click(); } if (e.key === 'Escape') cari.blur(); });
    document.addEventListener('click', (e) => { if (!e.target.closest('.search')) document.getElementById('cariHasil').hidden = true; if (!e.target.closest('[data-act="lonceng"]') && !e.target.closest('#pop')) { const p = document.getElementById('pop'); if (p) p.hidden = true; } });
  },
  segarkanShell() {
    const nav = document.getElementById('nav'); if (!nav) return;
    const b = this.boot || {}, st = b.status || {}, me = Sesi.me || {};
    nav.innerHTML = this.menu().map((m) => m.g ? '<div class="nav-group">' + esc(m.g) + '</div>'
      : '<button class="nav-item" data-nav="' + m.r + '" data-menu="' + m.r + '">' + ic(m.i) + '<span>' + esc(m.l) + '</span>' + (m.sub ? ic('chevron-down', 's16 hide-m') : '') + (m.live ? '<em class="live-tag">LIVE</em>' : '') + (m.cnt ? '<b class="cnt">' + m.cnt + '</b>' : '') + '</button>' +
        (m.sub ? '<div class="nav-sub">' + m.sub.map((s) => '<button class="nav-item" data-nav="' + s.r + '" data-menu="' + s.r + '"><span>' + esc(s.l) + '</span></button>').join('') + '</div>' : '')).join('');
    document.getElementById('sbNama').textContent = me.nama || '';
    document.getElementById('sbJab').textContent = me.jabatan || me.peran || '';
    const ab = document.getElementById('hbAktif');
    if (Sesi.atasan()) ab.innerHTML = '<span class="badge red">' + (b.aktif || 0) + ' Pegawai Aktif</span>';
    else ab.innerHTML = st.masuk ? '<span class="badge ' + (st.pulang ? 'green' : 'red') + '">' + (st.pulang ? 'Pulang ' + fmt.jam(st.pulang.w) : 'Hadir ' + fmt.jam(st.masuk.w)) + '</span>' : '<span class="badge soft-red">Belum Absen</span>';
    const sudah = st.masuk && !st.pulang, selesai = st.masuk && st.pulang;
    const hb = document.getElementById('hbAbsen');
    hb.innerHTML = ic(selesai ? 'circle-check' : 'locate-fixed', 's18') + '<span>' + (selesai ? 'Absensi Selesai' : sudah ? 'Absen Pulang' : '+ Absen Sekarang') + '</span>';
    hb.className = 'btn ' + (sudah ? 'indigo' : 'primary');
    const fab = document.getElementById('fab'); if (fab) fab.classList.toggle('pulang', !!sudah);
    const n = ((b.badge || {}).menunggu || 0) + ((b.badge || {}).keputusanBaru || 0);
    ['hPing', 'mPing'].forEach((id) => { const e = document.getElementById(id); if (e) e.hidden = !n; });
    const bc = document.getElementById('bnCnt'); if (bc) { bc.hidden = !n; bc.textContent = n; }
    this.badgeGeo();
    this.tandaiMenu();
    this.statusbar();
  },
  badgeGeo() {
    const el = document.getElementById('hbGeo'); if (!el) return;
    const g = Geo.last, lok = (this.boot || {}).lokasi || [];
    if (!g) { el.innerHTML = '<span class="badge"><span class="d" style="color:var(--grey)"></span>GPS belum aktif</span>'; return; }
    const t = Geo.terdekat(g, lok);
    el.innerHTML = t && t.dalam ? '<span class="badge green"><span class="d"></span>Radius Kantor Aman</span>' : '<span class="badge indigo"><span class="d"></span>Di luar radius' + (t ? ' · ' + fmt.meter(t.jarak) : '') + '</span>';
  },
  statusbar() {
    const el = document.getElementById('statusbar'); if (!el) return;
    const g = Geo.last, q = Track.q.length;
    el.innerHTML = Track.aktif
      ? '<span class="dot on"></span><b>Live Geolocation Tracking aktif</b><span class="muted hide-m">— Jangan tutup tab browser selama jam operasional kerja</span><span class="spacer grow"></span>' + (q ? '<span class="badge cream">' + q + ' ping antre</span>' : '') + '<span class="row gap4">' + ic('satellite', 's16') + 'Akurasi GPS: ' + (g ? '± ' + g.acc + ' meter' : '…') + '</span><a href="#" data-act="diagnostik" class="t-indigo bold">Diagnostik Sensor</a>'
      : '<span class="dot"></span><b>Pelacakan nonaktif</b><span class="muted">— dimulai otomatis setelah Absen Masuk dan berhenti setelah Absen Pulang.</span><span class="spacer grow"></span><a href="#" data-act="diagnostik" class="t-indigo bold">Diagnostik Sensor</a>';
  },
  tandaiMenu() {
    document.querySelectorAll('[data-menu]').forEach((e) => e.classList.toggle('on', e.dataset.menu === this.rute));
    document.querySelectorAll('.bnav [data-nav]').forEach((e) => e.classList.toggle('on', e.dataset.nav === this.rute));
  },
  cari(q) {
    const box = document.getElementById('cariHasil'); q = q.trim().toLowerCase();
    const menu = [];
    this.menu().forEach((m) => { if (m.r) menu.push(m); (m.sub || []).forEach((s) => menu.push(Object.assign({ i: 'chevron-right' }, s))); });
    const hm = menu.filter((m) => !q || m.l.toLowerCase().includes(q)).slice(0, 6);
    let peg = [];
    if (Sesi.atasan() && q.length >= 2) { const t = Store.get('c_tim', null); peg = ((t && t.d.pegawai) || []).filter((p) => (p.nama + ' ' + p.id + ' ' + p.divisi).toLowerCase().includes(q)).slice(0, 6); }
    box.innerHTML = hm.map((m) => '<div class="li click" data-nav="' + m.r + '"><span class="ib bg-grey" style="width:36px;height:36px">' + ic(m.i || 'chevron-right', 's16') + '</span><b>' + esc(m.l) + '</b></div>').join('') +
      peg.map((p) => '<div class="li click" data-href="#/riwayat?id=' + encodeURIComponent(p.id) + '">' + UI.avatar(p.nama, p.foto) + '<div class="grow"><b>' + esc(p.nama) + '</b><div class="s">' + esc(p.divisi) + ' · ' + esc(p.status) + '</div></div></div>').join('') || '<div class="muted small" style="padding:10px">Tidak ditemukan.</div>';
    box.hidden = false;
  },

  // ---------------------------------------------- router
  navigasi() {
    const h = location.hash.replace(/^#\/?/, '') || 'dashboard', bag = h.split('?'), rute = bag[0] || 'dashboard';
    const param = {}; new URLSearchParams(bag[1] || '').forEach((v, k) => (param[k] = v));
    const def = Halaman[rute];
    if (!def || (def.peran && def.peran.indexOf(Sesi.peran()) < 0)) { location.hash = '#/dashboard'; return; }
    if (this.hal && this.hal.keluar) try { this.hal.keluar(); } catch (e) { }
    this.rute = rute; this.param = param; this.hal = def;
    const el = document.getElementById('page');
    el.innerHTML = '';
    document.getElementById('mJudul').textContent = def.judul;
    document.title = def.judul + ' · Lacak Kerja';
    this.tandaiMenu();
    this.aksi.tutupMenu();
    window.scrollTo(0, 0);
    if (Sesi.admin() && def.warm !== false) warmUp('admin');
    try { def.buka(el, param); } catch (e) { console.error(e); el.innerHTML = UI.kosong('Gagal membuka halaman: ' + e.message, 'triangle-alert'); }
  },
  ke(rute) { location.hash = '#/' + rute; },

  // ---------------------------------------------- delegasi event
  aksi: {
    bukaMenu() { document.getElementById('sidebar').classList.add('open'); document.getElementById('scrim').hidden = false; },
    tutupMenu() { const s = document.getElementById('sidebar'); if (s) s.classList.remove('open'); const sc = document.getElementById('scrim'); if (sc) sc.hidden = true; },
    keluar() { App.keluar(false); },
    lihatSandi(el) { const i = el.parentNode.querySelector('input'); i.type = i.type === 'password' ? 'text' : 'password'; el.innerHTML = ic(i.type === 'password' ? 'eye' : 'eye-off', 's18'); },
    absenCepat() { if (App.rute === 'absen' && Halaman.absen.mulaiAbsen) Halaman.absen.mulaiAbsen(); else { App.ke('absen'); setTimeout(() => Halaman.absen.mulaiAbsen && Halaman.absen.mulaiAbsen(true), 350); } },
    lonceng(el) {
      const b = App.boot || {}, bd = b.badge || {}, pop = document.getElementById('pop');
      const item = [];
      if (bd.menunggu) item.push('<div class="li click" data-href="#/pengajuan?tab=tim"><span class="ib bg-cream">' + ic('calendar-check') + '</span><div class="grow"><b>' + bd.menunggu + ' pengajuan menunggu</b><div class="s">Perlu persetujuan Anda</div></div></div>');
      if (bd.keputusanBaru) item.push('<div class="li click" data-href="#/pengajuan"><span class="ib bg-sage">' + ic('badge-check') + '</span><div class="grow"><b>' + bd.keputusanBaru + ' pengajuan diputuskan</b><div class="s">7 hari terakhir</div></div></div>');
      const st = b.status || {};
      if (st.hariKerja && !st.masuk && !st.cuti) item.push('<div class="li click" data-act="absenCepat"><span class="ib bg-coral">' + ic('fingerprint') + '</span><div class="grow"><b>Anda belum absen masuk</b><div class="s">' + esc(fmt.tglPanjang(st.hariIni)) + '</div></div></div>');
      if (Track.q.length) item.push('<div class="li"><span class="ib bg-indigo">' + ic('wifi-off') + '</span><div class="grow"><b>' + Track.q.length + ' titik lokasi menunggu dikirim</b><div class="s">Akan terkirim otomatis saat online</div></div></div>');
      if (window.innerWidth < 768) { UI.modal({ judul: 'Notifikasi', isi: item.join('') || UI.kosong('Tidak ada notifikasi baru.', 'bell') }); return; }
      pop.innerHTML = '<div class="row between" style="padding:6px 8px 10px"><b>Notifikasi</b><button class="btn sm soft" data-act="segarkanBoot">' + ic('refresh-cw', 's14') + 'Segarkan</button></div>' + (item.join('') || UI.kosong('Tidak ada notifikasi baru.', 'bell'));
      pop.hidden = !pop.hidden;
    },
    async segarkanBoot(el) { await UI.sibuk(el, () => App.muatBoot(true)); },
    diagnostik(el, e) { e && e.preventDefault(); Track.diagnostik(); },
    async pasang() {
      if (App.installEvt) { App.installEvt.prompt(); const r = await App.installEvt.userChoice; if (r.outcome === 'accepted') { UI.toast('Lacak Kerja dipasang di perangkat Anda.', 'ok'); document.querySelectorAll('[data-pasang]').forEach((b) => (b.hidden = true)); } App.installEvt = null; return; }
      const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
      UI.modal({ judul: 'Pasang Aplikasi', isi: ios ? '<ol><li>Buka situs ini di <b>Safari</b>.</li><li>Ketuk tombol <b>Bagikan ⬆</b>.</li><li>Pilih <b>Tambahkan ke Layar Utama</b> → <b>Tambah</b>.</li></ol>' : '<ol><li>Buka menu browser <b>⋮</b> (Chrome/Edge).</li><li>Pilih <b>Instal aplikasi</b> atau <b>Tambahkan ke layar utama</b>.</li></ol><p class="muted small">Bila menu tidak muncul, aplikasi mungkin sudah terpasang.</p>', kaki: '<button class="btn primary" data-tutup>Mengerti</button>' });
    }
  },
  delegasi() {
    document.addEventListener('click', (e) => {
      const nav = e.target.closest('[data-nav]');
      if (nav) { e.preventDefault(); App.ke(nav.dataset.nav); document.getElementById('cariHasil') && (document.getElementById('cariHasil').hidden = true); return; }
      const hr = e.target.closest('[data-href]');
      if (hr) { e.preventDefault(); location.hash = hr.dataset.href; const p = document.getElementById('pop'); if (p) p.hidden = true; document.querySelectorAll('.modal-bg').forEach((m) => m.remove()); return; }
      const a = e.target.closest('[data-act]');
      if (!a) return;
      const n = a.dataset.act, fn = (App.hal && App.hal.aksi && App.hal.aksi[n]) || App.aksi[n];
      if (fn) { if (a.tagName === 'A') e.preventDefault(); fn.call(App.hal || App, a, e); }
    });
    document.addEventListener('change', (e) => {
      const a = e.target.closest('[data-ubah]'); if (!a) return;
      const fn = App.hal && App.hal.aksi && App.hal.aksi[a.dataset.ubah]; if (fn) fn.call(App.hal, a, e);
    });
    document.addEventListener('submit', (e) => {
      const f = e.target.closest('form[data-kirim]'); if (!f) return;
      e.preventDefault();
      const fn = App.hal && App.hal.aksi && App.hal.aksi[f.dataset.kirim]; if (fn) fn.call(App.hal, f, e);
    });
    let tIn;
    document.addEventListener('input', (e) => {
      const a = e.target.closest('[data-ketik]'); if (!a) return;
      clearTimeout(tIn); tIn = setTimeout(() => { const fn = App.hal && App.hal.aksi && App.hal.aksi[a.dataset.ketik]; if (fn) fn.call(App.hal, a, e); }, 350);
    });
    Geo.subs.add(() => { App.badgeGeo(); if (Track.aktif) App.statusbar(); });
  }
};

// ============================================================
// PELACAKAN (F-09, F-10, F-13): ping berkala selama Clocked-In & tab terbuka
// ============================================================
const Track = {
  aktif: false, timer: null, q: Store.get('pingq', []), kirimJalan: false, wake: null,
  setuju() { return !!Store.get('consent_' + (Sesi.me || {}).id, false); },
  sinkron() {
    const st = (App.boot || {}).status || {};
    if (st.clockedIn && this.setuju()) this.mulai(); else if (!st.clockedIn) this.henti();
  },
  interval() { const n = Number(((App.boot || {}).setelan || {}).INTERVAL_PING_MENIT || 5); return Math.min(10, Math.max(5, n)) * 60000; },
  mulai() {
    if (this.aktif) return;
    this.aktif = true;
    Geo.pantau();
    clearInterval(this.timer);
    this.timer = setInterval(() => this.ambil(), this.interval());
    setTimeout(() => this.ambil(true), 2500);
    App.statusbar();
  },
  henti() {
    if (!this.aktif) return;
    this.aktif = false; clearInterval(this.timer); this.timer = null; Geo.henti();
    if (this.wake) { try { this.wake.release(); } catch (e) { } this.wake = null; }
    App.statusbar();
  },
  ambil(segera) {
    const g = Geo.last;
    const simpan = (p) => { this.q.push({ ts: Date.now(), lat: +p.lat.toFixed(7), lng: +p.lng.toFixed(7), acc: p.acc }); if (this.q.length > 400) this.q = this.q.slice(-400); Store.set('pingq', this.q); App.statusbar(); if (segera || this.q.length >= 2) this.kirim(); };
    if (g && Date.now() - g.ts < 120000) simpan(g); else Geo.satu({ maximumAge: 30000 }).then(simpan).catch(() => { });
  },
  async kirim() {
    if (this.kirimJalan || !this.q.length || !navigator.onLine || !Sesi.token) return;
    this.kirimJalan = true;
    const batch = this.q.slice(0, 60);
    try {
      const r = await api('ping.kirim', { pings: batch });
      if (r.success) {
        this.q = this.q.slice(batch.length); Store.set('pingq', this.q);
        if (r.data && r.data.stop) { this.q = []; Store.set('pingq', []); this.henti(); }
      }
    } catch (e) { } finally { this.kirimJalan = false; App.statusbar(); }
  },
  beacon() {
    if (!this.q.length || !Sesi.token || !navigator.sendBeacon) return;
    const ok = navigator.sendBeacon(GAS_URL, new Blob([JSON.stringify({ action: 'ping.kirim', token: Sesi.token, data: { pings: this.q.slice(0, 60) } })], { type: 'text/plain;charset=utf-8' }));
    if (ok) { this.q = this.q.slice(60); Store.set('pingq', this.q); }
  },
  async jagaLayar(on) {
    try {
      if (on && 'wakeLock' in navigator) { this.wake = await navigator.wakeLock.request('screen'); UI.toast('Layar dijaga tetap menyala selama tab terbuka.', 'ok'); }
      else if (this.wake) { await this.wake.release(); this.wake = null; }
    } catch (e) { UI.toast('Perangkat tidak mendukung penjaga layar.', 'warn'); }
  },
  async diagnostik() {
    const izinLok = await Geo.izin();
    let izinCam = 'unknown'; try { izinCam = (await navigator.permissions.query({ name: 'camera' })).state; } catch (e) { }
    const g = Geo.last, lbl = { granted: '✅ Diizinkan', denied: '⛔ Ditolak', prompt: '❔ Belum ditanya', unknown: '—' };
    const m = UI.modal({ judul: 'Diagnostik Sensor', isi: `<dl class="kv">
      <dt>Izin lokasi</dt><dd>${lbl[izinLok] || izinLok}</dd><dt>Izin kamera</dt><dd>${lbl[izinCam] || izinCam}</dd>
      <dt>HTTPS</dt><dd>${location.protocol === 'https:' ? '✅ Aman' : '⛔ Tidak (GPS & kamera diblokir)'}</dd>
      <dt>Koordinat</dt><dd>${g ? g.lat.toFixed(6) + ', ' + g.lng.toFixed(6) : '—'}</dd><dt>Akurasi</dt><dd>${g ? '± ' + g.acc + ' m' : '—'}</dd>
      <dt>Fix terakhir</dt><dd>${g ? fmt.relatif(g.ts) : '—'}</dd><dt>Pelacakan</dt><dd>${this.aktif ? 'Aktif · tiap ' + this.interval() / 60000 + ' menit' : 'Nonaktif'}</dd>
      <dt>Antrean ping</dt><dd>${this.q.length} titik ${navigator.onLine ? '' : '(offline)'}</dd><dt>Koneksi</dt><dd>${navigator.onLine ? 'Online' : 'Offline'}</dd>
      <dt>Persetujuan privasi</dt><dd>${this.setuju() ? '✅ Sudah' : 'Belum'}</dd></dl>
      <div class="info mt16">${ic('info', 's18')}<span>Pelacakan browser berhenti bila layar dikunci atau tab ditutup. Biarkan tab tetap terbuka, atau pasang sebagai aplikasi (PWA) dan aktifkan "Jaga layar menyala".</span></div>`,
      kaki: '<button class="btn soft" data-cek>' + ic('crosshair', 's18') + 'Uji GPS sekarang</button>' + ('wakeLock' in navigator ? '<button class="btn soft" data-wake>' + ic('sun', 's18') + (this.wake ? 'Matikan penjaga layar' : 'Jaga layar menyala') + '</button>' : '') + '<button class="btn primary" data-tutup>Tutup</button>' });
    m.$('[data-cek]').onclick = (e) => UI.sibuk(e.currentTarget, async () => { const p = await Geo.satu({ maximumAge: 0 }); UI.toast('GPS OK: ±' + p.acc + ' m', 'ok'); m.tutup(); this.diagnostik(); });
    const w = m.$('[data-wake]'); if (w) w.onclick = () => { this.jagaLayar(!this.wake); m.tutup(); };
  }
};
window.addEventListener('online', () => Track.kirim());
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') Track.beacon(); else { Track.kirim(); if (Track.wake === null && Store.get('wake', false) && Track.aktif) Track.jagaLayar(true); } });
window.addEventListener('pagehide', () => Track.beacon());

/** Persetujuan privasi pertama kali (F-13). Mengembalikan true bila disetujui. */
function mintaPersetujuan() {
  if (Track.setuju()) return Promise.resolve(true);
  const teks = ((App.boot || {}).setelan || {}).TEKS_PRIVASI || 'Lacak Kerja memakai lokasi GPS dan kamera Anda hanya untuk validasi absensi dan pemantauan selama jam kerja.';
  return new Promise((res) => {
    let ok = false;
    const m = UI.modal({ judul: 'Persetujuan Privasi', kunci: true, isi: `<div class="geo-ring" style="color:var(--sage)"><div class="gi">${ic('shield-check', 's32')}</div></div>
      <p style="font-size:15px">${esc(teks)}</p>
      <ul class="small muted" style="padding-left:18px"><li>Lokasi dikirim berkala (tiap 5–10 menit) <b>hanya setelah Absen Masuk</b> dan berhenti otomatis setelah Absen Pulang.</li><li>Selfie diambil langsung dari kamera (bukan galeri) dan diberi watermark waktu & lokasi.</li><li>Browser akan meminta izin <b>Lokasi</b> dan <b>Kamera</b> — pilih <b>Izinkan</b>.</li></ul>`,
      kaki: '<button class="btn soft" data-tutup>Nanti</button><button class="btn primary" data-ok>' + ic('check', 's18') + 'Saya Setuju & Izinkan</button>', onTutup: () => res(ok) });
    m.$('[data-ok]').onclick = async () => {
      Store.set('consent_' + (Sesi.me || {}).id, nowIso());
      ok = true; m.tutup();
      Geo.satu().catch((e) => UI.toast(e.message, 'err', 7000));
    };
  });
}
function nowIso() { return new Date().toISOString(); }

document.addEventListener('DOMContentLoaded', () => App.mulai());
