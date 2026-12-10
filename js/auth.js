'use strict';
// ═════════════ AUTENTIKASI ═════════════
async function doLogin(ev) {
  ev.preventDefault();
  const u = $('#l_user').value.trim(), p = $('#l_pass').value, eb = $('#loginErr');
  eb.hidden = true;
  if (!u || !p) { eb.textContent = 'Isi username dan password.'; eb.hidden = false; return; }
  const btn = $('#btnLogin'); btn.disabled = true; btn.innerHTML = '<span class="spin"></span> Memproses…';
  try {
    const r = await call('apiLogin', u, p);
    if (!r.success) { eb.textContent = r.message; eb.hidden = false; return; }
    S.token = r.data.token; S.user = r.data.user; ls.set('bt_token', S.token); ls.setJ('bt_user', S.user);
    loadPanel(r.data.panel);
    $('#l_pass').value = '';
    enterPanel();
    toast('Halo, ' + S.user.nama + '!', 'success', 'Selamat datang');
    if (S.user.wajibGanti) pwModal(true);
  } catch (e) { eb.textContent = netMsg(e); eb.hidden = false; }
  finally { btn.disabled = false; btn.textContent = 'Masuk'; }
}
function forceLogout(msg) {
  const was = !!S.user;
  S.token = ''; S.user = null; S.ready = false; ls.del('bt_token'); ls.del('bt_user');
  $('#mh').hidden = true;
  try { sessionStorage.removeItem('bt_panel'); } catch (e) {}
  go('login', { replace: true });
  if (was && msg) toast(msg, 'warning');
}
async function logout() {
  const t = S.token;
  S.token = ''; S.user = null; S.ready = false; S.tamu = []; S.tamuById = new Map(); ls.del('bt_token'); ls.del('bt_user');
  try { sessionStorage.removeItem('bt_panel'); } catch (e) {}
  go('beranda');
  toast('Anda telah keluar.', 'info');
  try { api('apiLogout', t).catch(() => {}); } catch (e) {}
}
function enterPanel(first) {
  const u = S.user;
  $('#uNm').textContent = u.nama; $('#uRole').textContent = ROLE_LABEL[u.peran] || u.peran;
  $('#uAv').style.background = colorOf(u.nama); $('#uAv').textContent = initials(u.nama);
  $('#sideNav').innerHTML = MENUS[u.peran].map(v => '<button data-go="' + v + '">' + ic(VMETA[v][1]) + VMETA[v][0] + '</button>').join('');
  const ok = first && first !== 'gtkform' && MENUS[u.peran].indexOf(first) >= 0;
  go(ok ? first : MENUS[u.peran][0], { replace: true });
}
function loadPanel(p, fromSnap) {
  S.ver = p.ver; S.cols = p.cols;
  if (!fromSnap) { try { sessionStorage.setItem('bt_panel', JSON.stringify({ uid: S.user && S.user.id, p: p })); } catch (e) {} }   // snapshot tab ini → muat ulang halaman instan
  S.tamuAll = (p.tamu || []).map(a => { const o = {}; p.cols.forEach((c, i) => { o[c] = a[i]; }); return o; });
  S.tamuById = new Map(S.tamuAll.map(r => [r.ID, r]));
  rebuildTamu();                       // S.tamu = data aktif, S.tamuDel = data yang dihapus (dapat dipulihkan)
  if (p.personel) { S.pAll = p.personel; syncPublic(); }
  S.gAll = p.galeri || S.gAll; S.users = p.users || S.users; S.pcfg = p.cfg || S.pcfg;
  S.ready = true;
}
/** Simpan keadaan terkini (termasuk perubahan optimistic) ke sessionStorage tab ini saat halaman ditutup/dimuat ulang. */
function saveSnapshot() {
  if (!S.user || !S.ready || !S.cols) return;
  try {
    sessionStorage.setItem('bt_panel', JSON.stringify({ uid: S.user.id, p: { ver: S.ver, cols: S.cols,
      tamu: S.tamuAll.map(r => S.cols.map(c => (r[c] == null ? '' : r[c]))), personel: S.pAll.length ? S.pAll : undefined,
      galeri: S.gAll, users: S.users, cfg: S.pcfg } }));
  } catch (e) {}
}
function syncPublic() {
  if (!isAdmin() && S.user && S.user.peran === 'guru') return;
  S.personel = S.pAll.filter(p => p.aktif !== false).map(p => ({ id: p.id, nama: p.nama, jabatan: p.jabatan, kelompok: p.kelompok, tupoksi: p.tupoksi, foto: p.foto, urutan: p.urutan, tampil: p.tampil, aktif: p.aktif, unit: p.unit }));
  if (isAdmin()) { S.galeri = S.gAll.map(g => ({ id: g.id, judul: g.judul, kategori: g.kategori, tanggal: g.tanggal, foto: g.foto })); if (S.pcfg) S.cfg = pubFromFull(S.pcfg); }
  renderDirectory(); renderKategori(); tujuanLabel(); renderBrand();
}
function pubFromFull(c) { return { namaSekolah: c.namaSekolah, namaLengkap: c.namaLengkap, alamat: c.alamat, kontak: c.kontak, pengaduan: c.pengaduan, facebook: c.facebook, instagram: c.instagram, youtube: c.youtube, urlAplikasi: c.urlAplikasi, kategoriTamu: c.kategoriTamu, tujuanUmum: c.tujuanUmum, unitLayanan: c.unitLayanan, layarTunggu: c.layarTunggu, layarTungguAwal: c.layarTungguAwal, layarTungguDetik: c.layarTungguDetik, slideDetik: c.slideDetik }; }
async function resume(first) {
  if (!S.token || !S.user) { S.token = ''; S.user = null; return; }
  try { const sn = JSON.parse(sessionStorage.getItem('bt_panel') || 'null'); if (sn && sn.uid === S.user.id) loadPanel(sn.p, true); } catch (e) {}
  enterPanel(first); // tampil instan (dari snapshot tab / kerangka), data terbaru menyusul
  try {
    const r = await call('apiResume', S.token);
    if (r.success) { S.user = r.data.user; ls.setJ('bt_user', S.user); if (!S.pending) { loadPanel(r.data.panel); renderCurrent(); updateBell(); } if (S.user.wajibGanti) pwModal(true); }
  } catch (e) { toast(netMsg(e), 'warning', 'Gagal memuat data panel'); }
}
function profileModal() {
  const u = S.user;
  openModal('<div class="modal-h"><h3>Profil Saya</h3><button class="icon-btn sm" data-act="mclose" aria-label="Tutup">' + ic('x') + '</button></div>' +
    '<div class="row" style="gap:14px">' + avatar(u.nama, '', 'lg') + '<div><b>' + esc(u.nama) + '</b><div class="muted" style="font-size:14px">@' + esc(u.username) + '</div></div></div>' +
    '<div class="mt"><span class="pill role">' + esc(ROLE_LABEL[u.peran]) + '</span></div>' +
    '<div class="modal-f" style="justify-content:space-between"><button class="btn" data-act="pw">' + ic('key') + 'Ganti Password</button><button class="btn btn-danger" data-act="logout">' + ic('logout') + 'Keluar</button></div>');
}
function pwModal(forced) {
  openModal('<div class="modal-h"><h3>Ganti Password</h3><button class="icon-btn sm" data-act="mclose" aria-label="Tutup">' + ic('x') + '</button></div>' +
    (forced ? '<div class="warn-box" style="margin-bottom:16px">Demi keamanan, silakan ganti password awal Anda sekarang.</div>' : '') +
    '<form id="pwForm" novalidate><div class="field"><label for="pw0">Password lama</label><input class="inp" id="pw0" type="password" autocomplete="current-password"></div>' +
    '<div class="field mt"><label for="pw1">Password baru (min. 8 karakter)</label><input class="inp" id="pw1" type="password" autocomplete="new-password"></div>' +
    '<div class="field mt"><label for="pw2">Ulangi password baru</label><input class="inp" id="pw2" type="password" autocomplete="new-password"></div>' +
    '<div class="err-box mt" id="pwErr" hidden></div><div class="modal-f"><button type="button" class="btn" data-act="mclose">Batal</button><button class="btn btn-pri" type="submit">Simpan</button></div></form>');
  $('#pwForm').onsubmit = async ev => {
    ev.preventDefault();
    const a = $('#pw0').value, b = $('#pw1').value, c = $('#pw2').value, eb = $('#pwErr'); eb.hidden = true;
    const fail = m => { eb.textContent = m; eb.hidden = false; };
    if (!a) return fail('Isi password lama.'); if (b.length < 8) return fail('Password baru minimal 8 karakter.'); if (b !== c) return fail('Konfirmasi password tidak sama.');
    const btn = ev.submitter || $('#pwForm .btn-pri'); btn.disabled = true;
    try { const r = await call('apiChangePassword', S.token, a, b); if (r.success) { if (r.data && r.data.token) { S.token = r.data.token; if (r.data.ver) S.ver = r.data.ver; ls.set('bt_token', S.token); S.user.wajibGanti = false; ls.setJ('bt_user', S.user); } closeModal(); toast('Password berhasil diganti.', 'success'); } else fail(r.message); }
    catch (e) { fail(netMsg(e)); } finally { btn.disabled = false; }
  };
}
