# Buku Tamu Cerdas SDN 047 — Panduan Instalasi (Frontend GitHub Pages + Backend Google Apps Script)

Arsitektur: **frontend statis** (GitHub Pages) berbicara lewat `fetch()` ke **Google Apps Script** yang bertindak sebagai REST API JSON. Tidak ada iframe, tidak ada `google.script.run`.

```
Browser ──► https://USERNAME.github.io/NAMA-REPO/   (index.html, css/, js/)
   │
   └──► fetch ──► https://script.google.com/macros/s/XXXX/exec   (Kode.gs + Setup.gs)
                         └─► Google Sheets (database) · Drive (foto, PDF, cadangan)
```

Anda akan memegang 2 hal: **berkas backend** (3 berkas, disalin-tempel ke editor Apps Script) dan **folder frontend** `buku-tamu-sdn047` (dari ZIP).

---

## BAGIAN A — BACKEND (Google Apps Script) · ±10 menit

### A1. Buat proyek
1. Buka https://script.google.com → **Proyek baru** → beri nama `Buku Tamu Cerdas SDN 047`.
2. **Project Settings** (ikon roda gigi) → centang **Show "appsscript.json" manifest file in editor**.
3. Buka `appsscript.json` di editor → ganti seluruh isinya dengan berkas `appsscript.json` dari paket ini (zona waktu WITA + akses publik).

### A2. Tempel kode
1. Ganti nama `Code.gs` menjadi **`Kode`** → tempel seluruh isi `Kode.gs`.
2. Klik **+** → **Script** → beri nama **`Setup`** → tempel seluruh isi `Setup.gs`.
3. Pastikan **tidak ada** berkas HTML (`Index`, `Stylesheet`, `JavaScript`) di proyek. Jika sebelumnya memakai versi lama (satu proyek dengan HTML), hapus ketiganya.

### A3. Jalankan setup (SEKALI)
1. Dropdown fungsi → pilih **`setupAppEnvironment`** → ▶ **Run** → setujui izin (Drive, Sheets, Gmail untuk notifikasi).
2. Buka **Execution log**. Anda akan melihat:
   - `🔐 Rahasia baru: TOKEN_SECRET, PASSWORD_PEPPER (tersimpan di Script Properties)`
   - `🔑 Password awal: xxxxxxxxxxxx` ← **CATAT SEKARANG**. Hanya muncul sekali. Username: `admin`. Anda akan diminta menggantinya saat login pertama.
3. Cek Google Drive: folder **Buku Tamu SDN 047** (berisi Foto GTK, Galeri Kegiatan, Laporan PDF, Cadangan) dan spreadsheet **DB_Buku_Tamu_SDN_047**.
4. Aman dijalankan ulang: rahasia dan data yang sudah ada **tidak ditimpa**.

> **Lupa password admin?** Jalankan `resetAdminPassword()` → password baru acak tampil di log.
> **Ingin akun contoh** (piket, kepsek, guru)? Jalankan `buatAkunContoh()` → password acak tampil di log. Atau buat lewat menu Kelola Pengguna.

### A4. (Disarankan) Pasang pemicu pemeliharaan
Jalankan **`installMaintenanceTriggers`** sekali: cache dipanaskan tiap 10 menit (±72 detik kuota/hari) dan cadangan spreadsheet tiap Minggu dini hari (8 cadangan terakhir disimpan).

### A5. Deploy sebagai Web App
1. **Deploy → New deployment → ⚙ Web app**
2. **Execute as: Me** · **Who has access: Anyone** → **Deploy**
3. Salin **URL yang berakhiran `/exec`**.
4. Uji cepat: tempel URL + `?action=boot` di browser → harus tampil JSON `{"success":true,...}`.

> Setiap kali kode backend diubah: **Deploy → Manage deployments → ✏ Edit → Version: New version → Deploy**. URL tidak berubah.

---

## BAGIAN B — FRONTEND (GitHub Pages)

### B1. Hubungkan frontend ke backend
Ekstrak ZIP `buku-tamu-sdn047-frontend.zip`. Anda mendapat folder **`buku-tamu-sdn047`**. Buka `buku-tamu-sdn047/js/config.js` dengan Notepad dan ganti:

```js
GAS_URL: 'https://script.google.com/macros/s/ISI_DENGAN_URL_EXEC_ANDA/exec',
```
dengan URL `/exec` dari A5. Simpan. *(URL ini publik; tidak ada kunci rahasia di frontend.)*

### B2. Siapkan Git & GitHub (sekali saja)
1. Pasang Git: https://git-scm.com/download/win (Windows, pengaturan default). Mac: ketik `git --version` di Terminal. Cek: `git --version`.
2. Daftar di https://github.com (username Anda jadi bagian alamat situs: `username.github.io`).
3. Identitas Git (sekali per komputer):
   ```bash
   git config --global user.name "Nama Anda"
   git config --global user.email "email-akun-github@contoh.com"
   ```
4. Buat repository: github.com → **+** → **New repository** → nama mis. `buku-tamu-sdn047` → **Public** → **JANGAN** centang README/.gitignore/license → **Create repository**.

### B3. Masuk ke folder yang BENAR — langkah paling sering salah
Folder kerja = **`buku-tamu-sdn047`** (hasil ekstraksi ZIP). **Inilah folder tempat `git init` dijalankan.** Bukan folder di atasnya, bukan subfolder di dalamnya.

Windows: buka folder itu di File Explorer → klik address bar → ketik `powershell` → Enter.

Verifikasi (WAJIB sebelum `git init`):
```powershell
dir
```
Harus terlihat **`index.html`**, folder **`css`** dan **`js`**, serta `sw.js` di daftar teratas. Jika yang terlihat hanya folder lain (mis. `buku-tamu-sdn047`), Anda satu level terlalu tinggi → `cd buku-tamu-sdn047` dulu.

### B4. Push pertama
Jalankan satu per satu:
```bash
git init
git add .
git commit -m "Upload pertama"
git branch -M main
git remote add origin https://github.com/USERNAME/NAMA-REPO.git
git push -u origin main
```
- `git add .` — ada **titik** di akhir.
- Saat diminta **Password**, tempel **Personal Access Token** (bukan password akun). Layar terlihat kosong saat paste: itu normal. Buat token di https://github.com/settings/tokens → *Generate new token (classic)* → centang **repo** → salin `ghp_...` (hanya tampil sekali).
- Alternatif tanpa token: **GitHub Desktop** (https://desktop.github.com) → Add Local Repository → Publish.
- Jangan upload lewat tombol "Upload files" di web GitHub — struktur folder `css/` dan `js/` akan rusak.

### B5. Aktifkan GitHub Pages
Repo → **Settings → Pages** → Source: **Deploy from a branch** → Branch **main** · **/ (root)** → **Save** → tunggu 1–2 menit → centang **Enforce HTTPS**. Situs: `https://USERNAME.github.io/NAMA-REPO/`

### B6. Update di kemudian hari
Dari folder `buku-tamu-sdn047`:
```bash
git add .
git commit -m "Deskripsi perubahan"
git push
```
Jika tampil versi lama: **Ctrl+Shift+R**. (Service worker memuat aset dari cache lalu memperbaruinya; versi baru terlihat pada muat ulang berikutnya.)

---

## BAGIAN C — UJI SETELAH PASANG
1. Buka situs → halaman pertama penuh; **Organisasi** menampilkan kartu GTK.
2. Isi **Buku Tamu** sebagai tamu → konfirmasi muncul seketika, kode `TM-…` menyusul.
3. **Login Petugas** → `admin` + password dari log → diminta ganti password → Dashboard.
4. Kelola GTK → tambah anggota + unggah foto → cek di halaman Organisasi.
5. Buka DevTools (F12) → tab **Network**: tidak ada galat CORS. Jika ada → pastikan Deploy: *Execute as Me*, *Anyone*, dan URL di `config.js` berakhiran `/exec`.

---

## BAGIAN D — KEAMANAN (Script Properties)
| Rahasia | Fungsi | Dibuat | Catatan |
|---|---|---|---|
| `TOKEN_SECRET` | menandatangani token login (HMAC-SHA256) | otomatis saat setup | `rotateTokenSecret()` → semua orang harus login ulang |
| `PASSWORD_PEPPER` | pengaman tambahan hash password | otomatis saat setup | **Jangan diubah/dihapus** — password lama tidak akan valid |
| `SS_ID`, `*_FOLDER` | ID spreadsheet & folder Drive | otomatis | bukan rahasia, tapi tidak ditaruh di kode |

- Tidak ada rahasia di kode, Sheet, log, maupun frontend. Lihat: Project Settings → **Script Properties**.
- Token login berlaku 6 jam, dicabut saat logout, dan gugur seketika bila akun diubah/dinonaktifkan/password diganti.
- Password: HMAC-SHA256 + garam per pengguna + pepper; minimal 8 karakter; password awal wajib diganti; 5× gagal → dikunci 10 menit.
- Hanya fungsi dalam daftar putih (`ROUTES`) yang bisa dipanggil dari luar. Peran diperiksa di server pada setiap aksi.
- **Keterbatasan:** alamat API itu publik, dan GAS tidak bisa membatasi asal (origin) pemanggil. Perlindungan datanya ada pada token, peran, dan pembatasan frekuensi — bukan pada merahasiakan URL.

## BAGIAN E — MIGRASI & CADANGAN DATABASE
| Fungsi | Kegunaan |
|---|---|
| `migrateDatabase(true)` | **Simulasi**: laporan perubahan skema tanpa mengubah apa pun |
| `migrateDatabase()` | Jalankan migrasi (idempoten, berversi, **cadangan otomatis dulu**) |
| `verifySchema()` | Periksa struktur sheet sesuai skema (baca-saja) |
| `backupNow()` | Salin spreadsheet ke folder `Cadangan` (8 terakhir disimpan) |

**Memperbarui dari versi lama (satu proyek dengan HTML):** tempel `Kode.gs` + `Setup.gs` baru → hapus berkas HTML lama → jalankan `setupAppEnvironment()` (mendeteksi instalasi lama, membuat cadangan, menambah kolom baru di ujung sheet, memetakan kelompok "Guru" → "Guru Kelas") → Deploy versi baru. Hash password lama otomatis ditingkatkan saat pemiliknya login. Sesi login lama berakhir; semua orang login ulang.

Aturan emas: ubah struktur hanya lewat `migrateDatabase()`, jangan menggeser/menghapus kolom di Sheet secara manual. Menambah kolom baru di ujung aman.

## BAGIAN F — PERFORMA & KUOTA
- **Kunjungan pertama:** data publik mulai diunduh dari `<head>` (tumpang tindih dengan pemuatan CSS/JS); kerangka (skeleton) tampil sementara.
- **Kunjungan berikutnya:** halaman, direktori GTK, dan pengaturan tampil **instan dari cache lokal**; versi baru diambil di latar belakang (balasan beberapa byte bila tidak berubah).
- **Panel:** satu panggilan saat login memuat semua data; filter, pencarian, grafik, dan pindah menu dihitung di browser (0 panggilan server). Muat ulang halaman panel tampil dari snapshot tab sementara data baru menyusul.
- **Aksi tulis** (simpan tamu, ubah status, urutan GTK, pengaturan): tampil seketika, server menyusul, otomatis dibatalkan bila gagal. Formulir tamu yang gagal karena offline tersimpan di perangkat dan terkirim otomatis.
- **Polling:** 30 detik saat aktif, melonggar sampai 3 menit saat sepi; hanya membaca cache server. Perkiraan: ≈0,2 dtk eksekusi/poll.
- **Server:** tabel di-cache berkeping, versi cache menandai perubahan, baca/tulis massal, `LockService` hanya saat menulis.
- **Kuota GAS (akun Google gratis):** total waktu eksekusi harian sekitar 90 menit; Workspace lebih longgar. Pemakaian normal sekolah dasar jauh di bawah batas.
- **Cold start:** setelah lama tidak dipakai, panggilan pertama ke GAS bisa 1–3 detik. Inilah alasan UI memakai cache dan optimistic update.

## BAGIAN G — TROUBLESHOOTING
| Gejala | Penyebab & solusi |
|---|---|
| Banner "Backend belum tersambung" | `GAS_URL` di `js/config.js` belum diisi → isi, `git add . && git commit -m "config" && git push` |
| Galat CORS / data tidak muncul | Deploy harus *Execute as Me* + *Anyone*; URL harus berakhiran `/exec`; deploy ulang sebagai versi baru |
| `Konfigurasi rahasia "..." belum ada` | `setupAppEnvironment()` belum dijalankan |
| Situs 404 di GitHub Pages | Folder yang di-push salah (kurang/lebih satu level) → lihat B3; atau Settings→Pages belum main /(root) |
| Situs tanpa gaya (teks polos) | Folder `css/` & `js/` tidak ikut → push ulang dari folder yang benar |
| `Password authentication is not supported` | Pakai Personal Access Token (B4) |
| `remote origin already exists` | Lewati, lanjut `git push` |
| Foto GTK tidak tampil | Foto di Drive harus "Anyone with the link" (otomatis); tunggu beberapa detik setelah unggah |
| "Terlalu banyak percobaan gagal" | Tunggu 10 menit |
| Versi lama masih tampil | Ctrl+Shift+R |

## BAGIAN H — KUPU-KUPU & LAYAR TUNGGU (tayangan foto otomatis)

**Kupu-kupu pengikut mouse** — aktif otomatis di komputer/PC/laptop yang memakai mouse. Terbang mengejar kursor dengan sedikit tertinggal, melayang saat kursor diam, dan sayapnya mengepak lebih cepat saat melaju. Tidak muncul di layar sentuh, dan tidak menghalangi klik. Pengunjung dapat mematikannya lewat tombol **"Kupu-kupu: Aktif"** di footer (pilihan tersimpan di perangkat). Bila sistem pengguna memilih "kurangi animasi", kupu-kupu tetap tampil tetapi sayapnya mengepak lebih pelan.

**Layar tunggu** — di komputer/PC/laptop (layar ≥ 900 px dengan mouse), seluruh foto **Jajaran Organisasi & GTK** dan **Galeri Kegiatan** tampil otomatis layar penuh, bergilir dengan jam, nama sekolah, nama/jabatan/tugas pokok (GTK) atau judul/tanggal (galeri).
- Muncul **sebelum layar disentuh** (default 6 detik setelah halaman dibuka) dan **muncul lagi** setelah layar dibiarkan diam (default 60 detik).
- Berhenti seketika bila mouse digerakkan, diklik, atau tombol ditekan. Tombol **"Isi Buku Tamu Sekarang"** di tayangan langsung membuka formulir.
- Tidak muncul di ponsel/tablet, di panel petugas, saat jendela dialog terbuka, atau saat pengunjung sedang mengisi formulir.
- Hanya foto yang sudah diunggah yang ditayangkan: GTK yang berstatus **Tampil** dan memiliki foto, serta foto galeri. Jika belum ada foto sama sekali, tayangan tidak muncul.
- Atur di **Pengaturan → Layar Tunggu** (login Admin): aktif/nonaktif, detik mulai, detik tayang ulang, dan lama tiap foto (3–30 detik). Tombol **"Coba Tayangan Sekarang"** untuk pratinjau.
- Untuk layar informasi/kios: buka situs di browser PC lalu tekan **F11** (layar penuh) dan biarkan tidak disentuh.

**Pembaruan versi ini:** tempel ulang `Kode.gs` di editor Apps Script lalu **Deploy → Manage deployments → Edit → New version** (menambah empat pengaturan baru; tidak mengubah struktur data), dan push ulang folder frontend (`git add . && git commit -m "kupu-kupu dan layar tunggu" && git push`). Tekan **Ctrl+Shift+R** bila tampilan lama masih muncul.

## BAGIAN I — KOREKSI DATA SEBELUM CETAK LAPORAN
Di menu **Laporan** (login Admin atau Petugas Piket), di bawah ringkasan terdapat kartu **"Koreksi Data Sebelum Dicetak"** berisi seluruh kunjungan pada bulan yang dipilih. Tombol **Koreksi Data** di bagian atas halaman langsung menggulir ke sana.

| Aksi | Cara | Catatan |
|---|---|---|
| **Edit** | ikon ✏ pada baris | nama, identitas, instansi, no. HP, tanggal, jam datang/pulang, kategori, tujuan (GTK atau unit), status, detail, catatan. Divalidasi di browser dan server. |
| **Hapus** | ikon 🗑 pada baris | konfirmasi dulu; muncul tombol **Urungkan** selama 9 detik |
| **Hapus massal** | centang beberapa baris → **Hapus Terpilih** | maksimal 300 data per tindakan |
| **Data terhapus** | tombol "Data terhapus (n)" | menampilkan data yang dihapus beserta siapa yang menghapus; **Pulihkan** satu per satu atau terpilih |

- Setiap perubahan **langsung** memperbarui ringkasan, grafik, donat kategori, dan tabel; PDF dan Excel yang dicetak sesudahnya sudah memuat data yang telah dikoreksi.
- **Hapus bersifat lunak**: data hanya ditandai "Dihapus" (siapa dan kapan tercatat), tidak ikut riwayat, statistik, dan PDF, tetapi masih bisa dipulihkan. Data tidak benar-benar hilang dari Spreadsheet (kolom `Dihapus`, `DihapusOleh`, `DihapusPada`). Untuk membersihkan permanen, hapus barisnya langsung di Google Sheets.
- Yang boleh mengedit/menghapus: **Admin** dan **Petugas Piket**. Kepala Sekolah hanya melihat; Guru tidak melihat data terhapus sama sekali.
- Dari **Riwayat Kunjungan → Detail**, tombol **Edit Data** dan **Hapus** juga tersedia.
- Data terhapus tidak dapat diubah statusnya sebelum dipulihkan.

**Pembaruan versi ini:** tempel ulang `Kode.gs` dan `Setup.gs` di editor Apps Script, lalu jalankan **`migrateDatabase(true)`** (simulasi) dan **`migrateDatabase()`** — migrasi v4 menambah tiga kolom di ujung sheet **Tamu** setelah membuat cadangan otomatis; data lama tidak berubah. Setelah itu **Deploy → Manage deployments → Edit → New version**, lalu push ulang folder frontend.
