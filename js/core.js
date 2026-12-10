'use strict';
// ── Utilitas ────────────────────────────────────────────────
const $ = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => Array.prototype.slice.call((r || document).querySelectorAll(s));
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ls = {
  get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : v; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} },
  del(k) { try { localStorage.removeItem(k); } catch (e) {} },
  getJ(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
  setJ(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
};
const ic = (n, c) => '<svg class="ic' + (c ? ' ' + c : '') + '"><use href="#i-' + n + '"/></svg>';
const pad = n => String(n).padStart(2, '0');
const ymd = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const hm = d => pad(d.getHours()) + ':' + pad(d.getMinutes());
const BLN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
const BLN_S = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const HARI_S = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
const tgl = (s, short) => { if (!s) return '-'; const p = String(s).split('-'); return (+p[2]) + ' ' + (short ? BLN_S : BLN)[+p[1] - 1] + ' ' + p[0]; };
const debounce = (fn, ms) => { let t; return function () { const a = arguments, c = this; clearTimeout(t); t = setTimeout(() => fn.apply(c, a), ms); }; };
const uid = () => 'tmp_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const AVC = ['#0f766e', '#0e7490', '#1d4ed8', '#7c3aed', '#be185d', '#b45309', '#15803d', '#475569'];
const colorOf = n => { let h = 0; String(n).split('').forEach(c => { h = (h * 31 + c.charCodeAt(0)) >>> 0; }); return AVC[h % AVC.length]; };
const initials = n => {
  const w = String(n || '?').replace(/\b(Hj|H|Drs|Dra|Dr|Prof)\.?\s/gi, '').replace(/[,.].*$/, '').trim().split(/\s+/);
  return ((w[0] || '?')[0] + ((w[1] || '')[0] || '')).toUpperCase();
};
const fotoSrc = f => !f ? '' : (String(f).indexOf('data:') === 0 ? f : 'https://drive.google.com/thumbnail?id=' + encodeURIComponent(f) + '&sz=w640');
const avatar = (n, foto, cls) => '<span class="av ' + (cls || '') + '" style="background:' + colorOf(n) + '">' + esc(initials(n)) +
  (foto ? '<img src="' + esc(fotoSrc(foto)) + '" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">' : '') + '</span>';
const KEL = ['Pimpinan', 'Komite Sekolah', 'Tenaga Kependidikan', 'Guru Kelas', 'Guru Bidang Studi', 'Lainnya'];
const KEL_LABEL = { 'Pimpinan': 'Pimpinan Sekolah', 'Komite Sekolah': 'Komite Sekolah', 'Tenaga Kependidikan': 'Staf & Tenaga Kependidikan', 'Guru Kelas': 'Guru Kelas', 'Guru Bidang Studi': 'Guru Bidang Studi', 'Lainnya': 'Lainnya' };
const kelOf = p => (p.kelompok === 'Guru' ? 'Guru Kelas' : p.kelompok);
const JAB = {
  'Pimpinan': ['Kepala Sekolah', 'Wakil Kepala Sekolah', 'Wakasek Kurikulum', 'Wakasek Kesiswaan'],
  'Komite Sekolah': ['Ketua Komite Sekolah', 'Wakil Ketua Komite', 'Sekretaris Komite', 'Bendahara Komite', 'Anggota Komite'],
  'Tenaga Kependidikan': ['Kepala Tata Usaha', 'Staf Tata Usaha', 'Operator Sekolah', 'Bendahara BOS', 'Pustakawan', 'Tenaga Laboran', 'Penjaga Sekolah', 'Petugas Kebersihan'],
  'Guru Kelas': ['Guru Kelas I', 'Guru Kelas II', 'Guru Kelas III', 'Guru Kelas IV', 'Guru Kelas V', 'Guru Kelas VI'],
  'Guru Bidang Studi': ['Guru PAI', 'Guru PJOK', 'Guru Bahasa Inggris', 'Guru Seni Budaya', 'Guru Bahasa Daerah', 'Guru Muatan Lokal'],
  'Lainnya': ['Pengawas Sekolah', 'Pembina Ekstrakurikuler', 'Tenaga Honorer']
};
const ROLE_LABEL = { admin: 'Administrator', piket: 'Petugas Piket', kepsek: 'Kepala Sekolah', guru: 'Guru' };

function toast(msg, type, title, action) {
  const box = $('#toasts'), t = document.createElement('div');
  t.className = 'toast ' + (type || 'info');
  t.innerHTML = '<div style="flex:1">' + (title ? '<b>' + esc(title) + '</b>' : '') + '<span>' + esc(msg) + '</span></div>' + (action ? '<button class="btn btn-sm toast-act">' + esc(action.label) + '</button>' : '');
  const kill = () => { t.classList.add('out'); setTimeout(() => t.remove(), 230); };
  if (action) t.querySelector('.toast-act').onclick = () => { kill(); action.fn(); };
  box.appendChild(t);
  while (box.children.length > 4) box.removeChild(box.firstChild);
  setTimeout(kill, action ? 9000 : (type === 'error' ? 5500 : 3200));
}

// ── State ───────────────────────────────────────────────────
const S = {
  boot: {}, bootLoaded: false, bootError: '', cfg: {}, personel: [], galeri: [],
  token: ls.get('bt_token', ''), user: ls.getJ('bt_user', null),
  ready: false, tamuAll: [], tamu: [], tamuDel: [], tamuById: new Map(), pAll: [], gAll: [], users: [], pcfg: null, ver: '',
  view: 'beranda', filt: { q: '', from: '', to: '', kat: '', tuj: '', page: 1 }, filtered: [],
  tujuan: null, kategori: '', galCat: 'Semua', orgGrp: 'Semua', orgQ: '', gtkEdit: null, gtkPhoto: null, setTab: 'profil', setDraft: null,
  rep: { m: new Date().getMonth() + 1, y: new Date().getFullYear(), q: '', page: 1, sel: new Set(), showDel: false }, polling: false, sending: false
};
const PUBLIC_VIEWS = ['beranda', 'bukutamu', 'organisasi', 'galeri', 'tentang', 'login'];
const MENUS = {
  admin: ['dashboard', 'riwayat', 'laporan', 'gtk', 'galeriadm', 'pengguna', 'pengaturan'],
  piket: ['dashboard', 'riwayat', 'laporan'],
  kepsek: ['dashboard', 'riwayat', 'laporan'],
  guru: ['tamusaya']
};
const VMETA = {
  dashboard: ['Dashboard', 'dash'], riwayat: ['Riwayat Kunjungan', 'history'], laporan: ['Laporan', 'chart'], gtk: ['Kelola GTK', 'idcard'],
  gtkform: ['Kelola GTK', 'idcard'], galeriadm: ['Kelola Galeri', 'images'], pengguna: ['Kelola Pengguna', 'users'], pengaturan: ['Pengaturan', 'settings'], tamusaya: ['Tamu Saya', 'usersearch']
};
const canEdit = () => !!S.user && (S.user.peran === 'admin' || S.user.peran === 'piket');
const isAdmin = () => !!S.user && S.user.peran === 'admin';

// ── Tema ────────────────────────────────────────────────────
function applyTheme(t) {
  document.documentElement.setAttribute('data-theme', t);
  ls.set('bt_theme', t);
  $$('[data-theme-ic] use').forEach(u => u.setAttribute('href', t === 'dark' ? '#i-sun' : '#i-moon'));
  $$('[data-theme-label]').forEach(e => { e.textContent = t === 'dark' ? 'Mode Terang' : 'Mode Gelap'; });
}
const toggleTheme = () => applyTheme(document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark');

// ── Modal ───────────────────────────────────────────────────
let modalOnClose = null;
function openModal(html, cls, onClose) {
  const mb = $('#mbox');
  mb.className = 'modal' + (cls ? ' ' + cls : '');
  mb.innerHTML = html;
  $('#mh').hidden = false;
  modalOnClose = onClose || null;
  const f = mb.querySelector('input:not([type=hidden]),select,textarea,button.btn-pri');
  if (f && !(cls || '').includes('xl') && matchMedia('(hover:hover)').matches) setTimeout(() => f.focus(), 30);
}
function closeModal() {
  if ($('#mh').hidden) return;
  $('#mh').hidden = true; $('#mbox').innerHTML = '';
  const cb = modalOnClose; modalOnClose = null; if (cb) cb();
}
function confirmBox(o) {
  return new Promise(res => {
    openModal('<div class="modal-h"><h3>' + esc(o.title) + '</h3><button class="icon-btn sm" data-act="mclose" aria-label="Tutup">' + ic('x') + '</button></div>' +
      '<p class="sub">' + esc(o.text) + '</p><div class="modal-f"><button class="btn" id="cbNo">Batal</button><button class="btn ' + (o.danger ? 'btn-danger' : 'btn-pri') + '" id="cbYes">' + esc(o.ok || 'Ya') + '</button></div>', '', () => res(false));
    $('#cbNo').onclick = () => closeModal();
    $('#cbYes').onclick = () => { modalOnClose = null; closeModal(); res(true); };
  });
}

// ── Router SPA (semua view sudah ada di DOM → instan) ───────
const viewFromHash = () => location.hash.replace(/^#\/?/, '').replace(/^p\//, '');
function go(name, opt) {
  opt = opt || {};
  let isPanel = PUBLIC_VIEWS.indexOf(name) < 0;
  if (!$('#v-' + name)) name = 'beranda', isPanel = false;
  if (isPanel && !S.user) { name = 'login'; isPanel = false; }
  if (isPanel && name === 'gtkform' && opt.fromHash) name = 'gtk';
  if (isPanel && name !== 'gtkform' && (MENUS[S.user.peran] || []).indexOf(name) < 0) name = MENUS[S.user.peran][0];
  const el = $('#v-' + name);
  // URL ikut berubah (#organisasi, #p/dashboard) → tautan bisa dibagikan & tombol Back berfungsi
  if (!opt.fromHash) {
    const want = name === 'beranda' ? '' : '#' + (isPanel ? 'p/' : '') + name;
    if (location.hash !== want) { try { history[opt.replace ? 'replaceState' : 'pushState'](null, '', location.pathname + location.search + want); } catch (e) {} }
  }
  document.body.dataset.mode = isPanel ? 'panel' : 'public';
  $$('.view.active').forEach(v => v.classList.remove('active'));
  el.classList.add('active');
  S.view = name;
  const key = name === 'gtkform' ? 'gtk' : name;
  $$('.pub-links button,.dnav button,.pub-foot-in nav button').forEach(b => b.classList.toggle('on', b.dataset.go === name));
  $$('#sideNav button').forEach(b => b.classList.toggle('on', b.dataset.go === key));
  if (isPanel) $('#topTitle').textContent = (VMETA[name] || [''])[0];
  window.scrollTo(0, 0);
  drawerToggle(false); sideToggle(false); closeSelect();
  const hook = ENTER[name]; if (hook) hook();
}
const ENTER = {};
function drawerToggle(on) { $('#drawer').classList.toggle('show', on); $('#ov').classList.toggle('show', on); }
function sideToggle(on) { $('#sidebar').classList.toggle('show', on); $('#sbov').classList.toggle('show', on); }

