'use strict';
/* ============================================================
   LAYAR TUNGGU (ATTRACT MODE) — khusus komputer/PC/laptop
   Sebelum layar disentuh, seluruh foto "Jajaran Organisasi & GTK" dan "Galeri Kegiatan"
   tampil otomatis sebagai tayangan foto layar penuh (jam, nama sekolah, keterangan).
   Sentuh/klik/tekan tombol/gerakkan mouse → tayangan berhenti. Setelah diam sekian detik → tayang lagi.
   Pengaturan (admin): Pengaturan → Layar Tunggu.
   ============================================================ */
const AT = { on: false, idx: -1, items: [], timer: null, idleT: null, interacted: false, front: 0, moved: 0, lx: 0, ly: 0, swallow: 0, clock: null, force: false, token: 0 };
const atCapable = () => matchMedia('(hover:hover) and (pointer:fine)').matches && innerWidth >= 900;
function atCfg() {
  const c = S.cfg || {}, n = (v, d, lo, hi) => Math.max(lo, Math.min(hi, Number(v) || d));
  return { enabled: c.layarTunggu !== 'Tidak', first: n(c.layarTungguAwal, 6, 3, 120), idle: n(c.layarTungguDetik, 60, 10, 900), slide: n(c.slideDetik, 6, 3, 30) };
}
const atBig = f => fotoSrc(f).replace('sz=w640', 'sz=w1600');
function atItems() {
  const out = [];
  KEL.forEach(k => S.personel.filter(p => p.tampil && p.aktif !== false && kelOf(p) === k && p.foto).sort((a, b) => a.urutan - b.urutan)
    .forEach(p => out.push({ src: atBig(p.foto), tag: KEL_LABEL[k], title: p.nama, sub: p.jabatan, desc: p.tupoksi, unit: p.unit })));
  S.galeri.filter(g => g.foto).forEach(g => out.push({ src: atBig(g.foto), tag: 'Galeri Kegiatan' + (g.kategori ? ' · ' + g.kategori : ''), title: g.judul, sub: tgl(g.tanggal), desc: '', unit: '' }));
  return out;
}
function atClock() {
  const d = new Date();
  $('#attTime').textContent = pad(d.getHours()) + ':' + pad(d.getMinutes());
  $('#attDate').textContent = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'][d.getDay()] + ', ' + d.getDate() + ' ' + BLN[d.getMonth()] + ' ' + d.getFullYear();
}
function atBlocked() {
  if (document.hidden || !$('#mh').hidden) return true;
  if (!AT.force && S.user && document.body.dataset.mode === 'panel') return true;      // jangan ganggu petugas yang sedang bekerja
  const a = document.activeElement;
  if (!AT.force && a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) return true;      // sedang mengetik
  if (!AT.force && S.view === 'bukutamu' && (F.val('f_nama') || F.val('f_instansi') || F.val('f_hp'))) return true;
  return false;
}
function atArm() {
  clearTimeout(AT.idleT);
  const c = atCfg();
  if (!c.enabled || !atCapable() || AT.on) return;
  AT.idleT = setTimeout(() => atStart(false), (AT.interacted ? c.idle : c.first) * 1000);
}
function atStart(force) {
  if (AT.on) return;
  AT.force = !!force;
  const c = atCfg();
  if (!force && (!c.enabled || !atCapable())) return;
  if (!S.bootLoaded && !(S.user && isAdmin())) { clearTimeout(AT.idleT); AT.idleT = setTimeout(() => atStart(force), 2000); return; }
  if (atBlocked()) { if (!force) atArm(); return; }
  const items = atItems();
  if (!items.length) { if (force) toast('Belum ada foto GTK atau galeri untuk ditayangkan. Unggah foto terlebih dahulu.', 'warning'); return; }
  const root = $('#attract');
  AT.items = items; AT.idx = -1; AT.on = true; AT.moved = 0; AT.token++;
  $('#attStage').innerHTML = '<div class="att-slide"></div><div class="att-slide"></div>';
  root.hidden = false; root.style.setProperty('--sd', c.slide + 's');
  requestAnimationFrame(() => root.classList.add('show'));
  atClock(); clearInterval(AT.clock); AT.clock = setInterval(atClock, 15000);
  atNext(); AT.timer = setInterval(atNext, c.slide * 1000);
}
function atStop() {
  if (!AT.on) return;
  AT.on = false; AT.token++; AT.interacted = true; AT.swallow = Date.now() + 400;
  clearInterval(AT.timer); clearInterval(AT.clock);
  const root = $('#attract'); root.classList.remove('show');
  setTimeout(() => { if (!AT.on) { root.hidden = true; $('#attStage').innerHTML = ''; } }, 480);
  atArm();
}
function atNext() {
  if (!AT.on || !AT.items.length) return;
  const myToken = AT.token, c = atCfg();
  const tryLoad = (tries) => {
    AT.idx = (AT.idx + 1) % AT.items.length;
    const it = AT.items[AT.idx], im = new Image();
    im.onload = () => { if (AT.on && AT.token === myToken) atShow(it, im.src); };
    im.onerror = () => {                         // foto gagal dimuat → lewati ke berikutnya
      if (!AT.on || AT.token !== myToken) return;
      if (tries + 1 < AT.items.length) tryLoad(tries + 1);
    };
    im.referrerPolicy = 'no-referrer'; im.src = it.src;
  };
  tryLoad(0);
  const warm = AT.items[(AT.idx + 1) % AT.items.length]; if (warm) { const w = new Image(); w.referrerPolicy = 'no-referrer'; w.src = warm.src; }   // prapemuatan foto berikutnya
}
function atShow(it, src) {
  const slides = $$('#attStage .att-slide'), nxt = slides[AT.front ^ 1], cur = slides[AT.front];
  nxt.innerHTML = '<div class="att-bg" style="background-image:url(\'' + src.replace(/'/g, '%27') + '\')"></div>' +
    '<div class="att-main"><figure class="att-fig"><img alt="' + esc(it.title) + '" src="' + esc(src) + '" referrerpolicy="no-referrer"></figure>' +
    '<div class="att-cap"><span class="att-tag">' + esc(it.tag) + '</span><h2>' + esc(it.title) + '</h2><div class="att-sub">' + esc(it.sub) + '</div>' +
    (it.unit ? '<div class="att-unit">' + esc(it.unit) + '</div>' : '') + (it.desc ? '<p class="att-desc">' + esc(it.desc) + '</p>' : '') + '</div></div>';
  nxt.classList.add('cur'); if (cur) cur.classList.remove('cur');
  AT.front ^= 1;
  const bar = $('#attBar'); bar.style.animation = 'none'; void bar.offsetWidth; bar.style.animation = '';
  $('#attCount').textContent = (AT.idx + 1) + ' / ' + AT.items.length;
}
function atActivity(e) {
  if (AT.on) {
    if (e && e.target && e.target.closest && e.target.closest('.att-cta')) return;     // tombol "Isi Buku Tamu" ditangani sendiri
    atStop(); return;
  }
  AT.interacted = true; atArm();
}
function attractInit() {
  ['pointerdown', 'keydown', 'wheel', 'touchstart'].forEach(n => document.addEventListener(n, atActivity, { passive: true, capture: true }));
  document.addEventListener('mousemove', e => {                                          // gerak kecil (getar mouse) diabaikan
    const d = Math.hypot(e.clientX - AT.lx, e.clientY - AT.ly); AT.lx = e.clientX; AT.ly = e.clientY;
    if (AT.on) { AT.moved += d; if (AT.moved > 40) atStop(); } else if (d > 0) { AT.interacted = true; atArm(); }
  }, { passive: true });
  document.addEventListener('click', e => { if (Date.now() < AT.swallow && !e.target.closest('.att-cta')) { e.stopPropagation(); e.preventDefault(); } }, true);   // klik penutup tidak "tembus"
  document.addEventListener('visibilitychange', () => { if (document.hidden) { if (AT.on) atStop(); } else atArm(); });
  window.addEventListener('resize', () => { if (AT.on && !atCapable()) atStop(); });
  atArm();
}
function attractBook() { atStop(); go('bukutamu'); }
