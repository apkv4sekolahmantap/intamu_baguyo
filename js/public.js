'use strict';
// ═════════════ HALAMAN PUBLIK ═════════════
function applyBoot(b) {
  S.cfg = b.cfg || S.cfg || {};
  S.personel = (b.personel || S.personel || []);
  S.galeri = (b.galeri || S.galeri || []);
}
function renderBrand() {
  const c = S.cfg;
  $$('[data-bind]').forEach(e => { const v = c[e.dataset.bind]; if (v) e.textContent = v; else if (['kontak', 'pengaduan'].indexOf(e.dataset.bind) >= 0) e.textContent = '-'; });
  if (c.namaLengkap) document.title = c.namaLengkap;
  const soc = [['facebook', 'Facebook'], ['instagram', 'Instagram'], ['youtube', 'YouTube']]
    .filter(s => /^https?:\/\//i.test(c[s[0]] || ''))
    .map(s => '<a class="chip" href="' + esc(c[s[0]]) + '" target="_blank" rel="noopener noreferrer">' + s[1] + '</a>').join('');
  $('#socials').innerHTML = soc || '<span class="muted" style="font-size:14px">Belum ada tautan media sosial.</span>';
  $('#yr').textContent = new Date().getFullYear();
}
function gtkCard(p, withGo) {
  const bg = colorOf(p.nama);
  return '<article class="gtk"><div class="ph" style="background-color:' + bg + '"><span class="ini">' + esc(initials(p.nama)) + '</span>' +
    (p.foto ? '<img src="' + esc(fotoSrc(p.foto)) + '" alt="Foto ' + esc(p.nama) + '" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">' : '') + '</div>' +
    '<div class="bd"><h3>' + esc(p.nama) + '</h3><div class="jab">' + esc(p.jabatan) + '</div>' + (p.unit ? '<span class="tag">' + esc(p.unit) + '</span>' : '') + '<p class="tp">' + esc(p.tupoksi) + '</p>' +
    (withGo ? '<button class="go" data-act="meet" data-id="' + esc(p.id) + '">Temui ' + ic('arrow-r', 'sm') + '</button>' : '') + '</div></article>';
}
function skelCards(n) { return '<div class="gtk-grid">' + new Array(n + 1).join('<article class="gtk"><div class="ph skel" style="border-radius:0"></div><div class="bd"><div class="skel" style="height:22px;width:80%"></div><div class="skel" style="height:14px;width:50%;margin-top:8px"></div><div class="skel" style="height:44px;margin-top:10px"></div></div></article>') + '</div>'; }
function renderDirectory() {
  const body = $('#orgBody'), chips = $('#orgChips');
  if (!S.bootLoaded) {
    $('#heroGtkN').textContent = '–';
    chips.innerHTML = '';
    body.innerHTML = S.bootError ? '<div class="err-box" style="margin-top:16px"><b>Data belum dapat dimuat.</b><br>' + esc(S.bootError) + '<div class="mt"><button class="btn btn-sm" data-act="boot-retry">' + ic('refresh', 'sm') + 'Coba Lagi</button></div></div>' : skelCards(6);
    return;
  }
  const all = S.personel.filter(p => p.tampil && p.aktif !== false).sort((a, b) => a.urutan - b.urutan);
  $('#heroGtkN').textContent = all.length ? all.length + ' GTK' : '–';
  const cnt = {}; all.forEach(p => { const k = kelOf(p); cnt[k] = (cnt[k] || 0) + 1; });
  const groups = KEL.filter(k => cnt[k]);
  if (S.orgGrp !== 'Semua' && !cnt[S.orgGrp]) S.orgGrp = 'Semua';
  chips.innerHTML = ['Semua'].concat(groups).map(k => '<button class="chip' + (k === S.orgGrp ? ' on' : '') + '" data-act="orggrp" data-v="' + esc(k) + '">' + (k === 'Semua' ? 'Semua' : esc(KEL_LABEL[k])) + ' <span class="n">' + (k === 'Semua' ? all.length : cnt[k]) + '</span></button>').join('');
  if (!all.length) { body.innerHTML = '<div class="empty">' + ic('users') + '<b>Belum ada data GTK</b>Data akan tampil setelah petugas menambahkannya.</div>'; return; }
  const q = S.orgQ.toLowerCase().trim();
  const list = all.filter(p => (S.orgGrp === 'Semua' || kelOf(p) === S.orgGrp) && (!q || (p.nama + ' ' + p.jabatan + ' ' + (p.unit || '')).toLowerCase().indexOf(q) >= 0));
  if (!list.length) { body.innerHTML = '<div class="empty">' + ic('search') + '<b>Tidak ditemukan</b>Coba kata kunci atau kelompok lain.</div>'; return; }
  body.innerHTML = groups.map(k => {
    const items = list.filter(p => kelOf(p) === k);
    return items.length ? '<div class="grp-t">' + KEL_LABEL[k] + ' <span class="cnt">' + items.length + '</span></div><div class="gtk-grid">' + items.map(p => gtkCard(p, true)).join('') + '</div>' : '';
  }).join('');
}
/** Data publik: tampil dulu dari cache lokal, lalu diperbarui di latar belakang bila versinya berubah. */
let bootBusy = false;
function renderAllPublic() { renderBrand(); renderDirectory(); renderGaleriPublic(); renderKategori(); tujuanLabel(); if (!$('#tujuanPop').hidden) renderTujuanList(); }
async function loadBoot() {
  if (bootBusy) return; bootBusy = true;
  try {
    let r = null;
    if (window.__bootP) { r = await window.__bootP; window.__bootP = null; }   // sudah mulai diunduh sejak <head>
    if (!r || !r.success) r = await withRetry(() => API.get('boot', { v: S.boot && S.boot.v }), 2);
    if (!r || !r.success) throw new Error((r && r.message) || 'Gagal memuat data.');
    S.bootError = '';
    if (!r.data.unchanged) {
      ls.setJ('bt_boot', r.data); S.boot = r.data; S.bootLoaded = true;
      if (!(S.user && isAdmin())) { applyBoot(r.data); renderAllPublic(); }
    } else if (!S.bootLoaded) { S.bootLoaded = true; renderAllPublic(); }
  } catch (e) {
    if (!S.bootLoaded) { S.bootError = netMsg(e); renderDirectory(); if ($('#tujuanPop') && !$('#tujuanPop').hidden) renderTujuanList(); }
  } finally { bootBusy = false; }
}
function renderGaleriPublic() {
  const cats = ['Semua'].concat(Array.from(new Set(S.galeri.map(g => g.kategori).filter(Boolean))));
  if (cats.indexOf(S.galCat) < 0) S.galCat = 'Semua';
  $('#galFilter').innerHTML = cats.map(c => '<button class="chip' + (c === S.galCat ? ' on' : '') + '" data-act="galcat" data-v="' + esc(c) + '">' + (c === 'Semua' ? 'Semua Kegiatan' : esc(c)) + '</button>').join('');
  const list = S.galeri.filter(g => S.galCat === 'Semua' || g.kategori === S.galCat);
  $('#galGrid').innerHTML = list.length ? list.map((g, i) => '<button class="gal" data-act="lightbox" data-i="' + i + '"><div class="im">' + (g.foto ? '<img src="' + esc(fotoSrc(g.foto)) + '" alt="' + esc(g.judul) + '" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">' : ic('image')) + '</div>' +
    '<div class="cap"><div class="k">' + esc(g.kategori) + '</div><div class="t">' + esc(g.judul) + '</div><div class="d">' + ic('calendar', 'sm') + tgl(g.tanggal) + '</div></div></button>').join('')
    : '<div class="empty" style="grid-column:1/-1">' + ic('images') + '<b>Belum ada foto kegiatan</b></div>';
}
function lightbox(i) {
  const list = S.galeri.filter(g => S.galCat === 'Semua' || g.kategori === S.galCat);
  if (!list.length) return;
  i = (i + list.length) % list.length;
  const g = list[i];
  openModal('<div class="lb"><button class="x" data-act="mclose" aria-label="Tutup">' + ic('x') + '</button>' +
    (g.foto ? '<img src="' + esc(fotoSrc(g.foto).replace('sz=w640', 'sz=w1600')) + '" alt="' + esc(g.judul) + '" referrerpolicy="no-referrer">' : '<div class="ph">' + ic('image', 'lg') + '</div>') +
    (list.length > 1 ? '<button class="nav l" data-act="lb" data-i="' + (i - 1) + '" aria-label="Sebelumnya">' + ic('chev-l') + '</button><button class="nav r" data-act="lb" data-i="' + (i + 1) + '" aria-label="Berikutnya">' + ic('chev-r') + '</button>' : '') +
    '<div class="cp"><div class="eyebrow">' + esc(g.kategori) + '</div><h3 style="margin:4px 0">' + esc(g.judul) + '</h3><div class="muted">' + tgl(g.tanggal) + '</div></div></div>', 'xl');
}
let qrLoading = false;
function loadQr() {
  const url = S.cfg.urlAplikasi || (location.origin + location.pathname);
  const box = $('#qrBox');
  const draw = () => { try { const q = window.qrcode(0, 'M'); q.addData(url); q.make(); box.innerHTML = '<img alt="QR code buku tamu" style="image-rendering:pixelated" src="' + q.createDataURL(6, 2) + '">'; } catch (e) { box.textContent = 'QR gagal dibuat'; } };
  if (window.qrcode) { draw(); return; }
  if (qrLoading) return; qrLoading = true;
  const s = document.createElement('script');
  s.src = 'https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.js'; s.onload = draw; s.onerror = () => { box.textContent = 'QR tidak dapat dimuat'; qrLoading = false; };
  document.head.appendChild(s);
}
ENTER.tentang = loadQr;
ENTER.galeri = renderGaleriPublic;
ENTER.beranda = () => {};
ENTER.organisasi = renderDirectory;

// ── Formulir buku tamu ──────────────────────────────────────
const F = {
  get: id => $('#' + id),
  val: id => ($('#' + id).value || '').trim()
};
function setDefaultDateTime() {
  const n = new Date();
  $('#f_tgl').value = ymd(n); $('#f_jam').value = hm(n);
  $('#f_tgl').max = ymd(new Date(n.getTime() + 86400000));
}
function renderKategori() {
  const list = (S.cfg.kategoriTamu || []);
  $('#f_kategori').innerHTML = list.map(k => '<button type="button" role="radio" aria-checked="' + (k === S.kategori) + '" class="chip' + (k === S.kategori ? ' on' : '') + '" data-act="kat" data-v="' + esc(k) + '">' + esc(k) + '</button>').join('');
  $('#quickChips').innerHTML = (S.cfg.tujuanUmum || []).map(t => '<button type="button" class="chip" data-act="quick" data-v="' + esc(t) + '">' + esc(t) + '</button>').join('');
}
function tujuanLabel() {
  const t = S.tujuan, b = $('#tujuanBtn');
  if (!t) b.innerHTML = '<span class="txt"><span class="t1 muted" style="font-weight:500">Pilih nama GTK atau unit layanan</span></span>' + ic('chev-d');
  else if (t.type === 'gtk') { const p = S.personel.filter(x => x.id === t.id)[0]; b.innerHTML = avatar(t.nama, p && p.foto, 'lg') + '<span class="txt"><div class="t1">' + esc(t.nama) + '</div><div class="t2">' + esc(t.jab) + '</div></span>' + ic('chev-d'); }
  else b.innerHTML = '<span class="av lg" style="background:#0e7490">' + ic('home') + '</span><span class="txt"><div class="t1">' + esc(t.nama) + '</div><div class="t2">Unit layanan</div></span>' + ic('chev-d');
}
function renderTujuanList() {
  const q = ($('#tujuanQ').value || '').toLowerCase().trim();
  const match = s => !q || String(s).toLowerCase().indexOf(q) >= 0;
  let h = '';
  KEL.forEach(k => {
    const items = S.personel.filter(p => p.aktif !== false && kelOf(p) === k && (match(p.nama) || match(p.jabatan))).sort((a, b) => a.urutan - b.urutan);
    if (items.length) h += '<div class="sel-grp">' + KEL_LABEL[k] + '</div>' + items.map(p => '<button type="button" role="option" class="sel-opt' + (S.tujuan && S.tujuan.id === p.id ? ' on' : '') + '" data-act="pick" data-t="gtk" data-id="' + esc(p.id) + '">' + avatar(p.nama, p.foto) + '<span><div class="t1">' + esc(p.nama) + '</div><div class="t2">' + esc(p.jabatan) + '</div></span></button>').join('');
  });
  const units = (S.cfg.unitLayanan || []).filter(match);
  if (units.length) h += '<div class="sel-grp">Unit Layanan</div>' + units.map(u => '<button type="button" role="option" class="sel-opt' + (S.tujuan && S.tujuan.id === u ? ' on' : '') + '" data-act="pick" data-t="unit" data-id="' + esc(u) + '"><span class="av" style="background:#0e7490">' + ic('home', 'sm') + '</span><span><div class="t1">' + esc(u) + '</div><div class="t2">Unit layanan</div></span></button>').join('');
  $('#tujuanList').innerHTML = !S.bootLoaded ? '<div class="sel-empty">' + (S.bootError ? 'Daftar GTK belum dapat dimuat. <button class="btn btn-sm" data-act="boot-retry">Coba Lagi</button>' : '<span class="spin"></span> Memuat daftar GTK…') + '</div>' : (h || '<div class="sel-empty">Tidak ada hasil untuk “' + esc(q) + '”.</div>');
}
function openSelect() {
  $('#tujuanPop').hidden = false; $('#tujuanBtn').setAttribute('aria-expanded', 'true');
  $('#tujuanQ').value = ''; renderTujuanList();
  if (matchMedia('(hover:hover)').matches) $('#tujuanQ').focus();
}
function closeSelect() { const p = $('#tujuanPop'); if (p && !p.hidden) { p.hidden = true; $('#tujuanBtn').setAttribute('aria-expanded', 'false'); } }
function pickTujuan(type, id) {
  if (type === 'gtk') { const p = S.personel.filter(x => x.id === id)[0]; if (!p) return; S.tujuan = { type: 'gtk', id: p.id, nama: p.nama, jab: p.jabatan }; }
  else S.tujuan = { type: 'unit', id: id, nama: id };
  tujuanLabel(); closeSelect(); clearErr('tujuan'); saveDraft();
}
function setErr(k, msg) {
  const e = $('[data-err="' + k + '"]'); if (e) e.textContent = msg || '';
  const m = { nama: 'f_nama', instansi: 'f_instansi', hp: 'f_hp', tanggal: 'f_tgl', jam: 'f_jam', gf_nama: 'gf_nama', gf_jab: 'gf_jab', gf_tp: 'gf_tp' }[k];
  if (m) $('#' + m).classList.toggle('err', !!msg);
  if (k === 'tujuan') $('#tujuanField').classList.toggle('err', !!msg);
}
const clearErr = k => setErr(k, '');
function validateTamu() {
  const e = {};
  if (F.val('f_nama').length < 2) e.nama = 'Nama lengkap wajib diisi.';
  if (!F.val('f_instansi')) e.instansi = 'Pekerjaan / asal instansi wajib diisi.';
  const hp = F.val('f_hp').replace(/[\s\-().]/g, '');
  if (!/^(\+?62|0)8\d{7,12}$/.test(hp)) e.hp = 'Nomor HP/WhatsApp tidak valid (contoh: 0812xxxxxxxx).';
  if (!F.val('f_tgl')) e.tanggal = 'Tanggal wajib diisi.';
  if (!F.val('f_jam')) e.jam = 'Jam wajib diisi.';
  if (!S.tujuan) e.tujuan = 'Pilih tujuan kunjungan.';
  ['nama', 'instansi', 'hp', 'tanggal', 'jam', 'tujuan'].forEach(k => setErr(k, e[k] || ''));
  return e;
}
const saveDraft = debounce(() => {
  ls.setJ('bt_draft', { nama: F.val('f_nama'), ident: F.val('f_ident'), instansi: F.val('f_instansi'), hp: F.val('f_hp'), detail: $('#f_detail').value, kat: S.kategori, tujuan: S.tujuan });
}, 400);
function restoreDraft() {
  const d = ls.getJ('bt_draft', null); if (!d) return;
  $('#f_nama').value = d.nama || ''; $('#f_ident').value = d.ident || ''; $('#f_instansi').value = d.instansi || ''; $('#f_hp').value = d.hp || '';
  $('#f_detail').value = d.detail || ''; S.kategori = d.kat || ''; S.tujuan = d.tujuan || null;
  if (S.tujuan && S.tujuan.type === 'gtk' && !S.personel.some(p => p.id === S.tujuan.id)) S.tujuan = null;
}
function resetForm(keepStatus) {
  $('#tamuForm').reset(); S.kategori = ''; S.tujuan = null;
  setDefaultDateTime(); renderKategori(); tujuanLabel(); ls.del('bt_draft');
  ['nama', 'instansi', 'hp', 'tanggal', 'jam', 'tujuan'].forEach(clearErr);
  if (!keepStatus) renderStatus({ s: 'idle' });
}
function renderStatus(st) {
  const box = $('#statusBox');
  const head = '<span class="eyebrow">Pratinjau Status</span>';
  if (st.s === 'idle') { box.innerHTML = head + '<div class="st-idle"><p>Setelah disimpan, konfirmasi muncul di sini.</p></div>'; return; }
  if (st.s === 'error') { box.innerHTML = head + '<div class="err-box" style="margin-top:14px"><b>Data belum tersimpan.</b><br>' + esc(st.msg) + '</div><button class="btn btn-block mt" data-act="status-back">' + ic('arrow-l') + 'Perbaiki Data</button>'; return; }
  const p = st.p;
  const kodeHtml = st.kode ? '<b>#' + esc(st.kode) + '</b>' : '<span class="spin"></span><span>menyimpan…</span>';
  const note = st.s === 'queued' ? '<div class="warn-box" style="margin-top:14px">Tidak ada koneksi. Data aman di perangkat dan akan dikirim otomatis saat internet kembali.</div>'
    : '<p class="sub">Silakan menuju meja resepsionis atau tunggu konfirmasi petugas piket.</p>';
  box.innerHTML = head + '<div class="st-ok"><div class="big-ic">' + ic('checkc') + '</div><h3>' + (st.s === 'queued' ? 'Data disimpan di perangkat' : 'Data kunjungan tersimpan') + '</h3>' + note +
    '<div class="kode">ID Kunjungan: ' + kodeHtml + '</div>' +
    '<div class="kv"><div><span>Nama</span><span>' + esc(p.nama) + '</span></div><div><span>Tujuan</span><span>' + esc(p.tujuanNama) + '</span></div><div><span>Jam Datang</span><span>' + esc(p.jam) + '</span></div>' +
    '<div><span>Status</span><span><span class="pill st-Menunggu">Menunggu</span></span></div></div>' +
    '<button class="btn btn-block mt" data-act="again">' + ic('refresh') + 'Isi Lagi</button></div>';
}
function buildPayload() {
  return {
    nama: F.val('f_nama'), identitas: F.val('f_ident'), instansi: F.val('f_instansi'), hp: F.val('f_hp'), tanggal: F.val('f_tgl'), jam: F.val('f_jam'),
    kategori: S.kategori || ((S.cfg.kategoriTamu || [])[0] || ''), tujuanType: S.tujuan.type, tujuanId: S.tujuan.id, tujuanNama: S.tujuan.nama,
    detail: $('#f_detail').value.trim(), website: $('#f_hp2').value
  };
}
// Optimistic: tampilan sukses langsung muncul (0 ms), server menyusul di latar belakang
async function submitTamu(ev) {
  ev.preventDefault();
  if (S.sending) return;
  const err = validateTamu();
  if (Object.keys(err).length) { const first = $('.inp.err,.field.err'); if (first) first.scrollIntoView({ block: 'center', behavior: 'smooth' }); return; }
  const payload = buildPayload();
  S.sending = true; $('#btnSimpan').disabled = true;
  renderStatus({ s: 'ok', p: payload });
  resetForm(true);
  if (matchMedia('(max-width:900px)').matches) $('#statusBox').scrollIntoView({ behavior: 'smooth', block: 'start' });
  try {
    const r = await api('apiSubmitTamu', payload);
    if (r && r.success) { renderStatus({ s: 'ok', p: payload, kode: r.data.kode }); }
    else { restoreFromPayload(payload); renderStatus({ s: 'error', msg: (r && r.message) || 'Terjadi kesalahan.' }); }
  } catch (e) {
    // jaringan putus → simpan ke antrean lokal & kirim ulang otomatis
    const q = ls.getJ('bt_queue', []); q.push(payload); ls.setJ('bt_queue', q);
    renderStatus({ s: 'queued', p: payload });
  } finally { S.sending = false; $('#btnSimpan').disabled = false; }
}
function restoreFromPayload(p) {
  $('#f_nama').value = p.nama; $('#f_ident').value = p.identitas; $('#f_instansi').value = p.instansi; $('#f_hp').value = p.hp;
  $('#f_tgl').value = p.tanggal; $('#f_jam').value = p.jam; $('#f_detail').value = p.detail; S.kategori = p.kategori;
  S.tujuan = { type: p.tujuanType, id: p.tujuanId, nama: p.tujuanNama, jab: (S.personel.filter(x => x.id === p.tujuanId)[0] || {}).jabatan || '' };
  renderKategori(); tujuanLabel();
}
let flushing = false;
async function flushQueue() {
  if (flushing) return;
  let q = ls.getJ('bt_queue', []); if (!q.length) return;
  flushing = true;
  try {
    while (q.length) {
      const r = await api('apiSubmitTamu', q[0]);
      if (r && (r.success || /tidak valid|wajib/i.test(r.message || ''))) { q.shift(); ls.setJ('bt_queue', q); if (r.success) toast('Data kunjungan yang tertunda berhasil dikirim.', 'success'); }
      else break;
    }
  } catch (e) { /* tetap di antrean */ }
  flushing = false;
}

