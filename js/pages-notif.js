/* =====================================================================
   pages-notif.js — WhatsApp & Notifikasi (Blast per batch 10/20/50, Antrean & Riwayat,
   Konfigurasi + matriks event × kanal) dan CRM Kontak (Nama · Email · WhatsApp).
   ===================================================================== */
'use strict';
function badgeWA(s) { return s === 'Terdaftar' ? '<span class="badge green tiny">✓ WA</span>' : s === 'Tidak Terdaftar' ? '<span class="badge soft-red tiny">✕ bukan WA</span>' : '<span class="badge tiny">? belum dicek</span>'; }

Halaman.notifikasi = {
  judul: 'WhatsApp & Notifikasi', peran: ['Admin'],
  buka(el, q) {
    this.el = el; this.tab = q.tab || this.tab || 'blast';
    this.aud = this.aud || null; this.pesan = this.pesan || 'Halo {nama},\n\n'; this.batch = this.batch || 20; this.jeda = this.jeda || '5'; this.hanyaWA = this.hanyaWA || false;
    if (q.penerima) { try { this.aud = { rows: JSON.parse(sessionStorage.getItem('blastPenerima') || '[]'), ringkas: null }; this.tab = 'blast'; } catch (e) { } }
    el.innerHTML = `<div class="ph"><div><h1>WhatsApp &amp; Notifikasi</h1><p>Notifikasi otomatis (WA Fonnte + Email) lewat antrean, blast WhatsApp per batch, dan pengaturan kanal.</p></div></div>
      <div class="seg mb12">${[['blast', '📣 Blast WhatsApp'], ['antrean', '📬 Antrean & Riwayat'], ['konfig', '⚙️ Konfigurasi']].map((x) => '<button class="' + (this.tab === x[0] ? 'on' : '') + '" data-act="tab" data-t="' + x[0] + '">' + x[1] + '</button>').join('')}</div><div id="nTab">${UI.skel(4)}</div>`;
    this['tab_' + this.tab]();
  },
  keluar() { clearTimeout(this.tAuto); },
  isi(h) { const e = document.getElementById('nTab'); if (e) e.innerHTML = h; },

  // ---------------- BLAST
  tab_blast() {
    const a = this.aud;
    const rows = a ? a.rows : [], dipilih = rows.filter((r) => r.pilih !== false && r.valid && !r.ganda && !r.optOut && (!this.hanyaWA || r.statusWA === 'Terdaftar'));
    const jedaRata = String(this.jeda).split('-').reduce((x, y) => x + Number(y), 0) / String(this.jeda).split('-').length;
    const contoh = rows[0] || { nama: 'Budi Santoso', divisi: 'Sales', jabatan: 'Sales' };
    const pratinjau = this.pesan.replace(/\{nama\}/g, contoh.nama).replace(/\{divisi\}/g, contoh.divisi || '').replace(/\{jabatan\}/g, contoh.jabatan || '').replace(/\{institusi\}/g, ((App.boot || {}).setelan || {}).NAMA_ORGANISASI || '').replace(/\{link\}/g, location.origin + location.pathname);
    this.isi(`<div class="grid g2">
      <div class="card"><div class="card-h"><h3>1. Pilih Sasaran</h3></div>
        <div class="row wrap"><select class="inp white pill" id="aSumber" style="width:auto">${UI.pilihan([{ v: 'pegawai', l: 'Pegawai (CRM)' }, { v: 'manual', l: 'Tempel manual' }], this.sumber || 'pegawai')}</select>
          <select class="inp white pill" id="aPeran" style="width:auto">${UI.pilihan(['Pegawai', 'Supervisor', 'Admin'], '', 'Semua peran')}</select>
          <select class="inp white pill" id="aWA" style="width:auto">${UI.pilihan([{ v: 'Terdaftar', l: 'WA terdaftar' }, { v: 'Belum', l: 'Belum dicek' }], '', 'Semua status WA')}</select></div>
        <textarea class="inp mt12" id="aManual" ${this.sumber === 'manual' ? '' : 'hidden'} placeholder="0812xxxxxxx|Nama&#10;0813xxxxxxx|Nama lain"></textarea>
        <div class="row wrap mt12"><button class="btn" data-act="muatAud">${ic('users', 's18')}Muat Penerima</button><button class="btn soft" data-act="deteksi" ${rows.length ? '' : 'disabled'}>${ic('smartphone', 's18')}Deteksi Nomor WA</button></div>
        ${a && a.ringkas ? '<div class="chips mt12">' + [['total', 'total'], ['valid', 'valid'], ['tidakValid', 'tidak valid'], ['ganda', 'ganda'], ['terdaftarWA', 'terdaftar WA'], ['optOut', 'opt-out']].map((x) => '<span class="badge">' + a.ringkas[x[0]] + ' ' + x[1] + '</span>').join('') + '</div>' : ''}
        <label class="row mt12 small"><input type="checkbox" data-ubah="hanyaWA" ${this.hanyaWA ? 'checked' : ''}> Kirim hanya ke nomor yang terdeteksi WhatsApp</label>
        <div class="tbl-wrap mt12" style="max-height:340px"><table class="tbl"><thead><tr><th><input type="checkbox" data-ubah="pilihSemua" checked></th><th>Nama</th><th>Nomor</th><th>WA</th></tr></thead><tbody>
        ${rows.length ? rows.map((r, i) => '<tr style="' + (!r.valid || r.ganda || r.optOut ? 'opacity:.45' : '') + '"><td><input type="checkbox" data-ubah="pilih" data-i="' + i + '" ' + (r.pilih !== false && r.valid && !r.ganda && !r.optOut ? 'checked' : '') + ' ' + (!r.valid || r.ganda || r.optOut ? 'disabled' : '') + '></td><td>' + esc(r.nama) + '<div class="xs muted">' + esc(r.divisi || '') + (r.optOut ? ' · opt-out' : '') + (r.ganda ? ' · ganda' : '') + (!r.valid ? ' · nomor tidak valid' : '') + '</div></td><td class="mono small">' + esc(r.hp || '-') + '</td><td>' + badgeWA(r.statusWA) + '</td></tr>').join('') : '<tr><td colspan="4">' + UI.kosong('Tekan "Muat Penerima".', 'users') + '</td></tr>'}
        </tbody></table></div></div>
      <div class="card"><div class="card-h"><h3>2. Tulis Pesan</h3></div>
        <div class="field"><label>Judul internal</label><input class="inp" id="bJudul" placeholder="mis. Pengumuman rapat bulanan" value="${esc(this.judulB || '')}"></div>
        <div class="row wrap mt12">${['{nama}', '{divisi}', '{jabatan}', '{institusi}', '{link}'].map((v) => '<button class="chip" data-act="sisip" data-v="' + v + '">' + v + '</button>').join('')}</div>
        <textarea class="inp mt8" id="bPesan" style="min-height:140px" data-ketik="pesan">${esc(this.pesan)}</textarea>
        <div class="wa-bg mt12"><div class="wa-bubble" id="bPrev">${esc(pratinjau)}</div></div>
        <div class="card-h mt20"><h3>3. Ukuran Batch &amp; Jeda</h3></div>
        <div class="row wrap"><div class="seg">${[10, 20, 50].map((n) => '<button class="' + (this.batch === n ? 'on' : '') + '" data-act="batch" data-n="' + n + '">' + n + '</button>').join('')}</div><input class="inp" id="bJeda" value="${esc(this.jeda)}" style="width:110px" placeholder="5 atau 3-8"><span class="small muted">detik jeda</span></div>
        <div class="info mt12">${ic('info', 's18')}<span>${dipilih.length} penerima → ${Math.ceil(dipilih.length / this.batch) || 0} batch · ±${Math.ceil(dipilih.length * jedaRata / 60)} menit. Tips anti-banned: mulai batch 10, jeda acak ≥5 dtk, jangan kirim tautan sama ke ratusan orang dalam 1 jam.</span></div>
        <button class="btn primary lg block mt16" data-act="blast" ${dipilih.length ? '' : 'disabled'}>${ic('send', 's18')}Mulai Blast (${dipilih.length} nomor)</button></div></div>
      <div class="card mt20"><div class="card-h"><h3>Riwayat Blast</h3><button class="btn sm soft" data-act="segarBlast">${ic('refresh-cw', 's14')}Segarkan</button></div><div id="bList">${UI.skel(2)}</div></div>`);
    document.getElementById('aSumber').onchange = (e) => { this.sumber = e.target.value; document.getElementById('aManual').hidden = e.target.value !== 'manual'; };
    this.daftarBlast();
  },
  async daftarBlast() {
    try {
      const r = await api('wa.blastList', {}); if (!r.success) throw new Error(r.message);
      const el = document.getElementById('bList'); if (!el) return;
      const jalan = r.data.filter((b) => b.status === 'Berjalan');
      el.innerHTML = r.data.length ? '<div class="grid" style="gap:10px">' + r.data.slice(0, 20).map((b) => `<div class="box"><div class="row wrap"><div class="grow"><b>${esc(b.judul)}</b><div class="xs muted">${esc(b.tanggal)} · batch ${b.batch} · jeda ${esc(b.jeda)} dtk · oleh ${esc(b.oleh)}</div></div>${UI.st(b.status)}</div>
        <div class="progress mt8"><i style="width:${b.persen}%"></i></div><div class="row wrap between xs mt8"><span>${b.terkirim} terkirim · ${b.gagal} gagal · ${b.sisa} sisa dari ${b.total}</span>${b.status === 'Berjalan' ? '<span class="row"><button class="btn sm soft" data-act="prosesBlast" data-id="' + b.id + '">' + ic('zap', 's14') + 'Kirim Batch Berikutnya</button><button class="btn sm soft danger-out" data-act="stopBlast" data-id="' + b.id + '">Hentikan</button></span>' : ''}</div></div>`).join('') + '</div>' : UI.kosong('Belum ada blast.', 'send');
      if (jalan.length) el.insertAdjacentHTML('afterbegin', '<label class="row small mb12"><span class="switch"><input type="checkbox" data-ubah="autoBlast" ' + (this.autoBlast ? 'checked' : '') + '><span></span></span>Kirim batch otomatis dari browser (server tetap mengirim 1 batch/menit walau halaman ditutup)</label>');
      if (jalan.length && this.autoBlast) { clearTimeout(this.tAuto); this.tAuto = setTimeout(async () => { for (const b of jalan) await api('wa.blastProcess', { blastId: b.id }); this.daftarBlast(); }, 30000); }
    } catch (e) { const el = document.getElementById('bList'); if (el) el.innerHTML = UI.kosong(e.message, 'triangle-alert'); }
  },

  // ---------------- ANTREAN
  tab_antrean() {
    this.fq = this.fq || { status: '', kanal: '' };
    api('notif.queue', this.fq).then((r) => {
      if (!r.success) throw new Error(r.message);
      const s = r.data.ringkas;
      this.isi(`<div class="grid g4 keep2">${[['Antri', 'Menunggu', 'bg-cream', 'hourglass'], ['Terkirim', 'Terkirim', 'bg-sage', 'circle-check'], ['Gagal', 'Gagal', 'bg-coral', 'triangle-alert'], ['Batal', 'Dibatalkan', 'bg-grey', 'ban']].map((x) => '<div class="kpi click" data-act="fqStatus" data-s="' + x[0] + '"><div><div class="lab">' + x[1] + '</div><div class="val">' + s[x[0]] + '</div></div><span class="ico ' + x[2] + '">' + ic(x[3]) + '</span></div>').join('')}</div>
        <div class="card mt20"><div class="row wrap mb12"><select class="inp white pill" data-ubah="fqStatus" style="width:auto">${UI.pilihan(['Antri', 'Terkirim', 'Gagal', 'Batal'], this.fq.status, 'Semua status')}</select><select class="inp white pill" data-ubah="fqKanal" style="width:auto">${UI.pilihan(['WA', 'EMAIL'], this.fq.kanal, 'Semua kanal')}</select><span class="grow"></span><button class="btn soft" data-act="prosesNow">${ic('zap', 's18')}Proses Sekarang</button><button class="btn soft" data-act="retry">${ic('rotate-ccw', 's18')}Ulangi yang Gagal</button></div>
          <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Waktu</th><th>Kanal</th><th>Tujuan</th><th>Event</th><th>Pesan</th><th>Status</th></tr></thead><tbody>${r.data.rows.length ? r.data.rows.map((x) => '<tr><td class="small mono">' + esc((x.dikirim || x.dibuat).slice(5, 16)) + '</td><td><span class="badge ' + (x.kanal === 'WA' ? 'green' : 'indigo') + ' tiny">' + esc(x.kanal) + '</span></td><td class="small">' + esc(x.nama || '') + '<div class="xs muted mono">' + esc(x.tujuan) + '</div></td><td class="xs">' + esc(x.event) + '</td><td class="small" style="max-width:320px">' + esc(x.pesan) + '</td><td>' + UI.st(x.status) + (x.respon && x.status !== 'Terkirim' ? '<div class="xs muted">' + esc(x.respon) + '</div>' : '') + '</td></tr>').join('') : '<tr><td colspan="6">' + UI.kosong('Antrean kosong.', 'list') + '</td></tr>'}</tbody></table></div></div>`);
    }).catch((e) => this.isi(UI.kosong(e.message, 'triangle-alert')));
  },

  // ---------------- KONFIGURASI
  tab_konfig() {
    api('notif.config', {}).then((r) => {
      if (!r.success) throw new Error(r.message);
      const c = r.data; this.cfg = c;
      this.isi(`<div class="grid g2">
        <div class="card"><div class="card-h"><div><h3>WhatsApp (Fonnte)</h3><p>Token disimpan di Script Properties, tampil tersamar.</p></div><label class="switch"><input type="checkbox" id="cWA" ${c.waAktif ? 'checked' : ''}><span></span></label></div>
          <div class="field"><label>Token Fonnte</label><input class="inp" type="password" id="cToken" autocomplete="off" placeholder="${c.tokenAda ? esc(c.token) + ' (kosongkan bila tidak diubah)' : 'Tempel token dari fonnte.com → Device'}"></div>
          <div class="row wrap mt12"><button class="btn sm soft" data-act="device">${ic('smartphone', 's14')}Cek Perangkat</button><input class="inp white" id="cTesWA" placeholder="08… untuk tes" style="width:170px;min-height:34px"><button class="btn sm soft" data-act="tesWA">${ic('send', 's14')}Kirim Tes WA</button></div><div id="cDev" class="mt8 small"></div>
          <div class="fgrid mt16"><div class="field"><label>Ukuran batch bawaan</label><select class="inp" id="cBatch">${UI.pilihan(['10', '20', '50'], String(c.batchDefault))}</select></div><div class="field"><label>Jeda antar pesan (detik)</label><input class="inp" id="cJeda" value="${esc(c.jeda)}"></div></div>
          <label class="row mt12"><span class="switch"><input type="checkbox" id="cDet" ${c.deteksiOtomatis ? 'checked' : ''}><span></span></span>Deteksi otomatis nomor WA pegawai baru</label></div>
        <div class="card"><div class="card-h"><div><h3>Email (Gmail)</h3><p>Sisa kuota hari ini: <b>${c.kuotaEmail}</b> email</p></div><label class="switch"><input type="checkbox" id="cEM" ${c.emailAktif ? 'checked' : ''}><span></span></label></div>
          <div class="field"><label>Nama pengirim</label><input class="inp" id="cNama" value="${esc(c.namaPengirim)}"></div>
          <div class="row mt12"><input class="inp white" id="cTesEM" placeholder="email tujuan tes" style="min-height:36px"><button class="btn sm soft" data-act="tesEmail">${ic('mail', 's14')}Kirim Tes Email</button></div>
          <div class="field mt16"><label>Alamat aplikasi (untuk {link})</label><input class="inp" id="cUrl" value="${esc(c.appUrl)}" placeholder="${esc(location.origin + location.pathname)}"></div>
          <div class="info ${c.trigger ? '' : 'warn'} mt12">${ic(c.trigger ? 'circle-check' : 'triangle-alert', 's18')}<span>Trigger antrean ${c.trigger ? 'aktif (tiap 1 menit)' : 'belum aktif — simpan konfigurasi untuk memasang'}.</span></div></div></div>
        <div class="card mt20"><div class="card-h"><div><h3>Matriks Notifikasi Otomatis</h3><p>Pilih kejadian mana dikirim lewat WA dan/atau Email, dan ubah isi pesannya.</p></div></div>
          <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Kejadian</th><th>WA</th><th>Email</th><th></th></tr></thead><tbody>${c.matriks.map((m, i) => `<tr><td><b>${esc(m.label)}</b><div class="xs muted mono">${esc(m.kode)}</div></td><td><label class="switch"><input type="checkbox" data-mx="${i}" data-k="wa" ${m.wa ? 'checked' : ''}><span></span></label></td><td><label class="switch"><input type="checkbox" data-mx="${i}" data-k="email" ${m.email ? 'checked' : ''}><span></span></label></td><td><button class="btn sm soft" data-act="ubahTpl" data-i="${i}">${ic('pencil', 's14')}Ubah</button></td></tr><tr hidden data-tplrow="${i}"><td colspan="4"><div class="fgrid"><div class="field full"><label>Subjek email</label><input class="inp" data-sub="${i}" value="${esc(m.subjek)}"></div><div class="field full"><label>Isi pesan</label><textarea class="inp" data-psn="${i}">${esc(m.pesan)}</textarea><span class="help">Variabel: {nama} {institusi} {link} + khusus kejadian (lihat bawaan). *teks* = tebal di WA.</span></div></div><button class="btn sm ghost" data-act="tplBawaan" data-i="${i}">↺ Kembalikan bawaan</button></td></tr>`).join('')}</tbody></table></div>
          <button class="btn primary mt16" data-act="simpanCfg">${ic('check', 's18')}Simpan Konfigurasi</button></div>
        <div class="card mt20"><div class="card-h"><h3>Panduan Singkat Fonnte</h3></div><ol class="small" style="margin:0;padding-left:18px"><li>Daftar di <a href="https://fonnte.com" target="_blank" rel="noopener">fonnte.com</a> → menu <b>Device</b> → tambah nomor WA kantor → scan QR.</li><li>Salin <b>token</b> perangkat → tempel di atas → <b>Cek Perangkat</b> harus "connect".</li><li>Kirim tes WA, lalu nyalakan saklar WhatsApp &amp; simpan.</li></ol></div>`);
    }).catch((e) => this.isi(UI.kosong(e.message, 'triangle-alert')));
  },
  aksi: {
    tab(el) { const h = Halaman.notifikasi; h.tab = el.dataset.t; h.buka(h.el, { tab: h.tab }); },
    muatAud(el) {
      const h = Halaman.notifikasi;
      UI.sibuk(el, async () => {
        const r = await api('wa.audience', { sumber: document.getElementById('aSumber').value, peran: document.getElementById('aPeran').value, statusWA: document.getElementById('aWA').value, manual: document.getElementById('aManual').value });
        if (!r.success) throw new Error(r.message);
        h.aud = r.data; h.tab_blast();
      });
    },
    async deteksi(el) {
      const h = Halaman.notifikasi, nomor = [...new Set(h.aud.rows.filter((r) => r.valid).map((r) => r.hp))];
      await UI.sibuk(el, async () => {
        let peta = {};
        for (let i = 0; i < nomor.length; i += 50) {
          el.innerHTML = '<span class="spin dark"></span>Mengecek ' + Math.min(i + 50, nomor.length) + '/' + nomor.length;
          const r = await api('wa.validate', { nomor: nomor.slice(i, i + 50) }); if (!r.success) throw new Error(r.message); Object.assign(peta, r.data.peta);
        }
        h.aud.rows.forEach((r) => { if (peta[r.hp]) r.statusWA = peta[r.hp]; });
        UI.toast(Object.keys(peta).length + ' nomor dicek.', 'ok');
      });
      h.tab_blast();
    },
    hanyaWA(el) { Halaman.notifikasi.hanyaWA = el.checked; Halaman.notifikasi.tab_blast(); },
    pilih(el) { const h = Halaman.notifikasi; h.aud.rows[+el.dataset.i].pilih = el.checked; },
    pilihSemua(el) { const h = Halaman.notifikasi; (h.aud ? h.aud.rows : []).forEach((r) => (r.pilih = el.checked)); h.tab_blast(); },
    sisip(el) { const t = document.getElementById('bPesan'), p = t.selectionStart || t.value.length; t.value = t.value.slice(0, p) + el.dataset.v + t.value.slice(p); t.focus(); Halaman.notifikasi.pesan = t.value; Halaman.notifikasi.aksi.pesan(t); },
    pesan(el) { const h = Halaman.notifikasi; h.pesan = el.value; const r = (h.aud && h.aud.rows[0]) || { nama: 'Budi Santoso' }; document.getElementById('bPrev').textContent = h.pesan.replace(/\{nama\}/g, r.nama).replace(/\{divisi\}/g, r.divisi || '').replace(/\{jabatan\}/g, r.jabatan || ''); },
    batch(el) { const h = Halaman.notifikasi; h.pesan = document.getElementById('bPesan').value; h.jeda = document.getElementById('bJeda').value; h.judulB = document.getElementById('bJudul').value; h.batch = +el.dataset.n; h.tab_blast(); },
    async blast(el) {
      const h = Halaman.notifikasi; h.pesan = document.getElementById('bPesan').value; h.jeda = document.getElementById('bJeda').value; h.judulB = document.getElementById('bJudul').value;
      const pen = h.aud.rows.filter((r) => r.pilih !== false && r.valid && !r.ganda && !r.optOut && (!h.hanyaWA || r.statusWA === 'Terdaftar'));
      if (!(await UI.konfirmasi('Mulai blast', 'Kirim pesan ke <b>' + pen.length + '</b> nomor dalam batch ' + h.batch + '?', 'Mulai Blast'))) return;
      UI.sibuk(el, async () => {
        const r = await api('wa.blastCreate', { judul: h.judulB, pesan: h.pesan, ukuranBatch: h.batch, jeda: h.jeda, penerima: pen, sasaran: document.getElementById('aSumber').value });
        if (!r.success) throw new Error(r.message);
        UI.toast(r.message, 'ok'); h.autoBlast = true; await api('wa.blastProcess', { blastId: r.data.blastId }); h.daftarBlast();
      });
    },
    segarBlast(el) { UI.sibuk(el, () => Halaman.notifikasi.daftarBlast()); },
    autoBlast(el) { Halaman.notifikasi.autoBlast = el.checked; Halaman.notifikasi.daftarBlast(); },
    prosesBlast(el) { UI.sibuk(el, async () => { const r = await api('wa.blastProcess', { blastId: el.dataset.id }); if (!r.success) throw new Error(r.message); Halaman.notifikasi.daftarBlast(); }); },
    async stopBlast(el) { if (!(await UI.konfirmasi('Hentikan blast', 'Pesan yang belum terkirim akan dibatalkan.', 'Hentikan', 'coral'))) return; UI.sibuk(el, async () => { const r = await api('wa.blastStop', { blastId: el.dataset.id }); if (!r.success) throw new Error(r.message); UI.toast(r.message, 'ok'); Halaman.notifikasi.daftarBlast(); }); },
    fqStatus(el) { const h = Halaman.notifikasi; h.fq.status = el.value !== undefined && el.tagName === 'SELECT' ? el.value : el.dataset.s; h.tab_antrean(); },
    fqKanal(el) { const h = Halaman.notifikasi; h.fq.kanal = el.value; h.tab_antrean(); },
    prosesNow(el) { UI.sibuk(el, async () => { const r = await api('notif.processNow', {}); if (!r.success) throw new Error(r.message); UI.toast(r.message, 'ok'); Halaman.notifikasi.tab_antrean(); }); },
    retry(el) { UI.sibuk(el, async () => { const r = await api('notif.retry', {}); if (!r.success) throw new Error(r.message); UI.toast(r.message, 'ok'); Halaman.notifikasi.tab_antrean(); }); },
    device(el) { UI.sibuk(el, async () => { const r = await api('wa.device', {}); const box = document.getElementById('cDev'); if (!r.success) { box.innerHTML = '<span class="t-coral">' + esc(r.message) + '</span>'; return; } const d = r.data; box.innerHTML = '<span class="badge ' + (d.device_status === 'connect' ? 'green' : 'soft-red') + '">' + esc(d.device || '') + ' · ' + esc(d.device_status || '') + '</span> <span class="badge">' + esc(d.package || '') + '</span> <span class="badge">kuota ' + esc(d.quota || '-') + '</span>'; }); },
    tesWA(el) { UI.sibuk(el, async () => { const r = await api('wa.test', { nomor: document.getElementById('cTesWA').value }); if (!r.success) throw new Error(r.message); UI.toast(r.message, 'ok'); }); },
    tesEmail(el) { UI.sibuk(el, async () => { const r = await api('email.test', { email: document.getElementById('cTesEM').value }); if (!r.success) throw new Error(r.message); UI.toast(r.message, 'ok'); }); },
    ubahTpl(el) { const r = document.querySelector('[data-tplrow="' + el.dataset.i + '"]'); r.hidden = !r.hidden; },
    tplBawaan(el) { const i = el.dataset.i, m = Halaman.notifikasi.cfg.matriks[i]; document.querySelector('[data-sub="' + i + '"]').value = m.subjekDefault; document.querySelector('[data-psn="' + i + '"]').value = m.pesanDefault; },
    simpanCfg(el) {
      const h = Halaman.notifikasi, c = h.cfg;
      const matriks = c.matriks.map((m, i) => ({ kode: m.kode, wa: document.querySelector('[data-mx="' + i + '"][data-k="wa"]').checked, email: document.querySelector('[data-mx="' + i + '"][data-k="email"]').checked, subjek: document.querySelector('[data-sub="' + i + '"]').value, pesan: document.querySelector('[data-psn="' + i + '"]').value }));
      UI.sibuk(el, async () => {
        const r = await api('notif.configSave', { waAktif: document.getElementById('cWA').checked, emailAktif: document.getElementById('cEM').checked, token: document.getElementById('cToken').value.trim(), batchDefault: +document.getElementById('cBatch').value, jeda: document.getElementById('cJeda').value.trim(), deteksiOtomatis: document.getElementById('cDet').checked, namaPengirim: document.getElementById('cNama').value, appUrl: document.getElementById('cUrl').value.trim(), matriks });
        if (!r.success) throw new Error(r.message);
        UI.toast(r.message, 'ok'); h.tab_konfig(); App.muatBoot();
      });
    }
  }
};

// ============================================================ CRM KONTAK
Halaman.crm = {
  judul: 'CRM Kontak', peran: ['Admin'],
  buka(el) {
    this.el = el; this.f = this.f || { cari: '', segmen: '', statusWA: '', optOut: '', duplikat: '', masalah: '', halaman: 1 }; this.sel = new Set();
    el.innerHTML = `<div class="ph"><div><h1>CRM Kontak</h1><p>Satu layar untuk memantau Nama · Email · WhatsApp seluruh pegawai &amp; kontak, kualitas data, opt-out, dan riwayat dihubungi.</p></div>
      <div class="row wrap"><span class="small muted" id="cSync"></span><button class="btn soft" data-act="sync">${ic('refresh-cw', 's18')}Sinkron Sekarang</button><button class="btn soft" data-act="impor">${ic('upload', 's18')}Impor CSV</button><button class="btn" data-act="ekspor">${ic('download', 's18')}Ekspor</button></div></div>
      <div class="grid g3 keep2" id="cKpi" style="grid-template-columns:repeat(auto-fit,minmax(150px,1fr))">${UI.skel(1)}</div><div class="card mt20" id="cTabel">${UI.skel(6)}</div>`;
    this.stats(); this.muat();
  },
  stats() {
    api('crm.stats', {}).then((r) => {
      if (!r.success) return;
      const s = r.data, k = (lab, v, ik, cls, f) => '<div class="kpi click" data-act="kpi" data-f="' + f + '"><div><div class="lab">' + lab + '</div><div class="val">' + fmt.angka(v, 0) + '</div></div><span class="ico ' + cls + '">' + ic(ik) + '</span></div>';
      document.getElementById('cKpi').innerHTML = k('Total Kontak', s.total, 'contact', 'bg-sage', '') + k('WA Terverifikasi', s.terdaftarWA, 'badge-check', 'bg-sage', 'statusWA:Terdaftar') + k('Email Valid', s.emailValid, 'mail', 'bg-indigo', 'emailValid:YA') + k('Belum Dicek WA', s.belumCek, 'smartphone', 'bg-cream', 'statusWA:Belum') + k('Opt-out', s.optOut, 'ban', 'bg-grey', 'optOut:YA') + k('Duplikat', s.duplikat, 'copy', 'bg-coral', 'duplikat:1');
    });
  },
  muat() {
    api('crm.list', this.f).then((r) => {
      if (!r.success) throw new Error(r.message);
      this.data = r.data;
      document.getElementById('cSync').textContent = r.data.sinkron ? 'Sinkron ' + fmt.relatif(r.data.sinkron) : '';
      const f = this.f, d = r.data;
      document.getElementById('cTabel').innerHTML = `<div class="chips mb12"><button class="chip ${!f.segmen ? 'on deep' : ''}" data-act="segmen" data-s="">Semua</button>${Object.keys(d.facet.segmen).map((s) => '<button class="chip ' + (f.segmen === s ? 'on deep' : '') + '" data-act="segmen" data-s="' + esc(s) + '">' + esc(s) + ' ' + d.facet.segmen[s] + '</button>').join('')}</div>
        <div class="row wrap mb12"><input class="inp white pill grow" placeholder="Cari nama, email, nomor…" value="${esc(f.cari)}" data-ketik="cari" style="min-width:180px"><select class="inp white pill" data-ubah="fWA" style="width:auto">${UI.pilihan([{ v: 'Terdaftar', l: 'WA terdaftar' }, { v: 'Tidak Terdaftar', l: 'Bukan WA' }, { v: 'Belum', l: 'Belum dicek' }], f.statusWA, 'Semua status WA')}</select><label class="row small"><input type="checkbox" data-ubah="fMasalah" ${f.masalah ? 'checked' : ''}> Hanya bermasalah</label></div>
        <div class="row wrap mb12" id="cBulk" ${this.sel.size ? '' : 'hidden'}><b class="small">${this.sel.size} dipilih:</b><button class="btn sm soft" data-act="bulk" data-a="deteksiWA">${ic('smartphone', 's14')}Deteksi WA</button><button class="btn sm soft" data-act="bulk" data-a="tag">${ic('tag', 's14')}Beri Tag</button><button class="btn sm soft" data-act="blastPilih">${ic('send', 's14')}Blast ke Terpilih</button><button class="btn sm soft" data-act="bulk" data-a="optout">${ic('ban', 's14')}Opt-out</button><button class="btn sm soft" data-act="bulk" data-a="optin">Opt-in</button></div>
        <div class="tbl-wrap"><table class="tbl"><thead><tr><th><input type="checkbox" data-ubah="pilihSemua"></th><th>Kontak</th><th>Email</th><th>WhatsApp</th><th>Tag</th><th>Terakhir dihubungi</th><th class="num">Pesan</th><th></th></tr></thead><tbody>
        ${d.rows.length ? d.rows.map((k) => `<tr style="${!k.waValid || k.emailValid === 'TIDAK' || k.duplikat ? 'background:#FFFBEF' : ''}${k.optOut ? ';opacity:.55' : ''}"><td><input type="checkbox" data-ubah="pilih" data-id="${k.id}" ${this.sel.has(k.id) ? 'checked' : ''}></td>
          <td><div class="row">${UI.avatar(k.nama)}<div><b>${esc(k.nama)}</b><div class="row gap4"><span class="badge tiny">${esc(k.segmen)}</span>${k.duplikat ? '<span class="badge soft-red tiny">duplikat</span>' : ''}${k.optOut ? '<span class="badge tiny">opt-out</span>' : ''}</div></div></div></td>
          <td class="small">${k.email ? esc(k.email) + (k.emailValid === 'YA' ? ' <span class="t-sage">✓</span>' : ' <span class="t-coral">⚠</span>') : '-'}</td>
          <td class="small"><span class="mono">${esc(k.wa || '-')}</span> ${k.wa ? badgeWA(k.statusWA) + (k.waValid ? ' <a href="https://wa.me/' + esc(k.wa.replace(/^0/, '62')) + '" target="_blank" rel="noopener" class="xs">wa.me</a>' : '') : ''}</td>
          <td class="small">${esc(k.tag || '')}</td><td class="small">${esc(k.terakhir ? k.terakhir.slice(0, 16) : '-')}</td><td class="num">${k.jml}</td><td><button class="btn sm soft" data-act="detail" data-id="${k.id}">Detail</button></td></tr>`).join('') : '<tr><td colspan="8">' + UI.kosong('Tidak ada kontak.', 'contact') + '</td></tr>'}</tbody></table></div>
        ${UI.pager(d.total, d.halaman, d.per, 'hal')}`;
    }).catch((e) => { const t = document.getElementById('cTabel'); if (t) t.innerHTML = UI.kosong(e.message, 'triangle-alert'); });
  },
  aksi: {
    sync(el) { UI.sibuk(el, async () => { const r = await api('crm.sync', {}); if (!r.success) throw new Error(r.message); UI.toast(r.message, 'ok'); Halaman.crm.stats(); Halaman.crm.muat(); }); },
    kpi(el) { const h = Halaman.crm; Object.assign(h.f, { statusWA: '', emailValid: '', optOut: '', duplikat: '', halaman: 1 }); if (el.dataset.f) { const p = el.dataset.f.split(':'); h.f[p[0]] = p[1]; } h.muat(); },
    segmen(el) { const h = Halaman.crm; h.f.segmen = el.dataset.s; h.f.halaman = 1; h.muat(); },
    cari(el) { const h = Halaman.crm; h.f.cari = el.value; h.f.halaman = 1; h.muat(); setTimeout(() => { const i = document.querySelector('[data-ketik="cari"]'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }, 400); },
    fWA(el) { const h = Halaman.crm; h.f.statusWA = el.value; h.f.halaman = 1; h.muat(); },
    fMasalah(el) { const h = Halaman.crm; h.f.masalah = el.checked ? '1' : ''; h.muat(); },
    hal(el) { const h = Halaman.crm; h.f.halaman = +el.dataset.hal; h.muat(); },
    pilih(el) { const h = Halaman.crm; el.checked ? h.sel.add(el.dataset.id) : h.sel.delete(el.dataset.id); const b = document.getElementById('cBulk'); b.hidden = !h.sel.size; b.querySelector('b').textContent = h.sel.size + ' dipilih:'; },
    pilihSemua(el) { const h = Halaman.crm; h.data.rows.forEach((k) => (el.checked ? h.sel.add(k.id) : h.sel.delete(k.id))); h.muat(); },
    async bulk(el) {
      const h = Halaman.crm, aksi = el.dataset.a;
      let nilai = '';
      if (aksi === 'tag') { nilai = await UI.tanya('Beri tag', 'Nama tag', { ph: 'mis. pelatihan-2026', tombol: 'Terapkan' }); if (!nilai) return; }
      UI.sibuk(el, async () => { const r = await api('crm.bulk', { ids: [...h.sel], aksi, nilai }); if (!r.success) throw new Error(r.message); UI.toast(r.message, 'ok'); h.sel.clear(); h.stats(); h.muat(); });
    },
    blastPilih() {
      const h = Halaman.crm, rows = h.data.rows.filter((k) => h.sel.has(k.id)).map((k) => ({ id: k.ref, nama: k.nama, hp: k.wa, statusWA: k.statusWA, divisi: (k.info || {}).Divisi || '', jabatan: (k.info || {}).Jabatan || '', valid: k.waValid, ganda: false, optOut: k.optOut }));
      sessionStorage.setItem('blastPenerima', JSON.stringify(rows)); location.hash = '#/notifikasi?tab=blast&penerima=1';
    },
    detail(el) {
      api('crm.detail', { kontakId: el.dataset.id }).then((r) => {
        if (!r.success) throw new Error(r.message);
        const k = r.data.kontak;
        const d = UI.drawer(k.nama, `<div class="row">${UI.avatar(k.nama, '', 'xl')}<div><div class="row wrap"><span class="badge indigo">${esc(k.segmen)}</span>${badgeWA(k.statusWA)}</div><div class="small muted mt8">${esc(Object.keys(k.info || {}).map((x) => x + ': ' + k.info[x]).join(' · '))}</div></div></div>
          <div class="row wrap mt16">${k.waValid ? '<a class="btn sm primary" target="_blank" rel="noopener" href="https://wa.me/' + esc(k.wa.replace(/^0/, '62')) + '">' + ic('message-circle', 's14') + 'WhatsApp</a>' : ''}${k.email ? '<a class="btn sm soft" href="mailto:' + esc(k.email) + '">' + ic('mail', 's14') + 'Email</a>' : ''}${k.sumber === 'pegawai' ? '<a class="btn sm soft" href="#/riwayat?id=' + encodeURIComponent(k.ref) + '">' + ic('history', 's14') + 'Riwayat absen</a>' : ''}</div>
          <form class="grid mt16" style="gap:10px" id="fK"><div class="field"><label>Nama</label><input class="inp" name="nama" value="${esc(k.nama)}"></div><div class="fgrid"><div class="field"><label>Email</label><input class="inp" name="email" value="${esc(k.email)}"></div><div class="field"><label>WhatsApp</label><input class="inp" name="wa" value="${esc(k.wa)}"></div></div>
            <div class="field"><label>Tag (pisah koma)</label><input class="inp" name="tag" value="${esc(k.tag)}"></div><div class="field"><label>Catatan</label><textarea class="inp" name="catatan">${esc(k.catatan)}</textarea></div>
            <label class="row"><span class="switch"><input type="checkbox" name="optOut" ${k.optOut ? 'checked' : ''}><span></span></span>Opt-out (tidak menerima blast)</label><button class="btn primary" type="button" data-simpan>Simpan Kontak</button>
            ${k.sumber === 'pegawai' ? '<div class="help">Perubahan nama/email/WA ditulis balik ke data Pegawai.</div>' : ''}</form>
          <h4 class="mt20">Timeline</h4><form class="row" id="fI"><select class="inp" name="kanal" style="width:auto">${UI.pilihan(['Catatan', 'Telepon', 'WA Manual', 'Kunjungan', 'Email Manual'], 'Catatan')}</select><input class="inp grow" name="ringkasan" placeholder="Catat interaksi…"><button class="btn sm primary" type="button" data-catat>Catat</button></form>
          <div class="timeline mt12">${r.data.timeline.length ? r.data.timeline.map((t) => '<div class="tl-item"><span class="ib ' + (t.kanal === 'WA' ? 'bg-sage' : t.kanal === 'EMAIL' ? 'bg-indigo' : 'bg-cream') + '">' + ic(t.kanal === 'WA' ? 'message-circle' : t.kanal === 'EMAIL' ? 'mail' : 'pencil', 's18') + '</span><div class="grow" style="min-width:0"><b class="small">' + esc(t.kanal + (t.event ? ' · ' + t.event : '')) + '</b><div class="xs muted">' + esc(t.ringkasan) + '</div></div><span class="xs muted">' + esc(String(t.waktu).slice(0, 16)) + '</span></div>').join('') : UI.kosong('Belum ada interaksi.', 'activity')}</div>`);
        d.$('[data-simpan]').onclick = (e) => UI.sibuk(e.currentTarget, async () => { const f = UI.isiForm(d.$('#fK')); const x = await api('crm.save', { kontak: Object.assign(f, { id: k.id }) }); if (!x.success) throw new Error(x.message); UI.toast(x.message, 'ok'); d.tutup(); Halaman.crm.muat(); Halaman.crm.stats(); });
        d.$('[data-catat]').onclick = (e) => UI.sibuk(e.currentTarget, async () => { const f = UI.isiForm(d.$('#fI')); const x = await api('crm.interaksi', Object.assign(f, { kontakId: k.id })); if (!x.success) throw new Error(x.message); UI.toast(x.message, 'ok'); d.tutup(); Halaman.crm.aksi.detail(el); });
      }).catch((e) => UI.toast(e.message, 'err'));
    },
    impor() {
      const m = UI.modal({ judul: 'Impor Kontak (CSV/Excel)', isi: '<p class="muted" style="margin-top:0">Kolom: nama, email, wa, segmen, tag. Untuk kontak di luar data pegawai (mitra, klien, peserta pelatihan).</p><input type="file" class="inp" accept=".csv,.xlsx" data-f><div id="iInfo" class="mt12"></div>', kaki: '<button class="btn soft" data-tutup>Batal</button><button class="btn primary" data-ok disabled>Impor</button>' });
      let rows = [];
      m.$('[data-f]').onchange = async (e) => { try { const raw = await bacaTabel(e.target.files[0]); rows = raw.map((r) => { const o = {}; Object.keys(r).forEach((k) => (o[k.toLowerCase().trim()] = String(r[k]).trim())); return { nama: o.nama, email: o.email, wa: o.wa || o.whatsapp || o.hp, segmen: o.segmen, tag: o.tag }; }); m.$('#iInfo').innerHTML = '<div class="info">' + rows.length + ' baris terbaca.</div>'; m.$('[data-ok]').disabled = !rows.length; } catch (x) { UI.toast(x.message, 'err'); } };
      m.$('[data-ok]').onclick = (e) => UI.sibuk(e.currentTarget, async () => { const r = await api('crm.import', { rows }); if (!r.success) throw new Error(r.message); UI.toast(r.message, 'ok'); m.tutup(); Halaman.crm.stats(); Halaman.crm.muat(); });
    },
    ekspor(el) {
      UI.sibuk(el, async () => {
        const r = await api('crm.export', Halaman.crm.f); if (!r.success) throw new Error(r.message);
        await unduhXlsx([{ nama: 'Kontak', rows: r.data.rows, kolom: [{ label: 'Nama', v: 'nama', w: 24 }, { label: 'Email', v: 'email', w: 26 }, { label: 'WhatsApp', v: 'wa', w: 16 }, { label: 'Status WA', v: 'statusWA', w: 14 }, { label: 'Segmen', v: 'segmen' }, { label: 'Tag', v: 'tag' }, { label: 'Opt-out', v: (k) => (k.optOut ? 'YA' : '') }, { label: 'Jumlah Pesan', v: 'jml' }, { label: 'Terakhir Dihubungi', v: 'terakhir', w: 18 }, { label: 'Catatan', v: 'catatan', w: 30 }] }], 'CRM_Kontak_LacakKerja.xlsx');
      });
    }
  }
};
