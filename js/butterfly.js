'use strict';
/* ============================================================
   KUPU-KUPU PENGIKUT MOUSE (PC / laptop dengan mouse)
   - Terbang dengan fisika pegas: mengejar kursor dengan sedikit tertinggal, melayang & berputar
     pelan saat kursor diam, menghadap arah terbang, sayap mengepak lebih cepat saat melaju.
   - Tidak memblokir klik (pointer-events: none), tidak dimuat di layar sentuh.
   - Bisa dimatikan pengguna lewat tombol di footer (tersimpan di perangkat).
   ============================================================ */
const BF = { el: null, x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0, ang: 0, t: 0, last: 0, run: false, seen: false, fd: 0 };
const bflyCapable = () => matchMedia('(hover:hover) and (pointer:fine)').matches;
const bflyEnabled = () => ls.get('bt_bfly', 'on') !== 'off';
function bflyLabel() {
  const b = $('#bflyTgl'); if (!b) return;
  b.hidden = !bflyCapable();
  b.setAttribute('aria-pressed', bflyEnabled() ? 'true' : 'false');
  b.querySelector('span').textContent = 'Kupu-kupu: ' + (bflyEnabled() ? 'Aktif' : 'Mati');
}
function bflyToggle() {
  const on = !bflyEnabled();
  ls.set('bt_bfly', on ? 'on' : 'off');
  if (!on) { BF.el.classList.remove('on'); BF.seen = false; }
  bflyLabel();
  toast(on ? 'Kupu-kupu diaktifkan. Gerakkan mouse Anda.' : 'Kupu-kupu dimatikan.', 'info');
}
function bflyLoop(ts) {
  if (!BF.run) return;
  const dt = Math.min(0.05, (ts - BF.last) / 1000 || 0.016); BF.last = ts; BF.t += dt;
  const t = BF.t;
  // titik tujuan: di sekitar kursor, bergoyang melingkar kecil agar tampak melayang
  const gx = BF.tx + 24 + Math.cos(t * 1.9) * 16, gy = BF.ty - 20 + Math.sin(t * 2.6) * 13;
  const k = 30, damp = 6.4;                                   // pegas teredam → gerak organik
  BF.vx += ((gx - BF.x) * k - BF.vx * damp) * dt; BF.vy += ((gy - BF.y) * k - BF.vy * damp) * dt;
  BF.x += BF.vx * dt; BF.y += BF.vy * dt;
  const sp = Math.hypot(BF.vx, BF.vy);
  let a = ((BF.ang + 180) % 360 + 360) % 360 - 180;           // normalisasi sudut ke (-180,180]
  if (sp > 45) { const target = Math.atan2(BF.vy, BF.vx) * 180 / Math.PI + 90; const d = ((target - a + 540) % 360) - 180; a += d * Math.min(1, dt * 7); }
  else a += (Math.sin(t * 1.4) * 16 - a) * Math.min(1, dt * 2.2);   // diam: menegak & bergoyang pelan
  BF.ang = a;
  BF.el.style.transform = 'translate3d(' + BF.x.toFixed(1) + 'px,' + (BF.y + Math.sin(t * 8) * 1.4).toFixed(1) + 'px,0) rotate(' + a.toFixed(1) + 'deg)';
  const fd = (sp > 260 ? 0.13 : sp > 90 ? 0.18 : 0.30);       // laju kepakan sayap mengikuti kecepatan
  if (fd !== BF.fd) { BF.fd = fd; BF.el.style.setProperty('--fd', fd + 's'); }
  requestAnimationFrame(bflyLoop);
}
function bflyStart() { if (BF.run) return; BF.run = true; BF.last = performance.now(); requestAnimationFrame(bflyLoop); }
function initButterfly() {
  const el = $('#bfly');
  if (!el) return;
  BF.el = el; bflyLabel();
  if (!bflyCapable()) return;
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) el.dataset.calm = '1';   // sayap lebih lambat, tetap tampil
  document.addEventListener('pointermove', e => {
    if (e.pointerType === 'touch' || !bflyEnabled()) return;
    BF.tx = e.clientX; BF.ty = e.clientY;
    if (!BF.seen) { BF.seen = true; BF.x = e.clientX - 70; BF.y = e.clientY - 50; BF.vx = BF.vy = 0; }   // muncul dari dekat kursor
    el.classList.add('on'); bflyStart();
  }, { passive: true });
  document.documentElement.addEventListener('mouseleave', () => { el.classList.remove('on'); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) BF.run = false; else if (el.classList.contains('on')) bflyStart(); });
}
