# Sedekah Kilat Guru (SKIL Guru) v2

Aplikasi web **mobile-first** untuk mencatat kas sosial guru SDIT Al-Multazam: infaq/sedekah yang masuk dan santunan yang keluar, lengkap dengan foto bukti.

- **Frontend**: HTML/CSS/JS murni di GitHub Pages (repo ini).
- **Backend**: Google Apps Script sebagai REST API JSON + Google Sheets & Drive (kode backend tidak disimpan di repo publik ini).
- **Akses**: Admin masuk dengan PIN (diperiksa di server); Kepala Sekolah memakai link khusus tanpa PIN yang hanya bisa melihat.
- **Tampilan**: kartu saldo, menu bawah dengan tombol Catat di tengah, struk transaksi, laporan donat per kategori, mode terang & gelap.

## Struktur

```
index.html          # kerangka satu halaman
css/style.css       # sistem desain (token warna terang/gelap)
js/config.js        # GAS_URL & nama sekolah (tanpa rahasia)
js/util.js          # pembuat elemen aman, format Rupiah/tanggal, kompres foto
js/icons.js         # ikon SVG
js/api.js           # klien API (POST text/plain, tanpa preflight CORS)
js/demo.js          # server tiruan untuk Mode Demo (GAS_URL kosong)
js/screens.js       # Beranda, Riwayat, Struk, Laporan, Pengaturan, Kategori
js/forms.js         # lembar bawah, form transaksi & kategori
js/app.js           # router, sesi, tema, layar PIN
manifest.webmanifest # PWA: nama, ikon, warna (syarat APK/instal)
sw.js               # service worker (offline & bisa dipasang)
PANDUAN-INSTALASI.md
```

## Mencoba

Buka `index.html` lewat server lokal (mis. `python3 -m http.server`). Selama `GAS_URL` kosong, aplikasi berjalan dalam **Mode Demo** — PIN `1234`, link pantau `?k=demo`.

Panduan pemasangan lengkap: [PANDUAN-INSTALASI.md](PANDUAN-INSTALASI.md).
