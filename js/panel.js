'use strict';

// ═════════════ PANEL: UTIL BERSAMA ═════════════
const skel = n => '<div style="padding:20px">' + new Array(n + 1).join('<div class="skel" style="height:44px;margin-bottom:12px"></div>') + '</div>';
const tj = s => { s = String(s || ''); const i = s.indexOf(' — '); return i < 0 ? '<span class="t1" style="font-weight:500">' + esc(s) + '</span>' : '<span class="t1" style="font-weight:500">' + esc(s.slice(0, i)) + '</span><span class="t2">' + esc(s.slice(i + 3)) + '</span>'; };
const pill = s => '<span class="pill st-' + esc(s) + '">' + esc(s) + '</span>';
const toMin = t => { const m = /^(\d{2}):(\d{2})$/.exec(t || ''); return m ? (+m[1]) * 60 + (+m[2]) : null; };
function renderCurrent() { if (['pengaturan', 'gtkform'].indexOf(S.view) >= 0) return; const h = ENTER[S.view]; if (h) h(); }
function updateBell() {
  const n = S.ready ? S.tamu.filter(r => r.Tanggal === ymd(new Date()) && r.Status === 'Menunggu').length : 0;
  const b = $('#bellNum'); b.hidden = !n; b.textContent = n > 99 ? '99+' : n;
}
function pagerHtml(page, total, tgt) {
  if (total <= 1) return '';
  const set = {}; [1, total, page - 1, page, page + 1].forEach(p => { if (p >= 1 && p <= total) set[p] = 1; });
  const pages = Object.keys(set).map(Number).sort((a, b) => a - b);
  let h = '<div class="pager"><button data-act="pg" data-t="' + tgt + '" data-p="' + (page - 1) + '" ' + (page <= 1 ? 'disabled' : '') + ' aria-label="Sebelumnya">' + ic('chev-l', 'sm') + '</button>';
  let last = 0;
  pages.forEach(p => { if (p - last > 1) h += '<span style="align-self:center;padding:0 4px" class="muted">…</span>'; h += '<button data-act="pg" data-t="' + tgt + '" data-p="' + p + '" class="' + (p === page ? 'on' : '') + '">' + p + '</button>'; last = p; });
  return h + '<button data-act="pg" data-t="' + tgt + '" data-p="' + (page + 1) + '" ' + (page >= total ? 'disabled' : '') + ' aria-label="Berikutnya">' + ic('chev-r', 'sm') + '</button></div>';
}
function downloadBlob(blob, name) {
  const url = URL.createObjectURL(blob), a = document.createElement('a');
  a.href = url; a.download = name; a.style.display = 'none'; document.body.appendChild(a); a.click();
  setTimeout(() => { a.remove(); URL.revokeObjectURL(url); }, 4000);
}
function exportXls(rows, name) {
  const cols = [['Kode', 'Kode'], ['Tanggal', 'Tanggal'], ['JamDatang', 'Jam Datang'], ['JamPulang', 'Jam Pulang'], ['Nama', 'Nama'], ['Identitas', 'NIP/Identitas'], ['Instansi', 'Asal Instansi'], ['Kategori', 'Kategori'], ['HP', 'No. HP'], ['NamaTujuan', 'Tujuan'], ['Detail', 'Detail Tujuan'], ['Status', 'Status'], ['Catatan', 'Catatan']];
  const txt = ['HP', 'Identitas', 'Kode'];
  let h = '<html xmlns:x="urn:schemas-microsoft-com:office:excel"><head><meta charset="utf-8"></head><body><table border="1"><tr>' + cols.map(c => '<th style="background:#0f766e;color:#fff">' + c[1] + '</th>').join('') + '</tr>';
  rows.forEach(r => { h += '<tr>' + cols.map(c => '<td' + (txt.indexOf(c[0]) >= 0 ? ' style="mso-number-format:\'\\@\'"' : '') + '>' + esc(r[c[0]]) + '</td>').join('') + '</tr>'; });
  h += '</table></body></html>';
  downloadBlob(new Blob(['\ufeff' + h], { type: 'application/vnd.ms-excel' }), name);
  toast(rows.length + ' baris data diunduh.', 'success', 'Excel siap');
}
async function exportPdf(m, y, btn) {
  const old = btn ? btn.innerHTML : ''; if (btn) { btn.disabled = true; btn.innerHTML = '<span class="spin"></span> Menyiapkan…'; }
  try {
    const r = await call('apiExportPdf', S.token, m, y);
    if (!r.success) { toast(r.message, 'error', 'PDF gagal'); return; }
    const bin = atob(r.data.base64), arr = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    downloadBlob(new Blob([arr], { type: 'application/pdf' }), r.data.name);
    toast('Laporan ' + BLN[m - 1] + ' ' + y + ' diunduh dan diarsipkan di Drive.', 'success', 'PDF siap');
  } catch (e) { toast(netMsg(e), 'error', 'PDF gagal'); }
  finally { if (btn) { btn.disabled = false; btn.innerHTML = old; } }
}
function resizeImage(file, maxW, maxH, q) {
  return new Promise((res, rej) => {
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return rej(new Error('Format foto harus JPG, PNG, atau WebP.'));
    if (file.size > 15e6) return rej(new Error('Ukuran foto terlalu besar (maks. 15 MB).'));
    const fr = new FileReader();
    fr.onerror = () => rej(new Error('Gagal membaca foto.'));
    fr.onload = () => {
      const im = new Image();
      im.onerror = () => rej(new Error('Foto tidak dapat dibuka.'));
      im.onload = () => {
        const k = Math.min(1, maxW / im.width, maxH / im.height), w = Math.round(im.width * k), h = Math.round(im.height * k);
        const c = document.createElement('canvas'); c.width = w; c.height = h;
        const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.drawImage(im, 0, 0, w, h);
        const url = c.toDataURL('image/jpeg', q);
        res({ preview: url, data: url.split(',')[1], mime: 'image/jpeg', name: file.name.replace(/\.[^.]+$/, '') });
      };
      im.src = fr.result;
    };
    fr.readAsDataURL(file);
  });
}

// ═════════════ DASHBOARD ═════════════
function lineChart(vals) {
  const W = 320, H = 150, px = 14, py = 16, max = Math.max.apply(null, vals.concat([1])), n = vals.length;
  const pts = vals.map((v, i) => [px + (W - 2 * px) * i / (n - 1), H - py - (H - 2 * py) * v / max]);
  const line = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');
  const area = line + ' L' + pts[n - 1][0].toFixed(1) + ' ' + (H - py) + ' L' + pts[0][0].toFixed(1) + ' ' + (H - py) + ' Z';
  return '<svg class="chart-line" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Grafik kunjungan 7 hari terakhir"><defs><linearGradient id="lgA" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--pri);stop-opacity:.35"/><stop offset="1" style="stop-color:var(--pri);stop-opacity:0"/></linearGradient></defs>' +
    [0.33, 0.66, 1].map(f => '<line x1="' + px + '" x2="' + (W - px) + '" y1="' + (H - py - (H - 2 * py) * f).toFixed(1) + '" y2="' + (H - py - (H - 2 * py) * f).toFixed(1) + '" style="stroke:var(--bd)" stroke-dasharray="3 4"/>').join('') +
    '<path d="' + area + '" fill="url(#lgA)"/><path d="' + line + '" fill="none" style="stroke:var(--pri)" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>' +
    pts.map((p, i) => '<circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="' + (i === n - 1 ? 4.5 : 3) + '" style="fill:var(--sf);stroke:' + (i === n - 1 ? 'var(--acc)' : 'var(--pri)') + '" stroke-width="2"/>').join('') + '</svg>';
}
function renderDashboard() {
  const stats = $('#dashStats');
  if (!S.ready) { stats.innerHTML = new Array(5).join('<div class="card stat"><div class="skel" style="height:48px;width:100%"></div></div>'); $('#dashToday').innerHTML = skel(4); $('#dashChart').innerHTML = skel(4); return; }
  const now = new Date(), today = ymd(now), pre = today.slice(0, 7);
  const tdy = S.tamu.filter(r => r.Tanggal === today).sort((a, b) => b.JamDatang.localeCompare(a.JamDatang));
  const masih = tdy.filter(r => r.Status !== 'Selesai').length, bulan = S.tamu.filter(r => r.Tanggal.indexOf(pre) === 0).length;
  const card = (cls, icn, n, l) => '<div class="card stat"><span class="ci ' + cls + '">' + ic(icn, 'lg') + '</span><div><b>' + n + '</b><span>' + l + '</span></div></div>';
  stats.innerHTML = card('', 'users', tdy.length, 'Tamu Hari Ini') + card('c2', 'clock', masih, 'Masih di Sekolah') + card('c3', 'checkc', tdy.length - masih, 'Sudah Pulang') + card('c4', 'calendar', bulan, 'Total Bulan Ini');
  const edit = canEdit();
  $('#dashToday').innerHTML = tdy.length ? '<div class="tbl-wrap"><table class="tbl stack"><thead><tr><th>Jam</th><th>Nama</th><th>Asal Instansi</th><th>Tujuan</th><th>Status</th>' + (edit ? '<th class="act">Aksi</th>' : '') + '</tr></thead><tbody>' +
    tdy.map(r => '<tr><td data-l="Jam" class="nowrap">' + esc(r.JamDatang) + '</td><td data-l="Nama"><button class="t1" style="text-align:left" data-act="det" data-id="' + esc(r.ID) + '">' + esc(r.Nama) + '</button></td><td data-l="Instansi" class="muted">' + esc(r.Instansi) + '</td><td data-l="Tujuan">' + tj(r.NamaTujuan) + '</td><td data-l="Status">' + pill(r.Status) + '</td>' +
      (edit ? '<td class="act">' + (r.Status === 'Menunggu' ? '<button class="btn btn-sm" data-act="st" data-id="' + esc(r.ID) + '" data-to="Diterima">Terima</button>' : r.Status === 'Diterima' ? '<button class="btn btn-sm btn-pri" data-act="st" data-id="' + esc(r.ID) + '" data-to="Selesai">Catat Pulang</button>' : '<span class="muted">' + esc(r.JamPulang || '-') + '</span>') + '</td>' : '') + '</tr>').join('') + '</tbody></table></div>'
    : '<div class="empty">' + ic('users') + '<b>Belum ada tamu hari ini</b>Data kunjungan akan muncul otomatis di sini.</div>';
  const cnt = {}; S.tamu.forEach(r => { cnt[r.Tanggal] = (cnt[r.Tanggal] || 0) + 1; });
  const vals = [], labs = []; let tot = 0;
  for (let i = 6; i >= 0; i--) { const d = new Date(now.getTime() - i * 86400000), k = ymd(d), v = cnt[k] || 0; vals.push(v); tot += v; labs.push(HARI_S[d.getDay()]); }
  $('#dashChart').innerHTML = '<div class="card-h"><div><h3>Kunjungan 7 Hari Terakhir</h3><p class="sub">Total ' + tot + ' kunjungan</p></div><span class="acc">' + ic('trend') + '</span></div>' + lineChart(vals) +
    '<div class="row" style="justify-content:space-between;padding:4px 6px 0;font-size:12px;color:var(--tx2)">' + labs.map((l, i) => '<span' + (i === 6 ? ' class="acc" style="font-weight:700"' : '') + '>' + l + '</span>').join('') + '</div>' +
    '<div class="row" style="justify-content:space-between;border-top:1px solid var(--bd);margin-top:16px;padding-top:14px;font-size:14px"><span class="muted">Rata-rata harian</span><b>' + Math.round(tot / 7) + ' tamu / hari</b></div>';
}
ENTER.dashboard = renderDashboard;

async function setStatus(id, to, extra) {
  const r = S.tamuById.get(id); if (!r) return;
  const prev = { Status: r.Status, JamPulang: r.JamPulang, Catatan: r.Catatan }, patch = { Status: to };
  if (to === 'Selesai') { r.JamPulang = (extra && extra.JamPulang) || r.JamPulang || hm(new Date()); patch.JamPulang = r.JamPulang; }
  else { r.JamPulang = ''; patch.JamPulang = ''; }
  if (extra && extra.Catatan !== undefined) { r.Catatan = extra.Catatan; patch.Catatan = extra.Catatan; }
  r.Status = to; renderCurrent(); updateBell();           // ← UI berubah SEKETIKA
  try {
    const res = await call('apiUpdateTamu', S.token, id, patch);
    if (!res.success) throw new Error(res.message);
    S.ver = res.data.ver;
  } catch (e) { Object.keys(prev).forEach(k => { r[k] = prev[k]; }); renderCurrent(); updateBell(); toast(netMsg(e), 'error', 'Perubahan dibatalkan'); }
}
function detailModal(id) {
  const r = S.tamuById.get(id); if (!r) return;
  const edit = canEdit();
  const row = (l, v) => '<div><span>' + l + '</span><span>' + (v ? esc(v) : '<span class="muted">-</span>') + '</span></div>';
  openModal('<div class="modal-h"><div><span class="eyebrow">' + esc(r.Kode) + '</span><h3>' + esc(r.Nama) + '</h3></div><button class="icon-btn sm" data-act="mclose" aria-label="Tutup">' + ic('x') + '</button></div>' +
    '<div class="kv" style="margin-top:0;border-top:0">' + row('Asal / Pekerjaan', r.Instansi) + row('Kategori', r.Kategori) + row('NIP / Identitas', r.Identitas) + row('No. HP', r.HP) + row('Tanggal', tgl(r.Tanggal)) + row('Jam Datang', r.JamDatang) + row('Tujuan', r.NamaTujuan) + row('Keperluan', r.Detail) + '</div>' +
    (edit ? '<div class="fgrid mt2"><div class="field"><label for="d_st">Status</label><select class="inp" id="d_st">' + ['Menunggu', 'Diterima', 'Selesai'].map(s => '<option' + (s === r.Status ? ' selected' : '') + '>' + s + '</option>').join('') + '</select></div>' +
      '<div class="field"><label for="d_jp">Jam Pulang</label><input class="inp" type="time" id="d_jp" value="' + esc(r.JamPulang) + '"></div><div class="field full"><label for="d_ct">Catatan petugas</label><textarea class="inp" id="d_ct" style="min-height:80px" maxlength="300">' + esc(r.Catatan) + '</textarea></div></div>' +
      '<div class="modal-f" style="justify-content:space-between"><div class="row" style="gap:8px"><button class="btn" style="color:var(--err)" data-act="tamu-del" data-id="' + esc(id) + '">' + ic('trash', 'sm') + 'Hapus</button><button class="btn" data-act="tamu-edit" data-id="' + esc(id) + '">' + ic('edit', 'sm') + 'Edit Data</button></div><div class="row" style="gap:8px"><button class="btn" data-act="mclose">Batal</button><button class="btn btn-pri" data-act="dsave" data-id="' + esc(id) + '">Simpan Status</button></div></div>'
      : '<div class="kv"><div><span>Status</span><span>' + pill(r.Status) + '</span></div>' + row('Jam Pulang', r.JamPulang) + row('Catatan', r.Catatan) + '</div><div class="modal-f"><button class="btn" data-act="mclose">Tutup</button></div>'));
}
function saveDetail(id) {
  const to = $('#d_st').value, jp = $('#d_jp').value, ct = $('#d_ct').value.trim();
  closeModal();
  const r = S.tamuById.get(id);
  setStatus(id, to, { JamPulang: to === 'Selesai' ? jp : '', Catatan: ct });
  if (r && r.Status === to && to !== 'Selesai') { /* sudah ditangani */ }
}

// ═════════════ RIWAYAT ═════════════
const PER = 10;
function fillSelect(sel, first, list, cur) {
  const el = $(sel); el.innerHTML = '<option value="">' + first + '</option>' + list.map(v => '<option' + (v === cur ? ' selected' : '') + ' value="' + esc(v) + '">' + esc(v) + '</option>').join('');
}
function renderRiwayat() {
  const box = $('#riwayatBox');
  if (!S.ready) { box.innerHTML = skel(6); return; }
  const kats = Array.from(new Set((S.cfg.kategoriTamu || []).concat(S.tamu.map(r => r.Kategori).filter(Boolean))));
  const tujs = Array.from(new Set(S.tamu.map(r => r.NamaTujuan).filter(Boolean))).sort();
  fillSelect('#r_kat', 'Semua Kategori', kats, S.filt.kat); fillSelect('#r_tuj', 'Semua Tujuan', tujs, S.filt.tuj);
  $('#r_q').value = S.filt.q; $('#r_from').value = S.filt.from; $('#r_to').value = S.filt.to;
  applyFilters(true);
}
function readFilters() { S.filt.q = $('#r_q').value.trim(); S.filt.from = $('#r_from').value; S.filt.to = $('#r_to').value; S.filt.kat = $('#r_kat').value; S.filt.tuj = $('#r_tuj').value; }
function applyFilters(keep) {
  const f = S.filt, q = f.q.toLowerCase();
  S.filtered = S.tamu.filter(r => (!f.from || r.Tanggal >= f.from) && (!f.to || r.Tanggal <= f.to) && (!f.kat || r.Kategori === f.kat) && (!f.tuj || r.NamaTujuan === f.tuj) &&
    (!q || (r.Nama + ' ' + r.Instansi + ' ' + r.Detail + ' ' + r.NamaTujuan + ' ' + r.Kode).toLowerCase().indexOf(q) >= 0));
  if (!keep) f.page = 1;
  const pages = Math.max(1, Math.ceil(S.filtered.length / PER)); if (f.page > pages) f.page = pages;
  const slice = S.filtered.slice((f.page - 1) * PER, f.page * PER);
  $('#riwayatBox').innerHTML = slice.length ? '<div class="tbl-wrap"><table class="tbl stack"><thead><tr><th>Tanggal &amp; Waktu</th><th>Nama Tamu</th><th>Kategori</th><th>Tujuan</th><th>Status</th><th class="act">Aksi</th></tr></thead><tbody>' +
    slice.map(r => '<tr><td data-l="Waktu"><span class="t1">' + tgl(r.Tanggal, true) + '</span><span class="t2">' + esc(r.JamDatang) + '</span></td><td data-l="Tamu"><span class="t1">' + esc(r.Nama) + '</span><span class="t2">' + esc(r.Instansi) + '</span></td><td data-l="Kategori" class="muted">' + esc(r.Kategori) + '</td><td data-l="Tujuan">' + tj(r.NamaTujuan) + '</td><td data-l="Status">' + pill(r.Status) + '</td><td class="act"><button class="btn btn-sm" data-act="det" data-id="' + esc(r.ID) + '">Detail</button></td></tr>').join('') + '</tbody></table></div>' +
    '<div class="tbl-foot"><span>Menampilkan ' + slice.length + ' dari ' + S.filtered.length + ' data</span>' + pagerHtml(f.page, pages, 'riw') + '</div>'
    : '<div class="empty">' + ic('search') + '<b>Tidak ada data yang sesuai</b>Ubah kata kunci atau rentang tanggal.</div>';
}
ENTER.riwayat = renderRiwayat;
const applyFiltersDeb = debounce(() => { readFilters(); applyFilters(); }, 140);

// ═════════════ LAPORAN ═════════════
const CCOL = ['#3AB09E', '#22D3EE', '#3B82F6', '#F59E0B', '#A855F7', '#EC4899', '#84CC16'];
function renderLaporan() {
  const body = $('#repBody');
  const y0 = new Date().getFullYear();
  if (!$('#rep_bln').options.length) {
    $('#rep_bln').innerHTML = BLN.map((b, i) => '<option value="' + (i + 1) + '">' + b + '</option>').join('');
    $('#rep_thn').innerHTML = [y0, y0 - 1].map(y => '<option>' + y + '</option>').join('');
  }
  $('#rep_bln').value = S.rep.m; $('#rep_thn').value = S.rep.y;
  if (!S.ready) { body.innerHTML = '<div class="card">' + skel(6) + '</div>'; return; }
  const m = S.rep.m, y = S.rep.y, pre = y + '-' + pad(m);
  const rowsY = S.tamu.filter(r => r.Tanggal.indexOf(String(y)) === 0), rowsM = rowsY.filter(r => r.Tanggal.indexOf(pre) === 0);
  const per = new Array(12).fill(0); rowsY.forEach(r => { per[+r.Tanggal.slice(5, 7) - 1]++; });
  const max = Math.max.apply(null, per.concat([1])), prev = m > 1 ? per[m - 2] : 0;
  const grow = prev ? Math.round((per[m - 1] - prev) * 1000 / prev) / 10 : null;
  const kat = {}; rowsM.forEach(r => { const k = r.Kategori || 'Lainnya'; const o = kat[k] || (kat[k] = { n: 0, d: 0, dn: 0, s: 0 }); o.n++; if (r.Status === 'Selesai') o.s++; const a = toMin(r.JamDatang), b = toMin(r.JamPulang); if (a !== null && b !== null && b >= a) { o.d += b - a; o.dn++; } });
  const kList = Object.keys(kat).sort((a, b) => kat[b].n - kat[a].n), tot = rowsM.length;
  let acc = 0; const stops = kList.map((k, i) => { const p = kat[k].n * 100 / (tot || 1); const s = CCOL[i % 7] + ' ' + acc.toFixed(2) + '% ' + (acc + p).toFixed(2) + '%'; acc += p; return s; });
  const tuj = {}; rowsM.forEach(r => { tuj[r.NamaTujuan] = (tuj[r.NamaTujuan] || 0) + 1; });
  const top = Object.keys(tuj).sort((a, b) => tuj[b] - tuj[a]).slice(0, 6), tmax = top.length ? tuj[top[0]] : 1;
  body.innerHTML = '<div class="rep-grid"><div class="card"><div class="card-h"><div><h3>Kunjungan per Bulan</h3><p class="sub">Total ' + rowsY.length.toLocaleString('id-ID') + ' kunjungan sepanjang tahun ' + y + '</p></div>' +
      (grow !== null ? '<span class="pill role nodot">' + ic('trend', 'sm') + (grow >= 0 ? '+' : '') + grow + '%</span>' : '') + '</div>' +
      '<div class="bars">' + per.map((v, i) => '<div class="b' + (i + 1 === m ? ' on' : '') + '">' + (i + 1 === m ? '<em>' + v + '</em>' : '') + '<i style="height:' + Math.max(2, Math.round(v / max * 150)) + 'px" title="' + BLN[i] + ': ' + v + '"></i><span>' + BLN_S[i] + '</span></div>').join('') + '</div></div>' +
    '<div class="card"><div class="card-h"><div><h3>Kategori Tamu</h3><p class="sub">Proporsi pengunjung berdasarkan asal &amp; kepentingan</p></div></div>' +
      (tot ? '<div class="donut-row"><div class="donut" style="background:conic-gradient(' + stops.join(',') + ')"><div class="mid"><b>' + tot + '</b><span>Total ' + BLN[m - 1].slice(0, 3) + '</span></div></div><div class="legend">' + kList.map((k, i) => '<div><i style="background:' + CCOL[i % 7] + '"></i><span>' + esc(k) + '</span><b>' + Math.round(kat[k].n * 100 / tot) + '%</b></div>').join('') + '</div></div>' : '<div class="empty">Belum ada data bulan ini.</div>') + '</div></div>' +
    '<div class="card" style="margin-bottom:20px"><div class="card-h"><div><h3>GTK Paling Sering Dikunjungi</h3><p class="sub">Guru &amp; tenaga kependidikan dengan intensitas pertemuan tertinggi</p></div><span class="muted" style="font-size:13px">Periode: ' + BLN[m - 1] + ' ' + y + '</span></div>' +
      (top.length ? '<div class="hbars">' + top.map((k, i) => '<div class="hb"><div class="top"><span>' + esc(k) + '</span><b>' + tuj[k] + ' Kunjungan</b></div><div class="track"><i style="width:' + Math.round(tuj[k] * 100 / tmax) + '%;background:' + (i % 2 ? 'var(--acc)' : 'var(--pri)') + '"></i></div></div>').join('') + '</div>' : '<div class="empty">Belum ada data.</div>') + '</div>' +
    '<div class="card" style="padding:0"><div class="card-h" style="padding:22px 24px 0"><div><h3>Ringkasan Data Kunjungan</h3><p class="sub">Jumlah tamu, rata-rata durasi layanan, dan persentase kontribusi</p></div><span class="live" style="margin-left:auto">Total: ' + tot + ' Tamu</span></div>' +
      (tot ? '<div class="tbl-wrap"><table class="tbl stack"><thead><tr><th>Kategori Tamu</th><th>Jumlah</th><th>Rata-rata Durasi</th><th>Persentase</th><th>Selesai</th></tr></thead><tbody>' +
        kList.map((k, i) => { const o = kat[k], p = Math.round(o.n * 100 / tot); return '<tr><td data-l="Kategori">' + esc(k) + '</td><td data-l="Jumlah">' + o.n + '</td><td data-l="Durasi" class="muted">' + (o.dn ? Math.round(o.d / o.dn) + ' menit' : '-') + '</td><td data-l="Persen"><div class="pb"><div class="track"><i style="width:' + p + '%;background:' + CCOL[i % 7] + '"></i></div><span>' + p + '%</span></div></td><td data-l="Selesai"><span class="pill st-Selesai">' + Math.round(o.s * 100 / o.n) + '%</span></td></tr>'; }).join('') + '</tbody></table></div>' : '<div class="empty">Tidak ada data pada periode ini.</div>') + '</div>';
  body.insertAdjacentHTML('beforeend', repDataShell()); renderRepData();
}
ENTER.laporan = renderLaporan;

// ═════════════ KOREKSI DATA SEBELUM DICETAK (edit · hapus · pulihkan) ═════════════
function rebuildTamu() {
  S.tamu = S.tamuAll.filter(r => r.Dihapus !== 'Ya');
  S.tamuDel = S.tamuAll.filter(r => r.Dihapus === 'Ya');
}
const REP_PER = 10;
function repShown() {
  const r = S.rep, pre = r.y + '-' + pad(r.m), q = (r.q || '').toLowerCase().trim();
  return (r.showDel ? S.tamuDel : S.tamu).filter(x => x.Tanggal.indexOf(pre) === 0 && (!q || (x.Nama + ' ' + x.Instansi + ' ' + x.NamaTujuan + ' ' + x.Kategori).toLowerCase().indexOf(q) >= 0))
    .sort((a, b) => (a.Tanggal + a.JamDatang).localeCompare(b.Tanggal + b.JamDatang));
}
function repDataShell() {
  const r = S.rep, ed = canEdit(), pre = r.y + '-' + pad(r.m), nDel = S.tamuDel.filter(x => x.Tanggal.indexOf(pre) === 0).length;
  return '<div class="card" id="repData" style="padding:0;margin-top:20px"><div class="card-h" style="padding:22px 24px 0"><div><h3>' + (r.showDel ? 'Data Terhapus' : 'Koreksi Data Sebelum Dicetak') + '</h3>' +
    '<p class="sub">' + (r.showDel ? 'Data yang dihapus tidak ikut laporan. Pulihkan bila terhapus karena salah.' : 'Periksa kunjungan ' + BLN[r.m - 1] + ' ' + r.y + '. ' + (ed ? 'Perbaiki atau hapus data yang keliru; ringkasan, grafik, dan PDF langsung mengikuti.' : 'Hanya petugas piket dan admin yang dapat mengubah data.')) + '</p></div></div>' +
    '<div class="row wrap" style="padding:0 24px 16px"><div class="searchbox" style="flex:1;min-width:220px"><svg class="ic"><use href="#i-search"/></svg><input class="inp" id="rep_q" placeholder="Cari nama, instansi, atau tujuan…" value="' + esc(r.q || '') + '"></div>' +
    (ed ? '<button class="btn' + (r.showDel ? ' btn-pri' : '') + '" data-act="rep-del-toggle">' + ic('trash', 'sm') + (r.showDel ? 'Kembali ke data aktif' : 'Data terhapus (' + nDel + ')') + '</button>' : '') + '</div><div id="repTbl"></div></div>';
}
function renderRepData() {
  const box = $('#repTbl'); if (!box) return;
  const r = S.rep, ed = canEdit(), rows = repShown();
  const ids = new Set(rows.map(x => x.ID)); Array.from(r.sel).forEach(id => { if (!ids.has(id)) r.sel.delete(id); });
  const pages = Math.max(1, Math.ceil(rows.length / REP_PER)); if (r.page > pages) r.page = pages;
  const slice = rows.slice((r.page - 1) * REP_PER, r.page * REP_PER), start = (r.page - 1) * REP_PER;
  const allOn = slice.length && slice.every(x => r.sel.has(x.ID));
  const bar = (ed && r.sel.size) ? '<div class="sel-bar"><b>' + r.sel.size + ' data dipilih</b>' + (r.showDel ? '<button class="btn btn-sm btn-pri" data-act="rep-restoresel">' + ic('refresh', 'sm') + 'Pulihkan Terpilih</button>' : '<button class="btn btn-sm btn-danger" data-act="rep-delsel">' + ic('trash', 'sm') + 'Hapus Terpilih</button>') + '<button class="btn btn-sm btn-ghost" data-act="rep-clear">Batal pilih</button></div>' : '';
  box.innerHTML = bar + (slice.length ? '<div class="tbl-wrap"><table class="tbl stack"><thead><tr>' + (ed ? '<th style="width:40px"><input type="checkbox" class="chk" data-act="rep-selall" aria-label="Pilih semua di halaman"' + (allOn ? ' checked' : '') + '></th>' : '') +
    '<th>No</th><th>Tanggal &amp; Jam</th><th>Nama Tamu</th><th>Kategori</th><th>Tujuan</th><th>Status</th>' + (ed ? '<th class="act">Aksi</th>' : '') + '</tr></thead><tbody>' +
    slice.map((x, i) => '<tr' + (r.showDel ? ' class="row-del"' : '') + '>' + (ed ? '<td><input type="checkbox" class="chk" data-act="rep-sel" data-id="' + esc(x.ID) + '" aria-label="Pilih ' + esc(x.Nama) + '"' + (r.sel.has(x.ID) ? ' checked' : '') + '></td>' : '') +
      '<td data-l="No">' + (start + i + 1) + '</td><td data-l="Waktu" class="nowrap"><span class="t1">' + tgl(x.Tanggal, true) + '</span><span class="t2">' + esc(x.JamDatang) + (x.JamPulang ? '–' + esc(x.JamPulang) : '') + '</span></td>' +
      '<td data-l="Tamu"><span class="t1">' + esc(x.Nama) + '</span><span class="t2">' + esc(x.Instansi) + (r.showDel && x.DihapusOleh ? ' · dihapus oleh ' + esc(x.DihapusOleh) : '') + '</span></td><td data-l="Kategori" class="muted">' + esc(x.Kategori) + '</td><td data-l="Tujuan">' + tj(x.NamaTujuan) + '</td><td data-l="Status">' + pill(x.Status) + '</td>' +
      (ed ? '<td class="act"><div class="acts">' + (r.showDel ? '<button class="btn btn-sm" data-act="rep-restore" data-id="' + esc(x.ID) + '">' + ic('refresh', 'sm') + 'Pulihkan</button>' : '<button class="icon-btn sm" data-act="tamu-edit" data-id="' + esc(x.ID) + '" aria-label="Edit ' + esc(x.Nama) + '">' + ic('edit', 'sm') + '</button><button class="icon-btn sm danger" data-act="tamu-del" data-id="' + esc(x.ID) + '" aria-label="Hapus ' + esc(x.Nama) + '">' + ic('trash', 'sm') + '</button>') + '</div></td>' : '') + '</tr>').join('') +
    '</tbody></table></div><div class="tbl-foot"><span>Menampilkan ' + (start + 1) + '–' + (start + slice.length) + ' dari ' + rows.length + ' data</span>' + pagerHtml(r.page, pages, 'repd') + '</div>'
    : '<div class="empty">' + ic(r.showDel ? 'trash' : 'users') + '<b>' + (r.showDel ? 'Tidak ada data terhapus' : 'Tidak ada data kunjungan') + '</b>pada ' + BLN[r.m - 1] + ' ' + r.y + (r.q ? ' yang sesuai pencarian' : '') + '.</div>');
}
function applyDeleted(ids, del) {
  const now = ymd(new Date()) + ' ' + hm(new Date());
  ids.forEach(id => { const x = S.tamuById.get(id); if (!x) return; x.Dihapus = del ? 'Ya' : ''; x.DihapusOleh = del ? (S.user ? S.user.nama : '') : ''; x.DihapusPada = del ? now : ''; });
  rebuildTamu(); S.rep.sel.clear(); renderCurrent(); updateBell();
}
async function deleteTamu(ids) {
  ids = ids.filter(id => { const x = S.tamuById.get(id); return x && x.Dihapus !== 'Ya'; });
  if (!ids.length) return;
  const one = ids.length === 1 ? S.tamuById.get(ids[0]) : null;
  if (!(await confirmBox({ title: 'Hapus data pengunjung?', text: (one ? 'Data “' + one.Nama + '”' : ids.length + ' data terpilih') + ' tidak akan ikut riwayat, statistik, dan laporan PDF. Anda masih dapat memulihkannya dari “Data terhapus”.', ok: 'Hapus', danger: true }))) return;
  applyDeleted(ids, true);                                           // ← langsung hilang dari tampilan
  try {
    const r = await call('apiDeleteTamu', S.token, ids);
    if (!r.success) throw new Error(r.message);
    S.ver = r.data.ver;
    toast(r.data.jumlah + ' data dihapus.', 'success', null, { label: 'Urungkan', fn: () => restoreTamu(ids, true) });
  } catch (e) { applyDeleted(ids, false); toast(netMsg(e), 'error', 'Penghapusan dibatalkan'); }
}
async function restoreTamu(ids, quiet) {
  ids = ids.filter(id => { const x = S.tamuById.get(id); return x && x.Dihapus === 'Ya'; });
  if (!ids.length) return;
  applyDeleted(ids, false);
  try { const r = await call('apiRestoreTamu', S.token, ids); if (!r.success) throw new Error(r.message); S.ver = r.data.ver; toast(r.data.jumlah + ' data dipulihkan.', 'success'); }
  catch (e) { applyDeleted(ids, true); toast(netMsg(e), 'error', 'Pemulihan dibatalkan'); }
}
const TAMU_EDIT_FIELDS = ['Nama', 'Identitas', 'Instansi', 'Kategori', 'HP', 'Tanggal', 'JamDatang', 'JamPulang', 'IDPersonel', 'NamaTujuan', 'Detail', 'Status', 'Catatan'];
function editTamuModal(id) {
  const r = S.tamuById.get(id); if (!r || r.Dihapus === 'Ya') return;
  const kats = (S.cfg.kategoriTamu || []).slice(); if (r.Kategori && kats.indexOf(r.Kategori) < 0) kats.push(r.Kategori);
  const units = (S.cfg.unitLayanan || []).slice(); if (!r.IDPersonel && r.NamaTujuan && units.indexOf(r.NamaTujuan) < 0) units.push(r.NamaTujuan);
  const gtk = (S.pAll || []).filter(p => p.aktif !== false || p.id === r.IDPersonel);
  const cur = r.IDPersonel ? 'gtk:' + r.IDPersonel : 'unit:' + r.NamaTujuan;
  let gopts = gtk.map(p => '<option value="gtk:' + esc(p.id) + '"' + (cur === 'gtk:' + p.id ? ' selected' : '') + '>' + esc(p.nama) + ' — ' + esc(p.jabatan) + '</option>').join('');
  if (r.IDPersonel && !gtk.some(p => p.id === r.IDPersonel)) gopts += '<option value="gtk:' + esc(r.IDPersonel) + '" selected>' + esc(r.NamaTujuan) + '</option>';
  openModal('<div class="modal-h"><div><span class="eyebrow">' + esc(r.Kode) + '</span><h3>Edit Data Kunjungan</h3></div><button class="icon-btn sm" data-act="mclose" aria-label="Tutup">' + ic('x') + '</button></div>' +
    '<form id="etForm" novalidate><div class="fgrid">' +
    '<div class="field"><label for="et_nama">Nama Lengkap <span class="req">*</span></label><input class="inp" id="et_nama" maxlength="100" value="' + esc(r.Nama) + '"></div>' +
    '<div class="field"><label for="et_ident">NIP / Identitas</label><input class="inp" id="et_ident" maxlength="40" value="' + esc(r.Identitas) + '"></div>' +
    '<div class="field"><label for="et_inst">Pekerjaan / Asal Instansi <span class="req">*</span></label><input class="inp" id="et_inst" maxlength="120" value="' + esc(r.Instansi) + '"></div>' +
    '<div class="field"><label for="et_hp">No. HP / WhatsApp <span class="req">*</span></label><input class="inp" id="et_hp" type="tel" maxlength="18" value="' + esc(r.HP) + '"></div>' +
    '<div class="field"><label for="et_tgl">Tanggal <span class="req">*</span></label><input class="inp" id="et_tgl" type="date" value="' + esc(r.Tanggal) + '"></div>' +
    '<div class="field"><label for="et_kat">Kategori Tamu</label><select class="inp" id="et_kat">' + kats.map(k => '<option' + (k === r.Kategori ? ' selected' : '') + '>' + esc(k) + '</option>').join('') + '</select></div>' +
    '<div class="field"><label for="et_jam">Jam Datang <span class="req">*</span></label><input class="inp" id="et_jam" type="time" value="' + esc(r.JamDatang) + '"></div>' +
    '<div class="field"><label for="et_jp">Jam Pulang</label><input class="inp" id="et_jp" type="time" value="' + esc(r.JamPulang) + '"></div>' +
    '<div class="field full"><label for="et_tuj">Tujuan Kunjungan</label><select class="inp" id="et_tuj"><optgroup label="GTK">' + gopts + '</optgroup><optgroup label="Unit Layanan">' + units.map(u => '<option value="unit:' + esc(u) + '"' + (cur === 'unit:' + u ? ' selected' : '') + '>' + esc(u) + '</option>').join('') + '</optgroup></select></div>' +
    '<div class="field"><label for="et_st">Status</label><select class="inp" id="et_st">' + ['Menunggu', 'Diterima', 'Selesai'].map(s => '<option' + (s === r.Status ? ' selected' : '') + '>' + s + '</option>').join('') + '</select></div><div></div>' +
    '<div class="field full"><label for="et_det">Detail Tujuan</label><textarea class="inp" id="et_det" maxlength="500" style="min-height:80px">' + esc(r.Detail) + '</textarea></div>' +
    '<div class="field full"><label for="et_cat">Catatan Petugas</label><textarea class="inp" id="et_cat" maxlength="300" style="min-height:64px">' + esc(r.Catatan) + '</textarea></div></div>' +
    '<div class="err-box mt" id="etErr" hidden></div><div class="modal-f"><button type="button" class="btn" data-act="mclose">Batal</button><button class="btn btn-pri" type="submit">Simpan Perubahan</button></div></form>', 'wide');
  $('#etForm').onsubmit = ev => { ev.preventDefault(); saveEditTamu(id); };
}
async function saveEditTamu(id) {
  const r = S.tamuById.get(id), eb = $('#etErr'), v = k => $('#' + k).value.trim();
  const fail = m => { eb.textContent = m; eb.hidden = false; };
  const hp = v('et_hp').replace(/[\s\-().]/g, ''), jam = v('et_jam'), jp = v('et_jp');
  if (v('et_nama').length < 2) return fail('Nama lengkap wajib diisi.');
  if (!v('et_inst')) return fail('Pekerjaan / asal instansi wajib diisi.');
  if (!/^(\+?62|0)8\d{7,12}$/.test(hp)) return fail('Nomor HP/WhatsApp tidak valid (contoh: 0812xxxxxxxx).');
  if (!v('et_tgl')) return fail('Tanggal wajib diisi.');
  if (!jam) return fail('Jam datang wajib diisi.');
  if (jp && jp < jam) return fail('Jam pulang tidak boleh lebih awal dari jam datang.');
  const tj = $('#et_tuj').value, type = tj.slice(0, tj.indexOf(':')), tid = tj.slice(tj.indexOf(':') + 1);
  const payload = { nama: v('et_nama'), identitas: v('et_ident'), instansi: v('et_inst'), hp: hp, tanggal: v('et_tgl'), jam: jam, jamPulang: jp, kategori: $('#et_kat').value, tujuanType: type, tujuanId: tid, detail: $('#et_det').value.trim(), status: $('#et_st').value, catatan: $('#et_cat').value.trim() };
  const snap = {}; TAMU_EDIT_FIELDS.forEach(k => { snap[k] = r[k]; });
  const pr = type === 'gtk' ? (S.pAll || []).filter(p => p.id === tid)[0] : null;
  Object.assign(r, { Nama: payload.nama, Identitas: payload.identitas, Instansi: payload.instansi, Kategori: payload.kategori, HP: hp, Tanggal: payload.tanggal, JamDatang: jam, JamPulang: jp,
    IDPersonel: type === 'gtk' ? tid : '', NamaTujuan: type === 'gtk' ? (pr ? pr.nama + ' — ' + pr.jabatan : r.NamaTujuan) : tid, Detail: payload.detail, Status: payload.status, Catatan: payload.catatan });
  closeModal(); renderCurrent(); updateBell();                         // ← tampilan & ringkasan langsung berubah
  try {
    const res = await call('apiEditTamu', S.token, id, payload);
    if (!res.success) throw new Error(res.message);
    Object.assign(r, res.data.item); S.ver = res.data.ver; renderCurrent(); toast('Data kunjungan diperbarui.', 'success');
  } catch (e) { Object.assign(r, snap); renderCurrent(); updateBell(); toast(netMsg(e), 'error', 'Perubahan dibatalkan'); }
}

// ═════════════ TAMU SAYA (guru) ═════════════
function renderTamuSaya() {
  const box = $('#tsBox');
  if (!S.ready) { box.innerHTML = skel(5); return; }
  const q = ($('#ts_q').value || '').toLowerCase().trim();
  const list = S.tamu.filter(r => !q || (r.Nama + ' ' + r.Instansi + ' ' + r.Detail).toLowerCase().indexOf(q) >= 0);
  box.innerHTML = list.length ? '<div class="tbl-wrap"><table class="tbl stack"><thead><tr><th>Tanggal &amp; Jam</th><th>Nama Tamu</th><th>Asal Instansi</th><th>Detail Tujuan</th><th>Status</th></tr></thead><tbody>' +
    list.slice(0, 200).map(r => '<tr><td data-l="Waktu"><span class="t1">' + tgl(r.Tanggal, true) + '</span><span class="t2">' + esc(r.JamDatang) + '</span></td><td data-l="Tamu"><span class="t1">' + esc(r.Nama) + '</span></td><td data-l="Instansi" class="muted">' + esc(r.Instansi) + '</td><td data-l="Keperluan" class="muted" style="max-width:340px">' + esc(r.Detail || '-') + '</td><td data-l="Status">' + pill(r.Status) + '</td></tr>').join('') + '</tbody></table></div>'
    : '<div class="empty">' + ic('usersearch') + '<b>Tidak ada data tamu</b>Belum ada tamu yang bertujuan kepada Anda, atau tidak sesuai pencarian.</div>';
}
ENTER.tamusaya = renderTamuSaya;

// ═════════════ KELOLA GTK ═════════════
function renderGtkChips() {
  const cnt = {}; S.pAll.forEach(p => { const g = kelOf(p); cnt[g] = (cnt[g] || 0) + 1; });
  const cur = $('#g_kel').value;
  $('#gtkChips').innerHTML = '<button class="chip' + (!cur ? ' on' : '') + '" data-act="gtk-chip" data-v="">Semua <span class="n">' + S.pAll.length + '</span></button>' +
    KEL.map(g => '<button class="chip' + (cur === g ? ' on' : '') + '" data-act="gtk-chip" data-v="' + esc(g) + '">' + esc(KEL_LABEL[g]) + ' <span class="n">' + (cnt[g] || 0) + '</span></button>').join('');
}
function gfJabList() {
  $('#jabList').innerHTML = (JAB[$('#gf_kel').value] || []).map(x => '<option value="' + esc(x) + '">').join('');
}
function renderGtk() {
  const box = $('#gtkBox');
  if (!S.ready) { box.innerHTML = skel(6); return; }
  renderGtkChips();
  const q = ($('#g_q').value || '').toLowerCase().trim(), kel = $('#g_kel').value, st = $('#g_st').value;
  const list = S.pAll.filter(p => (!kel || kelOf(p) === kel) && (!st || (p.aktif !== false ? 'Ya' : 'Tidak') === st) && (!q || (p.nama + ' ' + p.jabatan).toLowerCase().indexOf(q) >= 0));
  const drag = !q && !kel && !st;
  box.innerHTML = list.length ? '<div class="tbl-wrap"><table class="tbl stack"><thead><tr><th style="width:36px"></th><th>Foto</th><th>Nama</th><th>Jabatan</th><th>Kelompok</th><th>Tupoksi</th><th>Tampil</th><th>Status</th><th class="act">Aksi</th></tr></thead><tbody id="gtkBody">' +
    list.map(p => '<tr data-id="' + esc(p.id) + '"' + (drag ? ' draggable="true"' : '') + '><td data-l="">' + (drag ? '<span class="drag" title="Seret untuk mengurutkan">' + ic('grip') + '</span>' : '') + '</td><td data-l="Foto">' + avatar(p.nama, p.foto, 'lg') + '</td><td data-l="Nama"><span class="t1">' + esc(p.nama) + '</span></td><td data-l="Jabatan">' + esc(p.jabatan) + '</td><td data-l="Kelompok"><span class="pill grp">' + esc(p.kelompok) + '</span></td><td data-l="Tupoksi" class="muted" style="max-width:300px">' + esc(p.tupoksi) + '</td>' +
      '<td data-l="Tampil"><button class="switch" role="switch" aria-checked="' + (p.tampil !== false) + '" data-act="flag" data-f="Tampil" data-id="' + esc(p.id) + '" aria-label="Tampilkan di beranda"></button></td><td data-l="Status"><span class="pill ' + (p.aktif !== false ? 'st-Selesai' : 'off') + '">' + (p.aktif !== false ? 'Aktif' : 'Nonaktif') + '</span></td>' +
      '<td class="act"><div class="acts"><button class="icon-btn sm" data-act="gtk-edit" data-id="' + esc(p.id) + '" aria-label="Ubah">' + ic('edit', 'sm') + '</button><button class="icon-btn sm danger" data-act="gtk-del" data-id="' + esc(p.id) + '" aria-label="Hapus">' + ic('trash', 'sm') + '</button></div></td></tr>').join('') + '</tbody></table></div><div class="tbl-foot"><span>Menampilkan ' + list.length + ' dari ' + S.pAll.length + ' data GTK' + (drag ? ' · seret baris untuk mengubah urutan' : '') + '</span></div>'
    : '<div class="empty">' + ic('idcard') + '<b>Belum ada data GTK</b>Klik “Tambah GTK” untuk memulai.</div>';
}
ENTER.gtk = renderGtk;
async function toggleFlag(id, f) {
  const p = S.pAll.filter(x => x.id === id)[0]; if (!p) return;
  const key = f === 'Tampil' ? 'tampil' : 'aktif', cur = p[key] !== false;
  p[key] = !cur; syncPublic(); renderGtk();
  try { const r = await call('apiSetGtkFlag', S.token, id, f, !cur); if (!r.success) throw new Error(r.message); S.ver = r.data.ver; }
  catch (e) { p[key] = cur; syncPublic(); renderGtk(); toast(netMsg(e), 'error', 'Perubahan dibatalkan'); }
}
let dragId = null;
async function reorderGtk(fromId, toId) {
  if (fromId === toId) return;
  const snap = S.pAll.slice(), from = S.pAll.findIndex(p => p.id === fromId), to = S.pAll.findIndex(p => p.id === toId);
  if (from < 0 || to < 0) return;
  const item = S.pAll.splice(from, 1)[0]; S.pAll.splice(to, 0, item);
  S.pAll.forEach((p, i) => { p.urutan = i + 1; });
  syncPublic(); renderGtk();
  try { const r = await call('apiReorderGtk', S.token, S.pAll.map(p => p.id)); if (!r.success) throw new Error(r.message); S.ver = r.data.ver; }
  catch (e) { S.pAll = snap; syncPublic(); renderGtk(); toast(netMsg(e), 'error', 'Urutan dibatalkan'); }
}
async function deleteGtk(id) {
  const p = S.pAll.filter(x => x.id === id)[0]; if (!p) return;
  if (!(await confirmBox({ title: 'Hapus GTK?', text: 'Data “' + p.nama + '” akan dihapus dari direktori. Riwayat tamu tidak terpengaruh.', ok: 'Hapus', danger: true }))) return;
  const snap = S.pAll.slice(); S.pAll = S.pAll.filter(x => x.id !== id); syncPublic(); renderGtk();
  try { const r = await call('apiDeleteGtk', S.token, id); if (!r.success) throw new Error(r.message); S.ver = r.data.ver; toast('GTK dihapus.', 'success'); }
  catch (e) { S.pAll = snap; syncPublic(); renderGtk(); toast(netMsg(e), 'error', 'Gagal menghapus'); }
}
// ── Form GTK ──
const sw = (id, on) => { if (on !== undefined) $('#' + id).setAttribute('aria-checked', on ? 'true' : 'false'); return $('#' + id).getAttribute('aria-checked') === 'true'; };
function openGtkForm(id) {
  const p = id ? S.pAll.filter(x => x.id === id)[0] : null;
  S.gtkEdit = p ? p.id : null; S.gtkPhoto = null; S.gtkFotoCur = p ? (p.foto || '') : '';
  $('#gfTitle').textContent = p ? 'Ubah Data GTK' : 'Tambah GTK';
  $('#gf_nama').value = p ? p.nama : ''; $('#gf_nip').value = p ? (p.nip || '') : ''; $('#gf_jab').value = p ? p.jabatan : '';
  $('#gf_kel').value = p ? kelOf(p) : 'Guru Kelas'; gfJabList(); $('#gf_unit').value = p ? (p.unit || '') : ''; $('#gf_hp').value = p ? (p.hp || '') : ''; $('#gf_email').value = p ? (p.email || '') : '';
  $('#gf_tp').value = p ? p.tupoksi : ''; $('#gf_ur').value = p ? p.urutan : (S.pAll.reduce((m, x) => Math.max(m, x.urutan || 0), 0) + 1);
  sw('gf_tampil', p ? p.tampil !== false : true); sw('gf_aktif', p ? p.aktif !== false : true);
  ['gf_nama', 'gf_jab', 'gf_tp'].forEach(k => setErr(k, ''));
  gfPhotoUi(); gfPreview(); go('gtkform');
}
function gfPhotoUi() {
  const src = S.gtkPhoto ? S.gtkPhoto.preview : fotoSrc(S.gtkFotoCur), pv = $('#gfPv');
  pv.hidden = !src; pv.innerHTML = src ? '<img src="' + esc(src) + '" alt="Pratinjau foto" referrerpolicy="no-referrer">' : '';
  $('#gfDropIc').style.display = src ? 'none' : '';
  $('#gfCnt').textContent = $('#gf_tp').value.length;
}
function gfPreview() {
  $('#gfPrev').innerHTML = gtkCard({ nama: $('#gf_nama').value.trim() || 'Nama GTK', jabatan: $('#gf_jab').value.trim() || 'Jabatan', tupoksi: $('#gf_tp').value.trim() || 'Tugas pokok dan fungsi akan tampil di sini.', foto: S.gtkPhoto ? S.gtkPhoto.preview : S.gtkFotoCur }, false);
  $('#gfCnt').textContent = $('#gf_tp').value.length;
}
async function pickGtkPhoto(file) {
  if (!file) return;
  try { S.gtkPhoto = await resizeImage(file, 720, 900, 0.82); gfPhotoUi(); gfPreview(); }
  catch (e) { toast(e.message, 'error', 'Foto ditolak'); }
}
async function saveGtk(ev) {
  ev.preventDefault();
  const nama = $('#gf_nama').value.trim(), jab = $('#gf_jab').value.trim(), tp = $('#gf_tp').value.trim();
  setErr('gf_nama', nama ? '' : 'Nama lengkap wajib diisi.'); setErr('gf_jab', jab ? '' : 'Jabatan wajib diisi.'); setErr('gf_tp', tp ? '' : 'Tupoksi wajib diisi.');
  if (!nama || !jab || !tp) return;
  const obj = { id: S.gtkEdit || '', nama: nama, nip: $('#gf_nip').value.trim(), jabatan: jab, kelompok: $('#gf_kel').value, unit: $('#gf_unit').value.trim(), hp: $('#gf_hp').value.trim(), email: $('#gf_email').value.trim(),
    tupoksi: tp, urutan: Number($('#gf_ur').value) || 0, tampil: sw('gf_tampil'), aktif: sw('gf_aktif'), foto: S.gtkFotoCur };
  const photo = S.gtkPhoto ? { data: S.gtkPhoto.data, mime: S.gtkPhoto.mime, name: S.gtkPhoto.name } : null;
  const snap = JSON.stringify(S.pAll), tmpId = S.gtkEdit || uid();
  const local = { id: tmpId, nama: nama, jabatan: jab, kelompok: obj.kelompok, tupoksi: tp, foto: S.gtkPhoto ? S.gtkPhoto.preview : S.gtkFotoCur, urutan: obj.urutan || 999, tampil: obj.tampil, aktif: obj.aktif, hp: obj.hp, nip: obj.nip, unit: obj.unit, email: obj.email };
  const i = S.pAll.findIndex(p => p.id === tmpId);
  if (i >= 0) S.pAll[i] = local; else S.pAll.push(local);
  S.pAll.sort((a, b) => a.urutan - b.urutan);
  syncPublic(); go('gtk', { back: true });                                   // ← langsung kembali ke daftar
  try {
    const r = await call('apiSaveGtk', S.token, obj, photo);
    if (!r.success) throw new Error(r.message);
    const j = S.pAll.findIndex(p => p.id === tmpId); if (j >= 0) S.pAll[j] = r.data.item;
    S.pAll.sort((a, b) => a.urutan - b.urutan); S.ver = r.data.ver; syncPublic(); if (S.view === 'gtk') renderGtk();
    toast('Data GTK tersimpan.', 'success');
  } catch (e) { S.pAll = JSON.parse(snap); syncPublic(); if (S.view === 'gtk') renderGtk(); toast(netMsg(e), 'error', 'GTK gagal disimpan'); }
}

// ═════════════ KELOLA GALERI ═════════════
function renderGalAdm() {
  const box = $('#galAdm');
  if (!S.ready) { box.innerHTML = '<div class="card">' + skel(4) + '</div>'; return; }
  box.innerHTML = S.gAll.length ? '<div class="gal-adm">' + S.gAll.map(g => '<div class="gal-card"><div class="im">' + (g.foto ? '<img src="' + esc(fotoSrc(g.foto)) + '" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">' : ic('image')) + '</div><div class="bd"><span class="pill grp">' + esc(g.kategori) + '</span><b style="margin-top:8px">' + esc(g.judul) + '</b><small>' + ic('calendar', 'sm') + tgl(g.tanggal) + '</small></div>' +
    '<div class="ft"><button class="btn btn-sm" data-act="gal-edit" data-id="' + esc(g.id) + '">' + ic('edit', 'sm') + 'Edit</button><button class="btn btn-sm" style="color:var(--err)" data-act="gal-del" data-id="' + esc(g.id) + '">' + ic('trash', 'sm') + 'Hapus</button></div></div>').join('') + '</div>'
    : '<div class="card empty">' + ic('images') + '<b>Belum ada foto kegiatan</b>Klik “Tambah Foto” untuk mengunggah dokumentasi.</div>';
}
ENTER.galeriadm = renderGalAdm;
let galPhoto = null;
function galModal(id) {
  const g = id ? S.gAll.filter(x => x.id === id)[0] : null; galPhoto = null;
  const cats = ['Akademik', 'Kunjungan Dinas', 'Ekstrakurikuler', 'Lainnya'];
  openModal('<div class="modal-h"><h3>' + (g ? 'Ubah Foto Kegiatan' : 'Tambah Foto Kegiatan') + '</h3><button class="icon-btn sm" data-act="mclose" aria-label="Tutup">' + ic('x') + '</button></div>' +
    '<form id="galForm" novalidate><div class="field"><label for="gm_j">Judul Kegiatan <span class="req">*</span></label><input class="inp" id="gm_j" maxlength="140" value="' + esc(g ? g.judul : '') + '"></div>' +
    '<div class="fgrid mt"><div class="field"><label for="gm_k">Kategori</label><select class="inp" id="gm_k">' + cats.map(c => '<option' + (g && g.kategori === c ? ' selected' : '') + '>' + c + '</option>').join('') + '</select></div>' +
    '<div class="field"><label for="gm_t">Tanggal Kegiatan <span class="req">*</span></label><input class="inp" type="date" id="gm_t" value="' + esc(g ? g.tanggal : ymd(new Date())) + '"></div></div>' +
    '<div class="field mt"><label>Foto</label><div class="drop" id="gmDrop" tabindex="0" role="button"><div class="pv" id="gmPv" style="width:160px;aspect-ratio:16/10"' + (g && g.foto ? '' : ' hidden') + '>' + (g && g.foto ? '<img src="' + esc(fotoSrc(g.foto)) + '" alt="" referrerpolicy="no-referrer">' : '') + '</div>' + ic('upload', 'lg') + '<p>Pilih file JPG atau PNG</p><p class="fhelp">Otomatis diperkecil agar cepat dimuat.</p></div><input type="file" id="gmFile" accept="image/jpeg,image/png,image/webp" hidden></div>' +
    '<div class="err-box mt" id="gmErr" hidden></div><div class="modal-f"><button type="button" class="btn" data-act="mclose">Batal</button><button class="btn btn-pri" type="submit">Simpan Foto</button></div></form>', 'wide');
  $('#gmDrop').onclick = () => $('#gmFile').click();
  $('#gmFile').onchange = async e => { try { galPhoto = await resizeImage(e.target.files[0], 1280, 960, 0.8); const pv = $('#gmPv'); pv.hidden = false; pv.innerHTML = '<img src="' + galPhoto.preview + '" alt="">'; } catch (er) { toast(er.message, 'error'); } };
  $('#galForm').onsubmit = async ev => {
    ev.preventDefault();
    const j = $('#gm_j').value.trim(), t = $('#gm_t').value, eb = $('#gmErr');
    if (!j || !t) { eb.textContent = 'Judul dan tanggal kegiatan wajib diisi.'; eb.hidden = false; return; }
    const obj = { id: g ? g.id : '', judul: j, kategori: $('#gm_k').value, tanggal: t, foto: g ? g.foto : '' };
    const photo = galPhoto ? { data: galPhoto.data, mime: galPhoto.mime, name: galPhoto.name } : null;
    const snap = JSON.stringify(S.gAll), tmp = g ? g.id : uid();
    const local = { id: tmp, judul: j, kategori: obj.kategori, tanggal: t, foto: galPhoto ? galPhoto.preview : obj.foto };
    const i = S.gAll.findIndex(x => x.id === tmp); if (i >= 0) S.gAll[i] = local; else S.gAll.push(local);
    syncPublic(); closeModal(); renderGalAdm();
    try { const r = await call('apiSaveGaleri', S.token, obj, photo); if (!r.success) throw new Error(r.message); const k = S.gAll.findIndex(x => x.id === tmp); if (k >= 0) S.gAll[k] = r.data.item; S.ver = r.data.ver; syncPublic(); renderGalAdm(); toast('Foto kegiatan tersimpan.', 'success'); }
    catch (er) { S.gAll = JSON.parse(snap); syncPublic(); renderGalAdm(); toast(netMsg(er), 'error', 'Foto gagal disimpan'); }
  };
}
async function deleteGaleri(id) {
  const g = S.gAll.filter(x => x.id === id)[0]; if (!g) return;
  if (!(await confirmBox({ title: 'Hapus Foto?', text: 'Foto “' + g.judul + '” akan dihapus dari galeri. Tindakan ini tidak dapat dibatalkan.', ok: 'Hapus Permanen', danger: true }))) return;
  const snap = S.gAll.slice(); S.gAll = S.gAll.filter(x => x.id !== id); syncPublic(); renderGalAdm();
  try { const r = await call('apiDeleteGaleri', S.token, id); if (!r.success) throw new Error(r.message); S.ver = r.data.ver; toast('Foto dihapus.', 'success'); }
  catch (e) { S.gAll = snap; syncPublic(); renderGalAdm(); toast(netMsg(e), 'error', 'Gagal menghapus'); }
}

// ═════════════ KELOLA PENGGUNA ═════════════
function renderUsers() {
  const box = $('#usrBox');
  if (!S.ready) { box.innerHTML = skel(5); return; }
  const q = ($('#u_q').value || '').toLowerCase().trim(), ro = $('#u_role').value, st = $('#u_st').value;
  const list = S.users.filter(u => (!ro || u.peran === ro) && (!st || (u.aktif ? '1' : '0') === st) && (!q || (u.nama + ' ' + u.username).toLowerCase().indexOf(q) >= 0));
  box.innerHTML = list.length ? '<div class="tbl-wrap"><table class="tbl stack"><thead><tr><th>Nama</th><th>Username</th><th>Peran</th><th>Terakhir Masuk</th><th>Status</th><th class="act">Aksi</th></tr></thead><tbody>' +
    list.map(u => '<tr><td data-l="Nama"><div class="row">' + avatar(u.nama) + '<span class="t1">' + esc(u.nama) + '</span></div></td><td data-l="Username" class="muted">@' + esc(u.username) + '</td><td data-l="Peran"><span class="pill role">' + esc(ROLE_LABEL[u.peran] || u.peran) + '</span></td><td data-l="Masuk" class="muted">' + esc(u.terakhirLogin || '-') + '</td>' +
      '<td data-l="Status"><button class="switch" role="switch" aria-checked="' + u.aktif + '" data-act="usr-toggle" data-id="' + esc(u.id) + '" aria-label="Status aktif"></button></td>' +
      '<td class="act"><div class="acts"><button class="icon-btn sm" data-act="usr-edit" data-id="' + esc(u.id) + '" aria-label="Ubah">' + ic('edit', 'sm') + '</button><button class="icon-btn sm" data-act="usr-pw" data-id="' + esc(u.id) + '" aria-label="Reset password">' + ic('key', 'sm') + '</button></div></td></tr>').join('') + '</tbody></table></div><div class="tbl-foot"><span>Menampilkan ' + list.length + ' dari ' + S.users.length + ' pengguna</span></div>'
    : '<div class="empty">' + ic('users') + '<b>Tidak ada pengguna</b></div>';
}
ENTER.pengguna = renderUsers;
function userModal(id) {
  const u = id ? S.users.filter(x => x.id === id)[0] : null;
  openModal('<div class="modal-h"><h3>' + (u ? 'Ubah Pengguna' : 'Tambah Pengguna Baru') + '</h3><button class="icon-btn sm" data-act="mclose" aria-label="Tutup">' + ic('x') + '</button></div>' +
    '<form id="usrForm" novalidate><div class="field"><label for="um_n">Nama Lengkap <span class="req">*</span></label><input class="inp" id="um_n" maxlength="100" value="' + esc(u ? u.nama : '') + '"></div>' +
    '<div class="fgrid mt"><div class="field"><label for="um_u">Username <span class="req">*</span></label><input class="inp" id="um_u" maxlength="30" autocapitalize="none" value="' + esc(u ? u.username : '') + '"></div>' +
    '<div class="field"><label for="um_r">Peran <span class="req">*</span></label><select class="inp" id="um_r">' + ['admin', 'piket', 'kepsek', 'guru'].map(r => '<option value="' + r + '"' + (u && u.peran === r ? ' selected' : '') + '>' + ROLE_LABEL[r] + '</option>').join('') + '</select></div></div>' +
    '<div class="field mt"><label for="um_p">Tautkan ke GTK (agar “Tamu Saya” terisi)</label><select class="inp" id="um_p"><option value="">— Tidak ditautkan —</option>' + S.pAll.map(p => '<option value="' + esc(p.id) + '"' + (u && u.personelId === p.id ? ' selected' : '') + '>' + esc(p.nama) + ' — ' + esc(p.jabatan) + '</option>').join('') + '</select></div>' +
    '<div class="field mt"><label for="um_w">' + (u ? 'Password baru (kosongkan jika tidak diubah)' : 'Password awal (min. 8 karakter) <span class="req">*</span>') + '</label><input class="inp" id="um_w" type="password" autocomplete="new-password"></div>' +
    '<div class="err-box mt" id="umErr" hidden></div><div class="modal-f"><button type="button" class="btn" data-act="mclose">Batal</button><button class="btn btn-pri" type="submit">Simpan Pengguna</button></div></form>');
  $('#usrForm').onsubmit = async ev => {
    ev.preventDefault();
    const eb = $('#umErr'); eb.hidden = true;
    const obj = { id: u ? u.id : '', nama: $('#um_n').value.trim(), username: $('#um_u').value.trim().toLowerCase(), peran: $('#um_r').value, personelId: $('#um_p').value, password: $('#um_w').value, aktif: u ? u.aktif : true };
    if (!obj.nama || !obj.username) { eb.textContent = 'Nama dan username wajib diisi.'; eb.hidden = false; return; }
    const btn = $('#usrForm .btn-pri'); btn.disabled = true; btn.innerHTML = '<span class="spin"></span> Menyimpan…';
    try {
      const r = await call('apiSaveUser', S.token, obj);
      if (!r.success) { eb.textContent = r.message; eb.hidden = false; return; }
      const i = S.users.findIndex(x => x.id === r.data.item.id); if (i >= 0) S.users[i] = r.data.item; else S.users.push(r.data.item);
      S.ver = r.data.ver; closeModal(); renderUsers(); toast('Pengguna tersimpan.', 'success');
    } catch (e) { eb.textContent = netMsg(e); eb.hidden = false; }
    finally { btn.disabled = false; btn.textContent = 'Simpan Pengguna'; }
  };
}
function resetPwModal(id) {
  const u = S.users.filter(x => x.id === id)[0]; if (!u) return;
  openModal('<div class="modal-h"><h3>Reset Password</h3><button class="icon-btn sm" data-act="mclose" aria-label="Tutup">' + ic('x') + '</button></div><p class="sub">Atur password baru untuk <b>' + esc(u.nama) + '</b>.</p>' +
    '<form id="rpForm" novalidate><div class="field mt"><label for="rp_w">Password baru (min. 8 karakter)</label><input class="inp" id="rp_w" type="text" autocomplete="off"></div><div class="err-box mt" id="rpErr" hidden></div>' +
    '<div class="modal-f"><button type="button" class="btn" data-act="mclose">Batal</button><button class="btn btn-pri" type="submit">Reset Password</button></div></form>');
  $('#rpForm').onsubmit = async ev => {
    ev.preventDefault(); const w = $('#rp_w').value, eb = $('#rpErr');
    if (w.length < 8) { eb.textContent = 'Password minimal 8 karakter.'; eb.hidden = false; return; }
    const btn = $('#rpForm .btn-pri'); btn.disabled = true;
    try { const r = await call('apiResetPassword', S.token, id, w); if (r.success) { S.ver = r.data.ver; closeModal(); toast('Password berhasil direset.', 'success'); } else { eb.textContent = r.message; eb.hidden = false; } }
    catch (e) { eb.textContent = netMsg(e); eb.hidden = false; } finally { btn.disabled = false; }
  };
}
async function toggleUser(id) {
  const u = S.users.filter(x => x.id === id)[0]; if (!u) return;
  const cur = u.aktif; u.aktif = !cur; renderUsers();
  try { const r = await call('apiSetUserActive', S.token, id, !cur); if (!r.success) throw new Error(r.message); S.ver = r.data.ver; }
  catch (e) { u.aktif = cur; renderUsers(); toast(netMsg(e), 'error', 'Perubahan dibatalkan'); }
}

// ═════════════ PENGATURAN ═════════════
const TABKEYS = {
  profil: ['namaSekolah', 'namaLengkap', 'npsn', 'kepsek', 'nipKepsek', 'alamat', 'urlAplikasi', 'unitLayanan'],
  kategori: ['kategoriTamu'], tujuan: ['tujuanUmum'],
  kontak: ['kontak', 'pengaduan', 'facebook', 'instagram', 'youtube', 'notifEmail'],
  kop: ['kopBaris1', 'kopBaris2', 'kopBaris3'],
  layar: ['layarTunggu', 'layarTungguAwal', 'layarTungguDetik', 'slideDetik']
};
function inp(k, label, o) {
  o = o || {}; const v = S.setDraft[k] || '';
  return '<div class="field' + (o.full ? ' full' : '') + '"><label for="s_' + k + '">' + label + (o.req ? ' <span class="req">*</span>' : '') + '</label>' +
    (o.area ? '<textarea class="inp" id="s_' + k + '" data-k="' + k + '" maxlength="300" style="min-height:90px">' + esc(v) + '</textarea>' : '<input class="inp" id="s_' + k + '"' + (o.num ? ' type="number" inputmode="numeric" min="' + o.num[0] + '" max="' + o.num[1] + '"' : '') + ' data-k="' + k + '" maxlength="300" value="' + esc(v) + '"' + (o.ph ? ' placeholder="' + esc(o.ph) + '"' : '') + '>') +
    (o.help ? '<span class="fhelp">' + o.help + '</span>' : '') + '</div>';
}
function chipEditor(list, title, sub) {
  const arr = S.setDraft[list] || [];
  return '<h3 style="font-size:20px">' + title + '</h3><p class="sub" style="margin:4px 0 14px">' + sub + '</p><div class="chips">' + arr.map((c, i) => '<span class="chip">' + esc(c) + '<button class="x" data-act="chip-del" data-list="' + list + '" data-i="' + i + '" aria-label="Hapus ' + esc(c) + '">' + ic('x', 'sm') + '</button></span>').join('') + '</div>' +
    '<div class="add-row"><input class="inp" id="chipIn" maxlength="80" placeholder="Tambah item baru…" data-list="' + list + '"><button class="btn" data-act="chip-add" data-list="' + list + '">' + ic('plus') + 'Tambah</button></div>';
}
function renderSettings() {
  const box = $('#setBody');
  if (!S.ready || !S.pcfg) { box.innerHTML = skel(5); return; }
  if (!S.setDraft) S.setDraft = JSON.parse(JSON.stringify(S.pcfg));
  $$('#setTabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === S.setTab));
  let h = '';
  if (S.setTab === 'profil') h = '<h3 style="font-size:20px">Identitas &amp; Profil Sekolah</h3><p class="sub" style="margin:4px 0 18px">Informasi ini tampil pada portal publik.</p><div class="fgrid">' + inp('namaSekolah', 'Nama Sekolah', { req: 1 }) + inp('namaLengkap', 'Nama Aplikasi', { req: 1 }) + inp('npsn', 'NPSN') + inp('kepsek', 'Nama Kepala Sekolah') + inp('nipKepsek', 'NIP Kepala Sekolah') + inp('urlAplikasi', 'URL Aplikasi (untuk QR code)', { ph: 'Kosongkan = otomatis', help: 'Jika dipasang di Blogger, isi dengan alamat halaman Blogger.' }) + inp('alamat', 'Alamat Lengkap', { full: 1, area: 1 }) + '</div><hr style="border:0;border-top:1px solid var(--bd);margin:26px 0">' + chipEditor('unitLayanan', 'Unit Layanan &amp; Loket Aktif', 'Unit yang dapat dipilih tamu sebagai tujuan kunjungan.');
  else if (S.setTab === 'kategori') h = chipEditor('kategoriTamu', 'Kategori Tamu', 'Daftar kategori pengunjung pada formulir buku tamu. Item terakhir dipakai sebagai kategori cadangan.');
  else if (S.setTab === 'tujuan') h = chipEditor('tujuanUmum', 'Tujuan Umum Kunjungan', 'Pilihan cepat keperluan agar tamu mengisi lebih singkat.');
  else if (S.setTab === 'kontak') h = '<h3 style="font-size:20px">Kontak &amp; Media Sosial</h3><p class="sub" style="margin:4px 0 18px">Tampil pada bagian bawah (footer) portal publik.</p><div class="fgrid">' + inp('kontak', 'Contact Center') + inp('pengaduan', 'No. Pengaduan') + inp('facebook', 'Tautan Facebook', { ph: 'https://facebook.com/…' }) + inp('instagram', 'Tautan Instagram', { ph: 'https://instagram.com/…' }) + inp('youtube', 'Tautan YouTube', { ph: 'https://youtube.com/…' }) + '</div>' +
    '<div class="tgl" style="margin-top:12px"><div><b>Notifikasi email ke GTK</b><span class="d">Kirim email ke GTK (jika alamat email diisi) saat ada tamu yang menuju mereka.</span></div><button class="switch" role="switch" aria-checked="' + (S.setDraft.notifEmail === 'Ya') + '" data-act="setsw" aria-label="Notifikasi email"></button></div>';
  else if (S.setTab === 'layar') h = '<h3 style="font-size:20px">Layar Tunggu (Tayangan Foto Otomatis)</h3><p class="sub" style="margin:4px 0 18px">Di komputer/PC/laptop, seluruh foto Jajaran Organisasi &amp; GTK dan Galeri Kegiatan tampil otomatis layar penuh sebelum layar disentuh, dan tampil lagi saat layar dibiarkan diam. Tidak aktif di ponsel/tablet dan di panel petugas.</p>' +
    '<div class="tgl"><div><b>Aktifkan layar tunggu</b><span class="d">Tayangan foto otomatis di komputer/PC/laptop.</span></div><button class="switch" role="switch" aria-checked="' + (S.setDraft.layarTunggu !== 'Tidak') + '" data-act="setsw" data-k="layarTunggu" aria-label="Aktifkan layar tunggu"></button></div>' +
    '<div class="fgrid mt">' + inp('layarTungguAwal', 'Mulai setelah halaman dibuka (detik)', { num: [3, 120], help: 'Jika layar belum disentuh. 3–120.' }) + inp('layarTungguDetik', 'Tayang lagi setelah layar diam (detik)', { num: [10, 900], help: 'Setelah ada yang menyentuh lalu pergi. 10–900.' }) + inp('slideDetik', 'Lama tiap foto (detik)', { num: [3, 30], help: '3–30.' }) + '</div>' +
    '<div class="row wrap mt2"><button class="btn" data-act="att-preview">' + ic('images') + 'Coba Tayangan Sekarang</button><span class="fhelp">Pratinjau memakai pengaturan yang sedang tersimpan.</span></div>';
  else h = '<h3 style="font-size:20px">Kop Laporan</h3><p class="sub" style="margin:4px 0 18px">Dipakai pada laporan PDF bulanan.</p><div class="fgrid">' + inp('kopBaris1', 'Baris 1 (instansi induk)', { full: 1 }) + inp('kopBaris2', 'Baris 2 (dinas)', { full: 1 }) + inp('kopBaris3', 'Baris 3 (nama sekolah)', { full: 1 }) + '</div>' +
    '<div class="kop-prev mt2"><div class="l1">' + esc(S.setDraft.kopBaris1) + '</div><div class="l2">' + esc(S.setDraft.kopBaris2) + '</div><div class="l3">' + esc(S.setDraft.kopBaris3) + '</div><div class="l4">' + esc(S.setDraft.alamat || 'Alamat sekolah') + (S.setDraft.npsn ? ' · NPSN ' + esc(S.setDraft.npsn) : '') + '</div></div>';
  box.innerHTML = h + '<div class="modal-f" style="margin-top:26px"><button class="btn" data-act="set-reset">Batalkan Perubahan</button><button class="btn btn-pri" data-act="set-save">Simpan Pengaturan</button></div>';
}
ENTER.pengaturan = () => { S.setDraft = null; renderSettings(); };
async function saveSettings() {
  const keys = TABKEYS[S.setTab], patch = {};
  keys.forEach(k => { patch[k] = S.setDraft[k]; });
  if (patch.namaSekolah !== undefined && !String(patch.namaSekolah).trim()) { toast('Nama sekolah wajib diisi.', 'warning'); return; }
  const snap = JSON.stringify(S.pcfg);
  keys.forEach(k => { S.pcfg[k] = patch[k]; }); S.cfg = pubFromFull(S.pcfg); renderBrand(); renderKategori(); renderTujuanList();
  try {
    const r = await call('apiSaveSettings', S.token, patch);
    if (!r.success) throw new Error(r.message);
    S.pcfg = r.data.cfg; S.cfg = pubFromFull(S.pcfg); S.ver = r.data.ver; renderBrand(); renderKategori(); toast('Pengaturan tersimpan.', 'success');
  } catch (e) { S.pcfg = JSON.parse(snap); S.setDraft = JSON.parse(snap); S.cfg = pubFromFull(S.pcfg); renderBrand(); renderKategori(); renderSettings(); toast(netMsg(e), 'error', 'Pengaturan gagal disimpan'); }
}

// ═════════════ POLLING (adaptif & hemat kuota) ═════════════
// Dasar 30 dtk; bila tidak ada perubahan/aktivitas, interval melonggar bertahap hingga 3 menit.
// Satu poll hanya membaca CacheService di server (tanpa menyentuh Spreadsheet).
let pollMs = 30000, pollT = null;
async function poll() {
  if (!S.user || !S.ready || S.polling || document.hidden) return false;
  S.polling = true;
  try {
    const r = await api('apiPoll', S.token, S.ver);
    if (r && r.success === false && r.code === 'SESSION') { forceLogout(r.message); return false; }
    if (r && r.success && r.data.changed) {
      const p = await api('apiPanel', S.token);
      if (p && p.success && !S.pending) { loadPanel(p.data); updateBell(); if ($('#mh').hidden) renderCurrent(); return true; }   // jangan menimpa perubahan yang sedang disimpan
    }
  } catch (e) { /* diam: coba lagi di putaran berikutnya */ }
  finally { S.polling = false; }
  return false;
}
function schedulePoll() {
  clearTimeout(pollT);
  pollT = setTimeout(async () => { const ch = await poll(); pollMs = ch ? 30000 : Math.min(Math.round(pollMs * 1.5), 180000); schedulePoll(); }, pollMs);
}
