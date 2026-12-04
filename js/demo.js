/**
 * SKIL GURU v2 — SERVER DEMO (hanya aktif jika GAS_URL kosong)
 * Meniru perilaku backend Apps Script di dalam browser agar tampilan bisa dicoba
 * tanpa deploy. Data contoh FIKTIF, disimpan di localStorage perangkat ini saja.
 * PIN demo: 1234 · Link Kepsek demo: ?k=demo
 */
const DemoServer = (() => {
  const KEY = 'skil_demo_db_v2';
  const KAT = [
    ['K-INFAQ-JUMAT', "Infaq Jum'at", 'Masuk', 'hand-coins', '#16A34A'],
    ['K-HRD', "Dana Ta'awun HRD", 'Masuk', 'building', '#0EA5E9'],
    ['K-SKIL', 'SKIL Guru', 'Masuk', 'users', '#8B5CF6'],
    ['K-KELAS', 'Saldo Infaq Kelas', 'Masuk', 'book', '#F59E0B'],
    ['K-DONASI', 'Donasi Lainnya', 'Masuk', 'gift', '#14B8A6'],
    ['K-JENGUK', 'Jenguk Sakit', 'Keluar', 'heart-pulse', '#E11D48'],
    ['K-BAYI', 'Kelahiran Bayi', 'Keluar', 'baby', '#EC4899'],
    ['K-TAKZIAH', 'Takziah / Duka Cita', 'Keluar', 'flower', '#64748B'],
    ['K-WALIMAH', 'Khitanan & Walimah', 'Keluar', 'sparkles', '#F97316'],
    ['K-OPERASIONAL', 'Operasional', 'Keluar', 'car', '#3B82F6'],
    ['K-LAIN', 'Lain-lain', 'Keluar', 'package', '#A855F7']
  ].map((k, i) => ({ id: k[0], nama: k[1], tipe: k[2], ikon: k[3], warna: k[4], urutan: (i % 6) + 1, aktif: true }));

  // Contoh fiktif — nama bukan data asli
  const CONTOH = [
    [-1, 'Keluar', 'K-JENGUK', 150000, 'Pak Budi', 'Jenguk Pak Budi di RS'],
    [-1, 'Keluar', 'K-OPERASIONAL', 50000, '', 'Bensin & parkir jenguk'],
    [-3, 'Masuk', 'K-INFAQ-JUMAT', 412000, 'Guru Ibu-ibu', "Infaq Jum'at ibu-ibu"],
    [-3, 'Masuk', 'K-INFAQ-JUMAT', 65000, 'Guru Bapak-bapak', "Infaq Jum'at bapak-bapak"],
    [-6, 'Keluar', 'K-BAYI', 150000, 'Bu Sari', 'Jenguk dede bayi Bu Sari'],
    [-9, 'Keluar', 'K-TAKZIAH', 150000, 'Pak Dedi', 'Takziah ayahanda Pak Dedi'],
    [-9, 'Keluar', 'K-OPERASIONAL', 100000, '', 'Transportasi takziah'],
    [-10, 'Masuk', 'K-INFAQ-JUMAT', 380000, 'Guru Ibu-ibu', "Infaq Jum'at ibu-ibu"],
    [-17, 'Masuk', 'K-INFAQ-JUMAT', 295000, 'Guru Ibu-ibu', "Infaq Jum'at ibu-ibu"],
    [-20, 'Masuk', 'K-HRD', 1200000, 'HRD Yayasan', "Dana ta'awun dari HRD"],
    [-22, 'Keluar', 'K-JENGUK', 100000, 'Bu Wati', 'Jenguk anaknya Bu Wati'],
    [-22, 'Keluar', 'K-OPERASIONAL', 75000, '', 'Konsumsi'],
    [-28, 'Keluar', 'K-WALIMAH', 150000, 'Pak Hasan', 'Walimatus safar umroh Pak Hasan'],
    [-31, 'Masuk', 'K-SKIL', 250000, 'Guru-guru', 'SKIL guru-guru'],
    [-35, 'Keluar', 'K-JENGUK', 150000, 'Bu Ani', 'Jenguk Bu Ani'],
    [-38, 'Masuk', 'K-INFAQ-JUMAT', 520000, 'Guru Ibu-ibu', "Infaq Jum'at ibu-ibu"],
    [-41, 'Keluar', 'K-WALIMAH', 150000, 'Pak Joko', 'Khitanan anaknya Pak Joko'],
    [-45, 'Masuk', 'K-KELAS', 150000, 'Kelas 3B', 'Saldo infaq kelas 3B'],
    [-52, 'Keluar', 'K-LAIN', 35000, '', 'Beli amplop 1 pak'],
    [-60, 'Masuk', 'K-DONASI', 300000, 'Kesiswaan', 'Dana dari kesiswaan']
  ];

  function ymd(offset) {
    const d = new Date(); d.setDate(d.getDate() + offset);
    return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-');
  }

  function seed() {
    const seq = {};
    const trx = CONTOH.map(([off, tipe, kat, nominal, pihak, ket]) => {
      const tgl = ymd(off); const ym = tgl.slice(0, 7).replace('-', '');
      seq[ym] = (seq[ym] || 0) + 1;
      return { id: 'SKIL-' + ym + '-' + String(seq[ym]).padStart(3, '0'), tanggal: tgl, tipe, kategoriId: kat, nominal, pihak, keterangan: ket, urlBukti: '', status: 'Aktif' };
    });
    return { kategori: KAT, transaksi: trx, pin: '1234', pinVersi: 1, wajibGanti: true, k: 'demo', gagal: 0, req: {} };
  }

  function load() { try { return JSON.parse(localStorage.getItem(KEY)) || seed(); } catch (e) { return seed(); } }
  function save(db) { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) { /* kuota penuh: abaikan */ } }
  const fail = (message, code) => ({ success: false, message, code });
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  function auth(db, body) {
    if (body.token) return body.token === 'demo-admin-' + db.pinVersi ? 'admin' : null;
    if (body.k) return body.k === db.k ? 'kepsek' : null;
    return null;
  }

  function validasi(db, d) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d.tanggal || '')) return 'Tanggal wajib diisi.';
    const kat = db.kategori.find((k) => k.id === d.kategoriId);
    if (!kat) return 'Kategori wajib dipilih.';
    if (kat.tipe !== d.tipe) return 'Kategori tidak sesuai tipe transaksi.';
    if (!(Number(d.nominal) > 0)) return 'Nominal harus lebih dari 0.';
    if (!String(d.keterangan || '').trim()) return 'Keterangan wajib diisi.';
    return null;
  }

  function data(db, peran) {
    const trx = db.transaksi.filter((t) => t.status === 'Aktif')
      .sort((a, b) => (a.tanggal === b.tanggal ? (a.id < b.id ? 1 : -1) : (a.tanggal < b.tanggal ? 1 : -1)))
      .map(({ status, ...t }) => t);
    const bln = ymd(0).slice(0, 7);
    const s = { saldo: 0, totalMasuk: 0, totalKeluar: 0, jumlahTransaksi: trx.length, bulanIni: { masuk: 0, keluar: 0 }, diperbarui: new Date().toISOString() };
    trx.forEach((t) => {
      const ini = t.tanggal.startsWith(bln);
      if (t.tipe === 'Masuk') { s.totalMasuk += t.nominal; if (ini) s.bulanIni.masuk += t.nominal; }
      else { s.totalKeluar += t.nominal; if (ini) s.bulanIni.keluar += t.nominal; }
    });
    s.saldo = s.totalMasuk - s.totalKeluar;
    return { sekolah: APP_CONFIG.SCHOOL_NAME, versi: APP_CONFIG.VERSION, summary: s, kategori: db.kategori, transaksi: trx, peran, wajibGantiPin: peran === 'admin' && db.wajibGanti, kepsekToken: peran === 'admin' ? db.k : undefined, pengurus: db.pj || APP_CONFIG.ADMIN_NAME };
  }

  async function handle(body) {
    await sleep(350);
    const db = load();
    const d = body.data || {};
    try {
      if (body.action === 'login') {
        if (db.gagal >= 5) return fail('Terlalu banyak percobaan. Hapus data situs untuk reset demo.', 'LOCKED');
        if (String(d.pin) !== db.pin) { db.gagal++; save(db); return fail('PIN salah, sisa ' + (5 - db.gagal) + ' kesempatan.', 'PIN_SALAH'); }
        db.gagal = 0; save(db);
        return { success: true, data: { token: 'demo-admin-' + db.pinVersi, wajibGantiPin: db.wajibGanti } };
      }
      const peran = auth(db, body);
      if (!peran) return fail(body.k ? 'Link pantau tidak berlaku lagi.' : 'Sesi berakhir. Silakan masukkan PIN lagi.', 'AUTH');
      if (body.action === 'getData') return { success: true, data: data(db, peran) };
      if (peran !== 'admin') return fail('Mode Pantau hanya bisa melihat data.', 'FORBIDDEN');

      switch (body.action) {
        case 'saveTransaction': {
          if (body.requestId && db.req[body.requestId]) return { success: true, message: 'Transaksi sudah tersimpan sebelumnya.', data: { id: db.req[body.requestId], duplikat: true } };
          const err = validasi(db, d); if (err) return fail(err, 'VALIDASI');
          const prefix = 'SKIL-' + d.tanggal.slice(0, 7).replace('-', '') + '-';
          const max = db.transaksi.filter((t) => t.id.startsWith(prefix)).reduce((m, t) => Math.max(m, Number(t.id.slice(-3))), 0);
          const id = prefix + String(max + 1).padStart(3, '0');
          db.transaksi.push({ id, tanggal: d.tanggal, tipe: d.tipe, kategoriId: d.kategoriId, nominal: Math.round(d.nominal), pihak: String(d.pihak || '').trim(), keterangan: String(d.keterangan).trim(), urlBukti: d.fileBase64 ? 'data:image/jpeg;base64,' + d.fileBase64 : '', status: 'Aktif' });
          if (body.requestId) db.req[body.requestId] = id;
          save(db);
          return { success: true, message: (d.tipe === 'Masuk' ? 'Uang masuk' : 'Pengeluaran') + ' berhasil dicatat.', data: { id } };
        }
        case 'updateTransaction': {
          const t = db.transaksi.find((x) => x.id === d.id && x.status === 'Aktif');
          if (!t) return fail('Transaksi tidak ditemukan.', 'NOT_FOUND');
          const err = validasi(db, d); if (err) return fail(err, 'VALIDASI');
          Object.assign(t, { tanggal: d.tanggal, tipe: d.tipe, kategoriId: d.kategoriId, nominal: Math.round(d.nominal), pihak: String(d.pihak || '').trim(), keterangan: String(d.keterangan).trim() });
          if (d.fileBase64) t.urlBukti = 'data:image/jpeg;base64,' + d.fileBase64; else if (d.hapusFoto) t.urlBukti = '';
          save(db);
          return { success: true, message: 'Transaksi berhasil diperbarui.', data: { id: t.id } };
        }
        case 'deleteTransaction': {
          const t = db.transaksi.find((x) => x.id === d.id && x.status === 'Aktif');
          if (!t) return fail('Transaksi tidak ditemukan.', 'NOT_FOUND');
          t.status = 'Dihapus'; save(db);
          return { success: true, message: 'Transaksi dihapus.', data: { id: t.id } };
        }
        case 'saveKategori': {
          const list = d.kategori || [];
          for (const t of ['Masuk', 'Keluar']) if (!list.some((k) => k.tipe === t && k.aktif)) return fail('Minimal harus ada 1 kategori ' + t + ' yang aktif.', 'VALIDASI');
          db.kategori = list.map((k, i) => ({ ...k, id: k.id || 'K-' + uuid().slice(0, 8).toUpperCase(), urutan: k.urutan || i + 1 }));
          save(db);
          return { success: true, message: 'Kategori disimpan.', data: { kategori: db.kategori } };
        }
        case 'changePin': {
          if (String(d.pinLama) !== db.pin) return fail('PIN lama salah.', 'PIN_SALAH');
          if (!/^\d{4,6}$/.test(String(d.pinBaru))) return fail('PIN baru harus 4–6 angka.', 'VALIDASI');
          if (String(d.pinBaru) === '1234') return fail('PIN baru tidak boleh sama dengan PIN awal.', 'VALIDASI');
          db.pin = String(d.pinBaru); db.pinVersi++; db.wajibGanti = false; save(db);
          return { success: true, message: 'PIN berhasil diganti.', data: { token: 'demo-admin-' + db.pinVersi } };
        }
        case 'resetKepsekLink': {
          db.k = 'demo' + Math.random().toString(36).slice(2, 8); save(db);
          return { success: true, message: 'Link Kepsek baru dibuat. Link lama tidak berlaku.', data: { k: db.k } };
        }
        case 'saveProfil': {
          const nama = String(d.pengurus || '').replace(/\s+/g, ' ').trim();
          if (nama.length < 2 || nama.length > 40) return fail('Nama penanggung jawab harus 2–40 huruf.', 'VALIDASI');
          db.pj = nama; save(db);
          return { success: true, message: 'Nama penanggung jawab disimpan.', data: { pengurus: nama } };
        }
        default: return fail('Aksi tidak dikenal.', 'BAD_REQUEST');
      }
    } catch (e) { return fail(e.message); }
  }

  return { handle, reset: () => localStorage.removeItem(KEY) };
})();
