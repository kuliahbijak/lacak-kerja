/* =====================================================================
   pages-dokumen.js — Mesin dokumen: Dokumen Saya (unduh PDF + verifikasi), Tanda Tangan (PIN),
   Admin: Buat Dokumen (form otomatis dari placeholder template), Arsip, Generate Massal (slip gaji),
   Template (Google Docs), Pejabat penanda tangan.
   ===================================================================== */
'use strict';
const URL_VERIF = () => location.origin + location.pathname.replace(/index\.html$/, '').replace(/\/?$/, '/') + 'verifikasi.html#';

Halaman.dokumen = {
  judul: 'Dokumen & Surat', peran: SEMUA_PERAN,
  buka(el, q) {
    this.el = el; this.q = q;
    this.tab = q.tab || this.tab || (Sesi.admin() ? 'buat' : 'saya');
    if (!Sesi.admin() && ['saya', 'ttd'].indexOf(this.tab) < 0) this.tab = 'saya';
    this.render();
  },
  tabs() { return Sesi.admin() ? [['buat', 'Buat Dokumen'], ['arsip', 'Arsip'], ['massal', 'Generate Massal'], ['template', 'Template'], ['pejabat', 'Pejabat'], ['ttd', 'Tanda Tangan'], ['saya', 'Dokumen Saya']] : [['saya', 'Dokumen Saya'], ['ttd', 'Tanda Tangan']]; },
  render() {
    this.el.innerHTML = `<div class="ph"><div><h1>${Sesi.admin() ? 'Dokumen &amp; Surat' : 'Dokumen Saya'}</h1><p>Surat Keterangan Kerja, Paklaring, Surat Izin Cuti, dan Slip Gaji — PDF ber-QR yang keasliannya bisa dicek siapa saja.</p></div></div>
      <div class="seg mb12" style="overflow-x:auto;flex-wrap:nowrap;max-width:100%">${this.tabs().map((x) => '<button class="' + (this.tab === x[0] ? 'on' : '') + '" data-act="tab" data-t="' + x[0] + '">' + x[1] + '</button>').join('')}</div><div id="dTab">${UI.skel(4)}</div>`;
    this['tab_' + this.tab]();
  },
  isi(h) { const e = document.getElementById('dTab'); if (e) e.innerHTML = h; },
  kartuDok(x, admin) {
    return `<div class="box"><div class="row top"><span class="ib ${x.status === 'TERBIT' ? 'bg-sage' : x.status === 'DITARIK' ? 'bg-coral' : 'bg-cream'}" style="width:48px;height:48px;border-radius:14px;display:grid;place-items:center">${ic(x.kode === 'SLIP' ? 'receipt' : 'file-badge')}</span>
      <div class="grow" style="min-width:0"><b>${esc(x.judul)}</b><div class="small muted">${x.nomor ? 'No. ' + esc(x.nomor) + ' · ' : ''}${esc((x.terbit || x.dibuat || '').slice(0, 16))}${admin ? ' · oleh ' + esc(x.oleh) : ''}</div>
        <div class="row wrap mt8">${x.penandatangan.map((s) => '<span class="badge ' + (s.status === 'SETUJU' ? 'green' : 'cream') + ' tiny">' + esc(s.nama || 'Slot ' + s.slot) + (s.metode ? ' · ' + esc(s.metode) : '') + '</span>').join('')}${x.catatan ? '<span class="xs muted">' + esc(x.catatan) + '</span>' : ''}</div></div>
      <div style="display:flex;flex-direction:column;gap:6px;align-items:flex-end">${UI.st(x.status)}<div class="row wrap" style="justify-content:flex-end">
        ${x.status === 'TERBIT' || x.status === 'DITARIK' ? '<button class="btn sm primary" data-act="unduh" data-id="' + x.id + '">' + ic('download', 's14') + 'PDF</button>' : ''}
        ${x.kodeVerifikasi ? '<a class="btn sm soft" target="_blank" rel="noopener" href="' + URL_VERIF() + x.kodeVerifikasi + '">' + ic('qr-code', 's14') + 'Verifikasi</a>' : ''}
        ${admin && x.status === 'MENUNGGU_TTD' ? '<button class="btn sm soft" data-act="bypass" data-id="' + x.id + '">' + ic('stamp', 's14') + 'Terbitkan (bypass)</button>' : ''}
        ${admin && x.status !== 'DITARIK' && x.status !== 'BATAL' ? '<button class="btn sm soft danger-out" data-act="tarik" data-id="' + x.id + '" data-s="' + x.status + '">' + (x.status === 'TERBIT' ? 'Tarik' : 'Batalkan') + '</button>' : ''}</div></div></div></div>`;
  },

  // ---------------- dokumen saya & tanda tangan
  tab_saya() {
    swr('doksaya', 'dok.saya', {}, (d) => {
      this.saya = d;
      if (this.tab !== 'saya') return;
      this.isi(`<div class="card"><div class="card-h"><h3>Dokumen Milik Saya</h3><span class="badge">${d.dokumen.length} dokumen</span></div><div class="grid" style="gap:12px">${d.dokumen.length ? d.dokumen.map((x) => this.kartuDok(x)).join('') : UI.kosong('Belum ada dokumen. Slip gaji dan surat yang diterbitkan HRD untuk Anda akan muncul di sini.', 'file-text')}</div></div>
        <div class="info mt16">${ic('qr-code', 's18')}<span>Setiap dokumen memuat QR. Pihak lain (bank, kantor baru) dapat memindai QR atau membuka tautan verifikasi untuk memastikan dokumen asli dan belum ditarik.</span></div>`);
    }, { maxAge: 30 }).catch((e) => this.isi(UI.kosong(e.message, 'triangle-alert')));
  },
  tab_ttd() {
    swr('doksaya', 'dok.saya', {}, (d) => {
      this.saya = d;
      if (this.tab !== 'ttd') return;
      const pj = d.pejabat || [];
      this.isi(`<div class="grid g-8-4"><div class="card"><div class="card-h"><h3>Menunggu Tanda Tangan Saya</h3><span class="badge ${d.perluTtd.length ? 'red' : ''}">${d.perluTtd.length}</span></div>
        <div class="grid" style="gap:12px">${d.perluTtd.length ? d.perluTtd.map((x) => `<div class="box"><div class="row top"><span class="ib bg-cream" style="width:48px;height:48px;border-radius:14px;display:grid;place-items:center">${ic('pen-tool')}</span><div class="grow"><b>${esc(x.judul)}</b><div class="small muted">Diajukan ${esc(x.dibuat.slice(0, 16))} oleh ${esc(x.oleh)}</div></div><button class="btn sm deep" data-act="setujui" data-id="${x.id}">${ic('stamp', 's14')}Setujui dengan PIN</button></div></div>`).join('') : UI.kosong(pj.length ? 'Tidak ada dokumen yang menunggu tanda tangan Anda.' : 'Akun Anda tidak terdaftar sebagai pejabat penanda tangan.', 'pen-tool')}</div></div>
        <form class="card" data-kirim="aturPin"><div class="card-h"><div><h3>PIN Penanda Tangan</h3><p>${pj.length ? esc(pj.map((p) => p.jabatan).join(', ')) : 'Hanya untuk pejabat terdaftar'}</p></div><span class="ico">${ic('key-round')}</span></div>
          ${pj.length ? `${pj.some((p) => p.punyaPin) ? '<div class="field"><label>PIN lama</label><input class="inp" name="pinLama" type="password" inputmode="numeric" maxlength="6" autocomplete="off" required></div>' : '<div class="info warn mb12">' + ic('info', 's18') + '<span>Anda belum memiliki PIN. Buat PIN 6 angka untuk menyetujui dokumen.</span></div>'}
          <div class="field mt12"><label>PIN baru (6 angka)</label><input class="inp" name="pinBaru" type="password" inputmode="numeric" pattern="\\d{6}" maxlength="6" autocomplete="off" required></div>
          <button class="btn primary mt12" type="submit">Simpan PIN</button><p class="xs muted">PIN disimpan sebagai hash di server. Salah 5× = terkunci 15 menit. Lupa PIN? Minta Admin mereset di menu Pejabat.</p>` : UI.kosong('—', 'lock')}</form></div>`);
    }, { maxAge: 15 }).catch((e) => this.isi(UI.kosong(e.message, 'triangle-alert')));
  },

  // ---------------- buat dokumen (admin)
  async tab_buat() {
    this.isi(UI.skel(3, 'h120'));
    try {
      const [t, p] = await Promise.all([swr('doktpl', 'dok.template.list', {}, null, { maxAge: 120 }), swr('peg', 'pegawai.list', {}, null, { maxAge: 120 })]);
      this.tpl = t; this.pegList = p.pegawai;
      const q = this.q || {};
      const kode = q.kode || (this.form && this.form.kode) || 'SKK';
      this.isi(`<div class="grid g-4-8"><div class="card"><div class="card-h"><h3>1. Pilih Dokumen</h3></div>
        <div class="grid" style="gap:12px"><div class="field"><label>Jenis dokumen (template)</label><select class="inp" id="bKode" data-ubah="gantiKode">${UI.pilihan(t.template.filter((x) => x.aktif).map((x) => ({ v: x.kode, l: x.nama })), kode)}</select></div>
          <div class="field"><label>Pegawai</label><select class="inp" id="bPeg">${UI.pilihan(p.pegawai.map((x) => ({ v: x.id, l: x.nama + ' · ' + x.divisi + (x.aktif ? '' : ' (nonaktif)') })), q.id || '', '— pilih pegawai —')}</select></div>
          <div id="bParam"></div>
          <button class="btn primary" data-act="prefill">${ic('zap', 's18')}Isi Otomatis dari Data</button>
          <div class="info blue">${ic('info', 's18')}<span>Kolom terisi dari data pegawai, rekap absensi, payroll, atau pengajuan. Anda tetap bisa mengubahnya sebelum terbit. Nomor, tanggal, QR, dan kode verifikasi diisi server saat terbit.</span></div></div></div>
        <div class="card" id="bForm">${UI.kosong('Pilih jenis dokumen & pegawai, lalu tekan "Isi Otomatis".', 'file-text')}</div></div>`);
      this.paramKode(kode, q);
      if (q.id && q.kode) { this.q = {}; this.prefill(q); }
    } catch (e) { this.isi(UI.kosong(e.message, 'triangle-alert')); }
  },
  paramKode(kode, q) {
    q = q || {};
    const el = document.getElementById('bParam'); if (!el) return;
    if (kode === 'SLIP') el.innerHTML = '<div class="field"><label>Periode gaji</label><input class="inp" type="month" id="bPeriode" value="' + (q.periode || fmt.tambahHari(fmt.hariIni().slice(0, 8) + '01', -1).slice(0, 7)) + '"></div>';
    else if (kode === 'CUTI') el.innerHTML = '<div class="field"><label>ID pengajuan cuti (opsional)</label><input class="inp" id="bRef" value="' + esc(q.ref || '') + '" placeholder="PGJ-…"><span class="help">Buka dari menu Pengajuan → Persetujuan Tim → "Surat Izin" untuk mengisi otomatis.</span></div>';
    else if (kode === 'SKK') el.innerHTML = '<div class="field"><label>Keperluan</label><input class="inp" id="bKeperluan" placeholder="mis. pengajuan KPR, visa"></div>';
    else el.innerHTML = '';
  },
  async prefill(q) {
    q = q || {};
    const kode = q.kode || document.getElementById('bKode').value, id = q.id || document.getElementById('bPeg').value;
    if (!id) return UI.toast('Pilih pegawai.', 'warn');
    const per = document.getElementById('bPeriode'), ref = document.getElementById('bRef'), kep = document.getElementById('bKeperluan');
    const box = document.getElementById('bForm'); box.innerHTML = UI.skel(5);
    try {
      const r = await api('dok.prefill', { kode, idPegawai: id, periode: q.periode || (per && per.value), ref: q.ref || (ref && ref.value.trim()), keperluan: kep && kep.value });
      if (!r.success) throw new Error(r.message);
      this.form = { kode, idPegawai: id, template: r.data.template, isian: r.data.isian, pejabat: r.data.pejabat };
      this.renderForm();
    } catch (e) { box.innerHTML = UI.kosong(e.message, 'triangle-alert'); }
  },
  renderForm() {
    const f = this.form, t = f.template, v = f.isian, slip = t.kode === 'SLIP';
    const inp = (b) => {
      const val = v[b.kunci] == null ? '' : v[b.kunci], nm = 'de_' + b.kunci, wajib = b.wajib ? ' required' : '';
      if (b.tipe === 'area' || b.tipe === 'naskah') return '<textarea class="inp" name="' + nm + '"' + wajib + '>' + esc(val) + '</textarea>';
      if (b.tipe === 'pilihan') return '<select class="inp" name="' + nm + '">' + UI.pilihan(b.opsi || [], val) + '</select>';
      if (b.tipe === 'tanggal') return '<input class="inp" type="date" name="' + nm + '" value="' + esc(val) + '"' + wajib + '>';
      if (b.tipe === 'angka') return '<input class="inp" type="number" step="any" name="' + nm + '" value="' + esc(val) + '"' + wajib + (slip && b.kunci === 'TOTAL_DITERIMA' ? ' readonly' : '') + '>';
      return '<input class="inp" name="' + nm + '" value="' + esc(val) + '"' + wajib + '>';
    };
    document.getElementById('bForm').innerHTML = `<form data-kirim="kirimDok" id="fDok"><div class="card-h"><div><h3>2. Periksa Isian — ${esc(t.nama)}</h3><p>Template v${t.versi} · ${t.bidang.length} kolom · ${t.slot.length} penanda tangan</p></div>${t.fileId ? '<a class="btn sm soft" target="_blank" rel="noopener" href="https://docs.google.com/document/d/' + esc(t.fileId) + '/edit">' + ic('external-link', 's14') + 'Template</a>' : ''}</div>
      <div class="fgrid">${t.bidang.map((b) => '<div class="field ' + (b.tipe === 'area' || b.tipe === 'naskah' ? 'full' : '') + '"><label>' + esc(b.label) + (b.wajib ? ' <span class="t-coral">*</span>' : '') + (b.tipe === 'angka' && /GAJI|TUNJ|UANG|UPAH|POTONG|TOTAL/.test(b.kunci) ? ' <span class="xs muted" data-rp="' + b.kunci + '"></span>' : '') + '</label>' + inp(b) + (b.bantu ? '<span class="help">' + esc(b.bantu) + '</span>' : '') + '</div>').join('')}</div>
      ${v.CATATAN && slip ? '<div class="info warn mt12">' + ic('info', 's18') + '<span>' + esc(v.CATATAN) + '</span></div>' : ''}
      <div class="card-h mt20"><h3>3. Penanda Tangan</h3></div>
      <div class="fgrid">${t.slot.map((s) => '<div class="field"><label>' + esc(s.label) + ' (slot ' + s.slot + ')</label><select class="inp" name="pj_' + s.slot + '" required>' + UI.pilihan(f.pejabat.map((p) => ({ v: p.id, l: p.nama + ' — ' + p.jabatan + (p.punyaPin ? '' : ' (belum ada PIN)') })), s.pejabatId || (f.pejabat[0] || {}).id, '— pilih —') + '</select></div>').join('') || '<p class="muted">Template tanpa slot tanda tangan.</p>'}</div>
      <div class="row wrap mt20" style="justify-content:flex-end"><button class="btn soft" type="submit" data-aksi="draf">Simpan Draf</button><button class="btn indigo" type="submit" data-aksi="ajukan">${ic('send', 's18')}Ajukan ke Penanda Tangan</button><button class="btn primary" type="submit" data-aksi="terbit">${ic('stamp', 's18')}Terbitkan Langsung</button></div>
      <p class="xs muted" style="text-align:right">"Ajukan" = pejabat menyetujui dengan login + PIN. "Terbitkan langsung" = bypass Admin (alasan dicatat & tampil di halaman verifikasi).</p></form>`;
    const fm = document.getElementById('fDok');
    fm.querySelectorAll('[type=submit]').forEach((b) => b.addEventListener('click', () => (fm.dataset.aksi = b.dataset.aksi)));
    const rp = () => {
      if (slip) { const n = (k) => Number((fm['de_' + k] || {}).value) || 0; const tot = n('GAJI_POKOK') + n('TUNJANGAN_TETAP') + n('UANG_MAKAN') + n('UPAH_LEMBUR') - n('POTONGAN_TERLAMBAT') - n('POTONGAN_LAIN'); if (fm.de_TOTAL_DITERIMA) fm.de_TOTAL_DITERIMA.value = tot; }
      fm.querySelectorAll('[data-rp]').forEach((s) => { const i = fm['de_' + s.dataset.rp]; s.textContent = i && i.value ? '· ' + fmt.rp(i.value) : ''; });
    };
    fm.addEventListener('input', rp); rp();
  },

  // ---------------- arsip (admin)
  tab_arsip() {
    this.fa = this.fa || { status: '', kode: '', cari: '' };
    api('dok.list', this.fa).then((r) => {
      if (!r.success) throw new Error(r.message);
      const kodeList = ((this.tpl || Store.get('c_doktpl', { d: { template: [] } }).d).template || []).map((x) => ({ v: x.kode, l: x.nama }));
      this.isi(`<div class="card"><div class="row wrap mb12"><input class="inp white pill grow" placeholder="Cari judul atau nomor…" value="${esc(this.fa.cari)}" data-ketik="cariArsip"><select class="inp white pill" data-ubah="faKode" style="width:auto">${UI.pilihan(kodeList, this.fa.kode, 'Semua jenis')}</select><select class="inp white pill" data-ubah="faStatus" style="width:auto">${UI.pilihan(['DRAF', 'MENUNGGU_TTD', 'TERBIT', 'DITARIK', 'BATAL'], this.fa.status, 'Semua status')}</select></div>
        <div class="grid" style="gap:12px">${r.data.rows.length ? r.data.rows.map((x) => this.kartuDok(x, true)).join('') : UI.kosong('Belum ada dokumen.', 'file-text')}</div><div class="small muted mt12">${r.data.total} dokumen</div></div>`);
    }).catch((e) => this.isi(UI.kosong(e.message, 'triangle-alert')));
  },

  // ---------------- massal (admin)
  async tab_massal() {
    this.isi(UI.skel(3, 'h120'));
    try {
      const [t, p] = await Promise.all([swr('doktpl', 'dok.template.list', {}, null, { maxAge: 120 }), swr('peg', 'pegawai.list', {}, null, { maxAge: 120 })]);
      this.tpl = t;
      const aktif = p.pegawai.filter((x) => x.aktif);
      this.isi(`<div class="grid g-4-8"><div class="card"><div class="card-h"><div><h3>Generate Massal</h3><p>Contoh: slip gaji semua pegawai untuk satu periode.</p></div></div>
        <div class="grid" style="gap:12px"><div class="field"><label>Template</label><select class="inp" id="mKode">${UI.pilihan(t.template.filter((x) => x.aktif).map((x) => ({ v: x.kode, l: x.nama })), 'SLIP')}</select></div>
          <div class="field"><label>Periode (untuk slip gaji)</label><input class="inp" type="month" id="mPer" value="${fmt.tambahHari(fmt.hariIni().slice(0, 8) + '01', -1).slice(0, 7)}"></div>
          <div class="field"><label>Penanda tangan</label><select class="inp" id="mPj">${UI.pilihan(t.pejabat.filter((x) => x.aktif).map((x) => ({ v: x.id, l: x.nama + ' — ' + x.jabatan })), (t.pejabat[0] || {}).id)}</select></div>
          <button class="btn primary" data-act="massal">${ic('zap', 's18')}Masukkan ke Antrean</button>
          <div class="info warn">${ic('info', 's18')}<span>Dokumen diterbitkan langsung atas nama penanda tangan (metode BYPASS, tercatat). Diproses ±8 dokumen/menit oleh server; pegawai menerima notifikasi bila aktif.</span></div>
          <div id="mStatus"></div></div></div>
        <div class="card"><div class="card-h"><h3>Pilih Pegawai</h3><label class="row small"><input type="checkbox" id="mSemua" checked> Pilih semua (${aktif.length})</label></div>
          <div class="list" style="max-height:520px;overflow:auto" id="mList">${aktif.map((x) => '<label class="li" style="cursor:pointer"><input type="checkbox" value="' + esc(x.id) + '" checked>' + UI.avatar(x.nama, x.foto) + '<div class="grow"><b>' + esc(x.nama) + '</b><div class="s">' + esc(x.divisi) + ' · ' + esc(x.jabatan) + '</div></div></label>').join('')}</div></div></div>`);
      document.getElementById('mSemua').onchange = (e) => document.querySelectorAll('#mList input').forEach((i) => (i.checked = e.target.checked));
      this.statusMassal();
    } catch (e) { this.isi(UI.kosong(e.message, 'triangle-alert')); }
  },
  async statusMassal(proses) {
    const el = document.getElementById('mStatus'); if (!el) return;
    const r = await api('dok.massalStatus', { proses: !!proses }, { timeout: 90000 });
    if (!r.success) return;
    const s = r.data.ringkas, tot = s.MENUNGGU + s.SELESAI + s.GAGAL;
    el.innerHTML = tot ? `<div class="box"><div class="row between small"><b>Antrean dokumen</b><span>${s.SELESAI}/${tot} selesai</span></div><div class="progress mt8"><i style="width:${tot ? Math.round(s.SELESAI / tot * 100) : 0}%"></i></div><div class="row wrap mt8 xs"><span class="st Antri">${s.MENUNGGU} menunggu</span><span class="st Selesai">${s.SELESAI} selesai</span>${s.GAGAL ? '<span class="st Gagal">' + s.GAGAL + ' gagal</span>' : ''}</div>
      ${s.MENUNGGU ? '<button class="btn sm soft mt8" data-act="prosesMassal">' + ic('zap', 's14') + 'Proses sekarang</button>' : ''}${r.data.gagal.length ? '<div class="xs t-coral mt8">' + r.data.gagal.map((g) => esc(g.id + ': ' + g.galat)).join('<br>') + '</div>' : ''}</div>` : '';
    if (s.MENUNGGU && this.tab === 'massal') { clearTimeout(this.tMassal); this.tMassal = setTimeout(() => this.statusMassal(), 20000); }
  },

  // ---------------- template (admin)
  tab_template() {
    api('dok.template.list', {}).then((r) => {
      if (!r.success) throw new Error(r.message);
      this.tpl = r.data; Store.set('c_doktpl', { t: Date.now(), d: r.data });
      this.isi(`<div class="carousel" style="grid-auto-columns:minmax(240px,1fr)">${r.data.template.map((t, i) => `<div class="hero ${t.aktif ? (t.kode === 'SLIP' ? 'c-indigo' : 'c-sage') : 'c-slate'}"><span class="no">${String(i + 1).padStart(2, '0')}</span><div class="glyph">${ic(t.kode === 'SLIP' ? 'receipt' : 'file-badge', 's26')}</div><h4>${esc(t.nama)}</h4><div class="sub">Kode ${esc(t.kode)} · v${t.versi} · ${t.bidang.length} kolom · ${t.slot.length} TTD${t.aktif ? '' : ' · nonaktif'}</div>
          <div class="foot"><a class="pill-w" target="_blank" rel="noopener" href="${esc(t.url)}">Desain di Docs</a><button class="pill-w" data-act="aturTpl" data-k="${esc(t.kode)}">Atur</button></div></div>`).join('')}
        <button class="dashed" data-act="tplBaru"><span class="plus">${ic('plus', 's22')}</span><b>Tambah Template</b><span class="muted small">Dari Google Docs Anda</span></button></div>
        <div class="card mt20"><div class="card-h"><h3>Cara Mendesain Template</h3></div><div class="grid g2 small">
          <div><p style="margin-top:0">Buka template di Google Docs, ubah kop, logo, huruf, dan kalimat sesuka Anda. Tulis isian sebagai <span class="code">{{NAMA_KOLOM}}</span>. Setelah selesai, tekan <b>Atur → Pindai Ulang</b> agar form mengikuti template.</p>
            <ul style="padding-left:18px"><li><span class="code">{{NAMA_PEGAWAI}}</span>, <span class="code">{{JABATAN_PEGAWAI}}</span>, <span class="code">{{DIVISI}}</span>, <span class="code">{{TGL_MASUK|tanggal}}</span></li><li>Sistem: <span class="code">{{NOMOR}}</span>, <span class="code">{{TANGGAL}}</span>, <span class="code">{{QR}}</span>, <span class="code">{{KODE_VERIFIKASI}}</span></li><li>Pejabat: <span class="code">{{NAMA_PEJABAT}}</span>, <span class="code">{{JABATAN}}</span>, <span class="code">{{TTD}}</span> (slot 2: akhiran _2)</li></ul></div>
          <div><p style="margin-top:0">Pengubah tampilan:</p><ul style="padding-left:18px"><li><span class="code">|kapital</span> → HURUF BESAR, <span class="code">|judul</span> → Huruf Awal Besar</li><li><span class="code">|rupiah</span> → Rp1.500.000, <span class="code">|terbilang:rupiah</span> → satu juta … rupiah</li><li><span class="code">|tanggal</span> → 28 November 2026, <span class="code">|bawaan:teks</span> → isi cadangan</li><li>Blok bersyarat: <span class="code">{{?CATATAN}} … {{/CATATAN}}</span> hilang bila kosong</li></ul></div></div></div>`);
    }).catch((e) => this.isi(UI.kosong(e.message, 'triangle-alert')));
  },
  aturTemplate(t) {
    const pj = this.tpl.pejabat || [];
    const m = UI.modal({ judul: 'Atur Template ' + t.nama, lebar: 'wide', isi: `<div class="row wrap mb12"><button class="btn soft" data-pindai>${ic('refresh-cw', 's18')}Pindai Ulang dari Google Docs</button><a class="btn soft" target="_blank" rel="noopener" href="${esc(t.url)}">${ic('external-link', 's18')}Buka Template</a><label class="row"><span class="switch"><input type="checkbox" data-aktif ${t.aktif ? 'checked' : ''}><span></span></span>Aktif</label></div>
      <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Placeholder</th><th>Label di form</th><th>Tipe</th><th>Wajib</th><th>Bantuan</th></tr></thead><tbody>${t.bidang.map((b, i) => `<tr data-i="${i}"><td class="mono small">{{${esc(b.kunci)}}}</td><td><input class="inp white" style="min-height:36px" data-f="label" value="${esc(b.label)}"></td><td><select class="inp white" style="min-height:36px" data-f="tipe">${UI.pilihan(['teks', 'area', 'tanggal', 'angka', 'pilihan', 'naskah'], b.tipe)}</select></td><td><input type="checkbox" data-f="wajib" ${b.wajib ? 'checked' : ''}></td><td><input class="inp white" style="min-height:36px" data-f="bantu" value="${esc(b.bantu || '')}" placeholder="${b.tipe === 'pilihan' ? 'opsi dipisah koma' : ''}"></td></tr>`).join('')}</tbody></table></div>
      <h4 class="mt20">Penanda tangan</h4>${t.slot.map((s, i) => `<div class="fgrid mb8" data-s="${i}"><div class="field"><label>Label slot ${s.slot}</label><input class="inp" data-f="label" value="${esc(s.label)}"></div><div class="field"><label>Pejabat bawaan</label><select class="inp" data-f="pejabatId">${UI.pilihan(pj.map((p) => ({ v: p.id, l: p.nama + ' — ' + p.jabatan })), s.pejabatId, '— pilih saat membuat —')}</select></div>
        <div class="field"><label>Tanda</label><select class="inp" data-f="tanda">${UI.pilihan([{ v: 'qr+spesimen', l: 'QR + spesimen TTD' }, { v: 'spesimen', l: 'Spesimen TTD' }, { v: 'qr', l: 'QR saja' }, { v: 'kosong', l: 'Kosong (TTD basah)' }], s.tanda)}</select></div><label class="row"><input type="checkbox" data-f="wajibSetuju" ${s.wajibSetuju ? 'checked' : ''}> Wajib disetujui pejabat (PIN)</label></div>`).join('') || '<p class="muted">Tidak ada slot TTD.</p>'}`,
      kaki: '<button class="btn soft" data-tutup>Tutup</button><button class="btn primary" data-simpan>Simpan Pengaturan</button>' });
    m.$('[data-pindai]').onclick = (e) => UI.sibuk(e.currentTarget, async () => { const r = await api('dok.template.pindai', { kode: t.kode }); if (!r.success) throw new Error(r.message); UI.toast(r.message, 'ok'); m.tutup(); cacheHapus('doktpl'); this.tab_template(); });
    m.$('[data-simpan]').onclick = (e) => UI.sibuk(e.currentTarget, async () => {
      const bidang = t.bidang.map((b, i) => { const tr = m.$('[data-i="' + i + '"]'), g = (f) => tr.querySelector('[data-f="' + f + '"]'); const tipe = g('tipe').value; return Object.assign({}, b, { label: g('label').value, tipe, wajib: g('wajib').checked, bantu: tipe === 'pilihan' ? '' : g('bantu').value, opsi: tipe === 'pilihan' ? g('bantu').value.split(',').map((x) => x.trim()).filter(Boolean) : b.opsi || [] }); });
      const slot = t.slot.map((s, i) => { const d = m.$('[data-s="' + i + '"]'), g = (f) => d.querySelector('[data-f="' + f + '"]'); return Object.assign({}, s, { label: g('label').value, pejabatId: g('pejabatId').value, tanda: g('tanda').value, wajibSetuju: g('wajibSetuju').checked }); });
      const r = await api('dok.template.simpan', { kode: t.kode, bidang, slot, aktif: m.$('[data-aktif]').checked });
      if (!r.success) throw new Error(r.message);
      UI.toast(r.message, 'ok'); m.tutup(); cacheHapus('doktpl'); this.tab_template();
    });
  },

  // ---------------- pejabat (admin)
  tab_pejabat() {
    api('dok.pejabat.list', {}).then((r) => {
      if (!r.success) throw new Error(r.message);
      this.pj = r.data;
      this.isi(`<div class="card"><div class="card-h"><div><h3>Pejabat Penanda Tangan</h3><p>Email pejabat harus sama dengan email login (untuk menyetujui dengan PIN).</p></div><button class="btn primary" data-act="editPj">${ic('plus', 's18')}Tambah Pejabat</button></div>
        <div class="list">${r.data.length ? r.data.map((p) => `<div class="li">${UI.avatar(p.nama, '', 'lg')}<div class="grow"><b>${esc(p.nama)}${p.gelar ? ', ' + esc(p.gelar) : ''}</b><div class="s">${esc(p.jabatan)} · ${esc(p.email)}${p.nip ? ' · NIP ' + esc(p.nip) : ''}</div></div>${p.spesimen ? '<span class="badge green tiny">Spesimen</span>' : '<span class="badge tiny">Tanpa spesimen</span>'}${p.punyaPin ? '<span class="badge indigo tiny">PIN</span>' : '<span class="badge soft-red tiny">Belum PIN</span>'}${p.aktif ? '' : '<span class="badge tiny">Nonaktif</span>'}<button class="btn sm soft" data-act="editPj" data-id="${esc(p.id)}">${ic('pencil', 's14')}Ubah</button></div>`).join('') : UI.kosong('Belum ada pejabat.', 'stamp')}</div></div>`);
    }).catch((e) => this.isi(UI.kosong(e.message, 'triangle-alert')));
  },
  editorPejabat(p) {
    p = p || { nama: '', gelar: '', nip: '', jabatan: '', email: '', aktif: true };
    let spes = null;
    const m = UI.modal({ judul: p.id ? 'Ubah Pejabat' : 'Tambah Pejabat', isi: `<form class="fgrid" id="fPj"><div class="field"><label>Nama</label><input class="inp" name="nama" value="${esc(p.nama)}" required></div><div class="field"><label>Gelar</label><input class="inp" name="gelar" value="${esc(p.gelar)}"></div>
      <div class="field"><label>Jabatan</label><input class="inp" name="jabatan" value="${esc(p.jabatan)}" required></div><div class="field"><label>NIP / NIK</label><input class="inp" name="nip" value="${esc(p.nip)}"></div>
      <div class="field full"><label>Email login</label><input class="inp" type="email" name="email" value="${esc(p.email)}" required></div>
      <div class="field full"><label>Spesimen tanda tangan (PNG latar transparan, opsional)</label><input type="file" accept="image/png,image/jpeg" data-spes class="inp"></div>
      <label class="row"><span class="switch"><input type="checkbox" name="aktif" ${p.aktif ? 'checked' : ''}><span></span></span>Aktif</label>${p.id ? '<label class="row"><input type="checkbox" name="resetPin"> Reset PIN pejabat</label>' : ''}</form>`,
      kaki: '<button class="btn soft" data-tutup>Batal</button><button class="btn primary" data-simpan>Simpan</button>' });
    m.$('[data-spes]').onchange = async (e) => { const f = e.target.files[0]; if (f) spes = /png/.test(f.type) ? await bacaFileDataUrl(f) : await kompresGambar(f, 800, 0.9); };
    m.$('[data-simpan]').onclick = (e) => UI.sibuk(e.currentTarget, async () => {
      const d = UI.isiForm(m.$('#fPj'));
      const r = await api('dok.pejabat.simpan', Object.assign(d, { id: p.id, spesimen: spes }));
      if (!r.success) throw new Error(r.message);
      UI.toast(r.message, 'ok'); m.tutup(); cacheHapus('doktpl'); this.tab_pejabat();
    });
  },
  aksi: {
    tab(el) { const h = Halaman.dokumen; h.tab = el.dataset.t; h.q = {}; history.replaceState(null, '', '#/dokumen?tab=' + h.tab); h.render(); },
    gantiKode(el) { Halaman.dokumen.paramKode(el.value); document.getElementById('bForm').innerHTML = UI.kosong('Tekan "Isi Otomatis" untuk memuat form ' + el.options[el.selectedIndex].text + '.', 'file-text'); },
    prefill(el) { UI.sibuk(el, () => Halaman.dokumen.prefill()); },
    kirimDok(form) {
      const h = Halaman.dokumen, f = h.form, aksi = form.dataset.aksi || 'draf';
      const isian = {}; f.template.bidang.forEach((b) => { const i = form['de_' + b.kunci]; if (i) isian[b.kunci] = i.value; });
      if (f.isian._periode) isian._periode = f.isian._periode;
      const pejabat = {}; f.template.slot.forEach((s) => { const i = form['pj_' + s.slot]; if (i) pejabat[s.slot] = i.value; });
      const btn = form.querySelector('[data-aksi="' + aksi + '"]');
      UI.sibuk(btn, async () => {
        let alasan = '';
        if (aksi === 'terbit') { alasan = await UI.tanya('Terbitkan langsung', 'Alasan penerbitan langsung (dicatat)', { ph: 'mis. disetujui lisan oleh HR Manager', tombol: 'Terbitkan', gaya: 'primary' }); if (!alasan) return; }
        const r = await api('dok.buat', { kode: f.kode, idPegawai: f.idPegawai, isian, pejabat, aksi, alasan }, { timeout: 120000 });
        if (!r.success) throw new Error(r.message);
        UI.toast(r.message, 'ok');
        if (r.data.status === 'TERBIT') UI.modal({ judul: 'Dokumen Terbit', isi: `<div class="geo-ring" style="color:var(--sage-deep)"><div class="gi">${ic('badge-check', 's32')}</div></div><h3 style="text-align:center">${esc(r.data.judul)}</h3><p style="text-align:center" class="muted">Nomor <b>${esc(r.data.nomor)}</b></p>`,
          kaki: '<a class="btn soft" target="_blank" rel="noopener" href="' + URL_VERIF() + r.data.kodeVerifikasi + '">' + ic('qr-code', 's18') + 'Halaman verifikasi</a><button class="btn primary" data-unduh="' + r.data.id + '">' + ic('download', 's18') + 'Unduh PDF</button>', onBuka: (m) => { m.$('[data-unduh]').onclick = (e) => Halaman.dokumen.aksi.unduh(e.currentTarget); } });
        h.form = null; document.getElementById('bForm').innerHTML = UI.kosong('Dokumen tersimpan. Lihat di tab Arsip.', 'circle-check');
      });
    },
    unduh(el) { UI.sibuk(el, async () => { const r = await api('dok.unduh', { id: el.dataset.id || el.dataset.unduh }, { timeout: 90000 }); if (!r.success) throw new Error(r.message); unduhBlob(dataUrlKeBlob(r.data.src), r.data.nama); }); },
    async tarik(el) {
      const terbit = el.dataset.s === 'TERBIT';
      const a = await UI.tanya(terbit ? 'Tarik dokumen' : 'Batalkan dokumen', 'Alasan', { pesan: terbit ? 'Dokumen yang ditarik akan tampil "DITARIK" di halaman verifikasi. Untuk perbaikan, buat dokumen baru.' : '', tombol: terbit ? 'Tarik' : 'Batalkan', gaya: 'coral' });
      if (!a) return;
      UI.sibuk(el, async () => { const r = await api('dok.tarik', { id: el.dataset.id, alasan: a }); if (!r.success) throw new Error(r.message); UI.toast(r.message, 'ok'); Halaman.dokumen.tab_arsip(); });
    },
    async bypass(el) {
      const a = await UI.tanya('Terbitkan tanpa PIN pejabat', 'Alasan bypass', { pesan: 'Metode BYPASS tercatat di log dan tampil di halaman verifikasi.', tombol: 'Terbitkan', gaya: 'primary' });
      if (!a) return;
      UI.sibuk(el, async () => { const r = await api('dok.setujui', { id: el.dataset.id, bypass: true, catatan: a }, { timeout: 120000 }); if (!r.success) throw new Error(r.message); UI.toast(r.message, 'ok'); Halaman.dokumen.tab_arsip(); });
    },
    async setujui(el) {
      const pin = await UI.tanya('Setujui dokumen', 'PIN penanda tangan (6 angka)', { tipe: 'password', mode: 'numeric', tombol: 'Setujui & Tandatangani', gaya: 'deep' });
      if (!pin) return;
      UI.sibuk(el, async () => { const r = await api('dok.setujui', { id: el.dataset.id, pin }, { timeout: 120000 }); if (!r.success) throw new Error(r.message); UI.toast(r.message, 'ok'); cacheHapus('doksaya'); Halaman.dokumen.tab_ttd(); });
    },
    aturPin(form) { const d = UI.isiForm(form); UI.sibuk(form.querySelector('[type=submit]'), async () => { const r = await api('dok.pin.atur', d); if (!r.success) throw new Error(r.message); UI.toast(r.message, 'ok'); cacheHapus('doksaya'); Halaman.dokumen.tab_ttd(); }); },
    massal(el) {
      const ids = [...document.querySelectorAll('#mList input:checked')].map((i) => i.value);
      if (!ids.length) return UI.toast('Pilih minimal satu pegawai.', 'warn');
      UI.sibuk(el, async () => {
        const kode = document.getElementById('mKode').value, pj = {}; pj[1] = document.getElementById('mPj').value;
        const r = await api('dok.massal', { kode, periode: document.getElementById('mPer').value, ids, pejabat: pj });
        if (!r.success) throw new Error(r.message);
        UI.toast(r.message, 'ok'); Halaman.dokumen.statusMassal(true);
      });
    },
    prosesMassal(el) { UI.sibuk(el, () => Halaman.dokumen.statusMassal(true)); },
    cariArsip(el) { const h = Halaman.dokumen; h.fa.cari = el.value; h.tab_arsip(); },
    faKode(el) { const h = Halaman.dokumen; h.fa.kode = el.value; h.tab_arsip(); },
    faStatus(el) { const h = Halaman.dokumen; h.fa.status = el.value; h.tab_arsip(); },
    aturTpl(el) { const h = Halaman.dokumen; h.aturTemplate(h.tpl.template.find((t) => t.kode === el.dataset.k)); },
    async tplBaru() {
      const h = Halaman.dokumen;
      const m = UI.modal({ judul: 'Tambah Template', isi: `<form class="grid" style="gap:12px" id="fTpl"><div class="field"><label>Kode (huruf/angka, maks 8)</label><input class="inp" name="kode" maxlength="8" placeholder="mis. SPT" required style="text-transform:uppercase"></div><div class="field"><label>Nama dokumen</label><input class="inp" name="nama" placeholder="mis. Surat Perintah Tugas" required></div><div class="field"><label>URL Google Docs template</label><input class="inp" name="url" placeholder="https://docs.google.com/document/d/…/edit" required></div><div class="info">${ic('info', 's18')}<span>Template harus milik/dapat dibuka akun pemilik aplikasi. Tulis isian sebagai {{NAMA_KOLOM}}.</span></div></form>`,
        kaki: '<button class="btn soft" data-tutup>Batal</button><button class="btn primary" data-ok>Pindai &amp; Simpan</button>' });
      m.$('[data-ok]').onclick = (e) => UI.sibuk(e.currentTarget, async () => { const d = UI.isiForm(m.$('#fTpl')); const r = await api('dok.template.pindai', d); if (!r.success) throw new Error(r.message); UI.toast(r.message, 'ok'); m.tutup(); cacheHapus('doktpl'); h.tab_template(); });
    },
    editPj(el) { const h = Halaman.dokumen; h.editorPejabat((h.pj || []).find((x) => x.id === el.dataset.id)); }
  },
  keluar() { clearTimeout(this.tMassal); }
};
