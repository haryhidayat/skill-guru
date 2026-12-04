# 📋 Panduan Instalasi — SKIL Guru v2

Aplikasi ini terdiri dari dua bagian:

| Bagian | Isi | Dipasang di |
|---|---|---|
| **Backend** | `Code.gs` (+ `appsscript.json`) | Google Apps Script — **disalin manual**, tidak ada di repo ini |
| **Frontend** | `index.html`, `css/`, `js/` (isi repo ini) | GitHub Pages |

> Tanpa backend pun aplikasi bisa dicoba: jika `GAS_URL` di `js/config.js` kosong, aplikasi berjalan dalam **Mode Demo** dengan data contoh fiktif (PIN demo `1234`, link Kepsek demo `?k=demo`).

---

## 1. Backend (Google Apps Script)

1. Buka <https://script.google.com> → **Proyek baru**. Beri nama `SKIL Guru API`.
2. Hapus isi `Code.gs` bawaan → tempel **seluruh** isi `Code.gs` yang diberikan terpisah.
3. *(Disarankan)* ⚙️ **Setelan proyek** → centang **Tampilkan file manifes "appsscript.json"** → buka `appsscript.json` → ganti isinya dengan file `appsscript.json` yang diberikan. Ini mengatur zona waktu `Asia/Jakarta`.
4. Pilih fungsi **`setupAppEnvironment`** di dropdown → ▶ **Jalankan** → izinkan akses Drive & Sheets.
   - Buka **Log eksekusi**: catat **PIN awal Admin** dan token link Kepsek yang tertera.
   - Di Google Drive kini ada folder **📁 SKIL Guru — SDIT Al-Multazam** berisi spreadsheet database dan folder foto.
   - ⚠️ Jalankan **sekali saja**. Jika dijalankan lagi, fungsi akan menolak.
5. **Terapkan → Deployment baru** → jenis **Aplikasi web**:
   - *Jalankan sebagai*: **Saya**
   - *Yang memiliki akses*: **Siapa saja**
   - Klik **Terapkan** → **salin URL** yang berakhiran `/exec`.

> Rahasia (hash PIN, token sesi, token Kepsek) tersimpan di **Setelan proyek → Properti skrip**, bukan di spreadsheet. Jangan bagikan isinya.

### Setiap kali `Code.gs` diubah
**Terapkan → Kelola deployment → ✏️ Edit → Versi: Versi baru → Terapkan.** URL tetap sama.

---

## 2. Frontend (GitHub Pages)

1. Buka `js/config.js`, isi `GAS_URL` dengan URL `/exec` dari langkah 1.5:
   ```js
   GAS_URL: 'https://script.google.com/macros/s/AKfy..../exec',
   ```
2. Simpan, commit, dan push ke GitHub.
3. Di GitHub: **Settings → Pages** → *Source*: **Deploy from a branch** → pilih branch yang berisi kode ini, folder **/ (root)** → **Save**. Centang **Enforce HTTPS**.
4. Tunggu 1–2 menit → buka `https://USERNAME.github.io/NAMA-REPO/`.

> `index.html` harus berada di **akar repo** (bukan di dalam subfolder). Repo ini sudah disusun begitu.

---

## 3. Pemakaian pertama

1. **Bu Rina** membuka link aplikasi → masukkan **PIN awal** (dari log setup) → aplikasi **mewajibkan ganti PIN** (4–6 angka, bukan PIN awal).
2. **Pengaturan → Salin Link Kepsek** → kirim lewat WhatsApp ke Kepala Sekolah. Link ini membuka aplikasi **tanpa PIN** dan **hanya bisa melihat**.
3. Jika link Kepsek tersebar ke orang lain: **Pengaturan → Buat Link Baru** (link lama langsung mati).
4. Lupa PIN: buka editor Apps Script → jalankan **`resetPinKeAwal`** → masuk lagi dengan PIN awal lalu ganti.

---

## 4. Memindahkan data lama (migrasi)

1. Buka `SKIL_Guru_Data_Bersih.xlsx` (diberikan terpisah). Selesaikan dulu baris di lembar **Perlu Dicek**.
2. Salin seluruh lembar **Transaksi** (termasuk baris judul) → tempel di sheet **Impor** pada spreadsheet database, mulai sel **A1**.
3. Di editor Apps Script jalankan **`imporDataUjiCoba`** → baca log: jumlah transaksi, total masuk/keluar, saldo, dan baris bermasalah. **Belum ada yang ditulis.**
4. Jika angkanya sudah benar → jalankan **`imporDataSungguhan`**. Aman diulang: ID yang sudah ada dilewati.

---

## 5. Uji cepat setelah online

- [ ] Buka link biasa → hanya muncul layar PIN.
- [ ] Masuk dengan PIN → wajib ganti PIN.
- [ ] Catat 1 pengeluaran + foto → muncul struk, saldo berkurang, baris baru ada di sheet **Transaksi**, foto ada di folder Drive.
- [ ] Buka link Kepsek di HP lain → data tampil, tidak ada tombol ＋ / Ubah / Hapus.
- [ ] Matikan data seluler lalu Simpan → muncul "Belum tersimpan", isian tetap ada; nyalakan → **Coba Lagi** → tersimpan sekali (tidak dobel).
- [ ] Chrome DevTools (F12) → tab Console: tidak ada error CORS.

## Pemecahan masalah

| Gejala | Penyebab & solusi |
|---|---|
| Pita "Mode Demo" masih muncul | `GAS_URL` di `js/config.js` masih kosong |
| "Server belum di-setup" | `setupAppEnvironment` belum dijalankan |
| "Tidak terhubung ke server" terus | Deployment belum *Siapa saja*, atau URL bukan yang berakhiran `/exec` |
| Perubahan `Code.gs` tidak berpengaruh | Belum membuat **Versi baru** di Kelola deployment |
| Foto tidak tampil | Akun Google Workspace sekolah melarang berbagi "siapa saja yang punya link" — minta admin Workspace mengizinkan, atau pakai akun Gmail biasa untuk Apps Script |
| Situs tampil versi lama | Tekan **Ctrl+Shift+R** atau buka jendela Incognito |
