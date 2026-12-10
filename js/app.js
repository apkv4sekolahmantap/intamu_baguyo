'use strict';

// ═════════════ EVENT DELEGATION ═════════════
document.addEventListener('click', ev => {
  // tutup dropdown tujuan bila klik di luar
  if (!ev.target.closest('#tujuanSel')) closeSelect();
  const goEl = ev.target.closest('[data-go]');
  if (goEl) { ev.preventDefault(); go(goEl.dataset.go); return; }
  const el = ev.target.closest('[data-act]');
  if (!el) return;
  const a = el.dataset.act, d = el.dataset;
  switch (a) {
    case 'drawer': drawerToggle(true); break;
    case 'drawer-close': drawerToggle(false); break;
    case 'theme': toggleTheme(); break;
    case 'side-open': sideToggle(true); break;
    case 'side-close': sideToggle(false); break;
    case 'bell': go('dashboard'); break;
    case 'profile': profileModal(); break;
    case 'logout': closeModal(); logout(); break;
    case 'pw': pwModal(); break;
    case 'mclose': closeModal(); break;
    case 'eye': { const i = $('#l_pass'), show = i.type === 'password'; i.type = show ? 'text' : 'password'; el.innerHTML = ic(show ? 'eyeoff' : 'eye'); break; }
    // formulir tamu
    case 'form-reset': resetForm(); break;
    case 'kat': S.kategori = d.v; renderKategori(); saveDraft(); break;
    case 'quick': { const t = $('#f_detail'); t.value = t.value.trim() ? t.value.trim() + '; ' + d.v : d.v; saveDraft(); break; }
    case 'pick': pickTujuan(d.t, d.id); break;
    case 'meet': { const p = S.personel.filter(x => x.id === d.id)[0]; if (p) { S.tujuan = { type: 'gtk', id: p.id, nama: p.nama, jab: p.jabatan }; tujuanLabel(); saveDraft(); } go('bukutamu'); break; }
    case 'again': resetForm(); $('#f_nama').focus(); break;
    case 'status-back': renderStatus({ s: 'idle' }); break;
    // galeri
    case 'tamu-edit': closeModal(); editTamuModal(d.id); break;
    case 'tamu-del': closeModal(); deleteTamu([d.id]); break;
    case 'rep-goto': { const t = $('#repData'); if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' }); break; }
    case 'rep-del-toggle': S.rep.showDel = !S.rep.showDel; S.rep.sel.clear(); S.rep.page = 1; renderLaporan(); break;
    case 'rep-sel': if (S.rep.sel.has(d.id)) S.rep.sel.delete(d.id); else S.rep.sel.add(d.id); renderRepData(); break;
    case 'rep-selall': { const rows = repShown().slice((S.rep.page - 1) * REP_PER, S.rep.page * REP_PER); const all = rows.every(x => S.rep.sel.has(x.ID)); rows.forEach(x => all ? S.rep.sel.delete(x.ID) : S.rep.sel.add(x.ID)); renderRepData(); break; }
    case 'rep-clear': S.rep.sel.clear(); renderRepData(); break;
    case 'rep-delsel': deleteTamu(Array.from(S.rep.sel)); break;
    case 'rep-restoresel': restoreTamu(Array.from(S.rep.sel)); break;
    case 'rep-restore': restoreTamu([d.id]); break;
    case 'bfly-toggle': bflyToggle(); break;
    case 'att-book': attractBook(); break;
    case 'att-preview': atStart(true); break;
    case 'boot-retry': S.bootError = ''; renderDirectory(); loadBoot(); break;
    case 'orggrp': S.orgGrp = d.v; renderDirectory(); break;
    case 'gtk-chip': $('#g_kel').value = d.v; renderGtk(); break;
    case 'galcat': S.galCat = d.v; renderGaleriPublic(); break;
    case 'lightbox': lightbox(+d.i); break;
    case 'lb': lightbox(+d.i); break;
    // panel: tamu
    case 'st': setStatus(d.id, d.to); break;
    case 'det': detailModal(d.id); break;
    case 'dsave': saveDetail(d.id); break;
    case 'pg': { const p = +d.p; if (d.t === 'riw') { S.filt.page = p; applyFilters(true); } else if (d.t === 'repd') { S.rep.page = p; renderRepData(); } break; }
    case 'r-apply': readFilters(); applyFilters(); break;
    case 'r-reset': S.filt = { q: '', from: '', to: '', kat: '', tuj: '', page: 1 }; renderRiwayat(); break;
    case 'exp-xls': if (!S.filtered.length) { toast('Tidak ada data untuk diunduh.', 'warning'); break; } exportXls(S.filtered, 'Riwayat_Kunjungan_' + ymd(new Date()) + '.xls'); break;
    case 'exp-pdf': { const base = S.filt.from ? S.filt.from : ymd(new Date()); exportPdf(+base.slice(5, 7), +base.slice(0, 4), el); break; }
    case 'rep-pdf': exportPdf(S.rep.m, S.rep.y, el); break;
    case 'rep-xls': { const pre = S.rep.y + '-' + pad(S.rep.m), rows = S.tamu.filter(r => r.Tanggal.indexOf(pre) === 0); if (!rows.length) { toast('Tidak ada data pada periode ini.', 'warning'); break; } exportXls(rows, 'Laporan_Kunjungan_' + pre + '.xls'); break; }
    // GTK
    case 'gtk-new': openGtkForm(null); break;
    case 'gtk-edit': openGtkForm(d.id); break;
    case 'gtk-del': deleteGtk(d.id); break;
    case 'gtk-back': go('gtk', { back: true }); break;
    case 'flag': toggleFlag(d.id, d.f); break;
    // galeri admin
    case 'gal-new': galModal(null); break;
    case 'gal-edit': galModal(d.id); break;
    case 'gal-del': deleteGaleri(d.id); break;
    // pengguna
    case 'usr-new': userModal(null); break;
    case 'usr-edit': userModal(d.id); break;
    case 'usr-pw': resetPwModal(d.id); break;
    case 'usr-toggle': toggleUser(d.id); break;
    // pengaturan
    case 'chip-add': { const i = $('#chipIn'), v = i.value.trim(); if (!v) break; const l = S.setDraft[d.list] = S.setDraft[d.list] || []; if (l.indexOf(v) < 0) l.push(v); renderSettings(); $('#chipIn').focus(); break; }
    case 'chip-del': S.setDraft[d.list].splice(+d.i, 1); renderSettings(); break;
    case 'setsw': { const k = d.k || 'notifEmail', cur = k === 'layarTunggu' ? S.setDraft[k] !== 'Tidak' : S.setDraft[k] === 'Ya'; S.setDraft[k] = cur ? 'Tidak' : 'Ya'; renderSettings(); break; }
    case 'set-save': saveSettings(); break;
    case 'set-reset': S.setDraft = null; renderSettings(); break;
  }
  // tab pengaturan & tombol switch GTK form
});
document.addEventListener('click', ev => {
  const t = ev.target.closest('#setTabs button');
  if (t) { S.setTab = t.dataset.tab; renderSettings(); return; }
  const s = ev.target.closest('#gf_tampil,#gf_aktif');
  if (s) { s.setAttribute('aria-checked', s.getAttribute('aria-checked') === 'true' ? 'false' : 'true'); return; }
  const b = ev.target.closest('#tujuanBtn');
  if (b) { $('#tujuanPop').hidden ? openSelect() : closeSelect(); return; }
  const dz = ev.target.closest('#gfDrop');
  if (dz) { $('#gfFile').click(); }
  if (ev.target.id === 'mh') closeModal();
});
document.addEventListener('keydown', ev => {
  if (ev.key === 'Escape') { if (!$('#mh').hidden) closeModal(); else { closeSelect(); drawerToggle(false); sideToggle(false); } }
  if ((ev.key === 'Enter' || ev.key === ' ') && ev.target.id === 'gfDrop') { ev.preventDefault(); $('#gfFile').click(); }
});
document.addEventListener('input', ev => {
  const t = ev.target, id = t.id || '';
  if (id === 'tujuanQ') renderTujuanList();
  else if (/^f_/.test(id)) { saveDraft(); const k = { f_nama: 'nama', f_instansi: 'instansi', f_hp: 'hp' }[id]; if (k && t.value.trim()) setErr(k, ''); }
  else if (/^gf_/.test(id)) { gfPreview(); }
  else if (id === 'r_q') applyFiltersDeb();
  else if (id === 'org_q') { S.orgQ = t.value; renderDirectory(); }
  else if (id === 'rep_q') { S.rep.q = t.value; S.rep.page = 1; renderRepData(); }
  else if (id === 'ts_q') renderTamuSaya();
  else if (id === 'g_q') renderGtk();
  else if (id === 'u_q') renderUsers();
  else if (t.dataset && t.dataset.k && S.setDraft) { S.setDraft[t.dataset.k] = t.value; if (S.setTab === 'kop') { const p = $('.kop-prev'); if (p) { p.children[0].textContent = S.setDraft.kopBaris1 || ''; p.children[1].textContent = S.setDraft.kopBaris2 || ''; p.children[2].textContent = S.setDraft.kopBaris3 || ''; } } }
});
document.addEventListener('change', ev => {
  const id = ev.target.id || '';
  if (['r_from', 'r_to', 'r_kat', 'r_tuj'].indexOf(id) >= 0) { readFilters(); applyFilters(); }
  else if (id === 'g_kel' || id === 'g_st') renderGtk();
  else if (id === 'u_role' || id === 'u_st') renderUsers();
  else if (id === 'rep_bln' || id === 'rep_thn') { S.rep.m = +$('#rep_bln').value; S.rep.y = +$('#rep_thn').value; S.rep.page = 1; S.rep.sel.clear(); renderLaporan(); }
  else if (id === 'gfFile') pickGtkPhoto(ev.target.files[0]);
  else if (id === 'gf_kel') { gfJabList(); gfPreview(); }
});
document.addEventListener('keydown', ev => {
  if (ev.key === 'Enter' && ev.target.id === 'chipIn') { ev.preventDefault(); const b = $('[data-act="chip-add"]'); if (b) b.click(); }
  if (ev.key === 'Enter' && ev.target.id === 'tujuanQ') { ev.preventDefault(); const f = $('#tujuanList .sel-opt'); if (f) f.click(); }
});
// drag & drop urutan GTK
document.addEventListener('dragstart', ev => { const tr = ev.target.closest && ev.target.closest('#gtkBody tr'); if (!tr) return; dragId = tr.dataset.id; tr.classList.add('dragging'); ev.dataTransfer.effectAllowed = 'move'; try { ev.dataTransfer.setData('text/plain', dragId); } catch (e) {} });
document.addEventListener('dragover', ev => { const tr = ev.target.closest && ev.target.closest('#gtkBody tr'); if (!tr || !dragId) return; ev.preventDefault(); $$('#gtkBody tr.dragover').forEach(r => r.classList.remove('dragover')); tr.classList.add('dragover'); });
document.addEventListener('dragend', () => { $$('#gtkBody tr').forEach(r => r.classList.remove('dragging', 'dragover')); });
document.addEventListener('drop', ev => { const tr = ev.target.closest && ev.target.closest('#gtkBody tr'); if (!tr || !dragId) return; ev.preventDefault(); const from = dragId; dragId = null; reorderGtk(from, tr.dataset.id); });
// drop foto GTK
(function () {
  const dz = $('#gfDrop');
  ['dragenter', 'dragover'].forEach(n => dz.addEventListener(n, e => { if (e.dataTransfer && Array.prototype.indexOf.call(e.dataTransfer.types || [], 'Files') >= 0) { e.preventDefault(); dz.classList.add('over'); } }));
  ['dragleave', 'drop'].forEach(n => dz.addEventListener(n, () => dz.classList.remove('over')));
  dz.addEventListener('drop', e => { if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]) { e.preventDefault(); e.stopPropagation(); pickGtkPhoto(e.dataTransfer.files[0]); } });
})();
$('#tamuForm').addEventListener('submit', submitTamu);
$('#loginForm').addEventListener('submit', doLogin);
$('#gtkForm').addEventListener('submit', saveGtk);
window.addEventListener('online', flushQueue);
window.addEventListener('pagehide', saveSnapshot);
document.addEventListener('visibilitychange', () => { if (document.hidden) saveSnapshot(); });
document.addEventListener('visibilitychange', () => { if (!document.hidden) { pollMs = 30000; poll(); flushQueue(); } });
['click', 'keydown'].forEach(n => document.addEventListener(n, () => { pollMs = 30000; }, { passive: true }));
window.addEventListener('popstate', () => go(viewFromHash() || 'beranda', { fromHash: true }));

// ═════════════ INISIALISASI ═════════════
function registerSW() {
  if (!('serviceWorker' in navigator) || !(location.protocol === 'https:' || location.hostname === 'localhost')) return;
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}
function init() {
  applyTheme(document.documentElement.getAttribute('data-theme') || 'dark');
  if (/ISI_DENGAN/.test(CONFIG.GAS_URL)) toast('Alamat backend (GAS_URL) di js/config.js belum diisi.', 'warning', 'Backend belum tersambung');
  // 1) Kunjungan ke-2 dst.: tampil INSTAN dari cache lokal
  const cached = ls.getJ('bt_boot', null);
  if (cached && cached.personel) { S.boot = cached; applyBoot(cached); S.bootLoaded = true; }
  renderBrand(); renderDirectory(); renderGaleriPublic();
  setDefaultDateTime(); restoreDraft(); renderKategori(); tujuanLabel(); renderStatus({ s: 'idle' });
  initButterfly(); attractInit();
  // 2) Rute awal dari URL (#organisasi, #p/dashboard …)
  const first = viewFromHash();
  if (S.token && S.user) resume(first);
  else { S.token = ''; S.user = null; go(PUBLIC_VIEWS.indexOf(first) >= 0 ? first : 'beranda', { fromHash: true }); }
  // 3) Data publik terbaru di latar belakang
  loadBoot();
  setInterval(() => { if (!document.hidden && !S.user) loadBoot(); }, 300000);
  schedulePoll();
  setTimeout(flushQueue, 3000);
  registerSW();
}
init();
