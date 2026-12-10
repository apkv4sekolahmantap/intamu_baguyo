'use strict';
/* ============================================================
   KLIEN REST → Google Apps Script (GAS-PRO-API)
   - POST memakai Content-Type text/plain (tanpa preflight CORS)
   - Timeout 30 dtk, percobaan ulang otomatis untuk permintaan baca (aman diulang)
   - Respons non-JSON (halaman galat GAS) diterjemahkan ke pesan yang ramah
   ============================================================ */
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function withRetry(fn, times) {
  for (let i = 0; ; i++) {
    try { return await fn(); } catch (e) { if (i >= times) throw e; await sleep(400 * (i + 1)); }
  }
}
const API = {
  _base() {
    if (!CONFIG.GAS_URL || /ISI_DENGAN/.test(CONFIG.GAS_URL)) throw new Error('Alamat backend (GAS_URL) belum diisi di js/config.js.');
    return CONFIG.GAS_URL;
  },
  async _req(url, opt) {
    const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 30000);
    try {
      const res = await fetch(url, Object.assign({ signal: ctl.signal, credentials: 'omit' }, opt));
      const txt = await res.text();
      try { return JSON.parse(txt); } catch (e) { throw new Error('Server sedang sibuk. Coba lagi sebentar.'); }
    } catch (e) {
      if (e.name === 'AbortError') throw new Error('Server terlalu lama merespons. Periksa koneksi lalu coba lagi.');
      throw e;
    } finally { clearTimeout(t); }
  },
  get(action, params) {
    const q = Object.keys(params || {}).filter(k => params[k]).map(k => '&' + k + '=' + encodeURIComponent(params[k])).join('');
    return this._req(this._base() + '?action=' + encodeURIComponent(action) + q);
  },
  post(action, args) {
    return this._req(this._base(), { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action: action, args: args || [] }) });
  }
};
const READ_ACTIONS = ['apiPanel', 'apiPoll', 'apiResume'];
/** api('apiNama', ...args) → Promise<{success,data,message,code}> */
function api(fn) {
  const args = Array.prototype.slice.call(arguments, 1);
  return withRetry(() => API.post(fn, args), READ_ACTIONS.indexOf(fn) >= 0 ? 2 : 0);
}
/** Panggilan terautentikasi. Menghitung penulisan yang masih berjalan (S.pending) agar penyegaran
 *  data dari server tidak menimpa perubahan optimistic yang belum selesai disimpan. */
async function call(fn) {
  const write = READ_ACTIONS.indexOf(fn) < 0;
  if (write) S.pending = (S.pending || 0) + 1;
  try {
    const r = await api.apply(null, arguments);
    if (r && r.success === false && r.code === 'SESSION') forceLogout(r.message);
    return r;
  } finally { if (write) S.pending--; }
}
const netMsg = e => (e && e.message && !/NetworkError|Failed to fetch|Load failed/i.test(e.message)) ? e.message : 'Koneksi bermasalah. Periksa internet Anda.';
