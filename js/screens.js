/**
 * SKIL GURU v2 — LAYAR (Beranda, Riwayat, Struk, Laporan, Pengaturan, Kategori)
 */
const isAdmin = () => State.peran === 'admin';

function katOf(id) {
  return State.katMap[id] || { id, nama: 'Kategori tidak dikenal', ikon: 'tag', warna: '#64748B', tipe: '' };
}

function tintBg(color) { return /^#[0-9A-Fa-f]{6}$/.test(color) ? color + '24' : 'rgba(100,116,139,.15)'; }

function katIcon(kat, cls) {
  return h('span', { class: 'tx-icon ' + (cls || ''), style: { background: tintBg(kat.warna), color: kat.warna } }, icon(kat.ikon));
}

function txItem(t) {
  const kat = katOf(t.kategoriId);
  const masuk = t.tipe === 'Masuk';
  const sub = [t.pihak, t.keterangan].filter(Boolean).join(' · ');
  return h('button', { type: 'button', class: 'tx', onclick: () => go('#/trx/' + encodeURIComponent(t.id)) },
    katIcon(kat),
    h('span', { class: 'tx-main' },
      h('span', { class: 'tx-title' }, kat.nama),
      h('span', { class: 'tx-sub' }, sub || Fmt.tanggal(t.tanggal))),
    h('span', { class: 'tx-right' },
      h('span', { class: 'tx-amount num ' + (masuk ? 'in' : 'out') }, (masuk ? '+' : '−') + Fmt.angka(t.nominal)),
      t.urlBukti ? h('span', { class: 'tx-flag', title: 'Ada foto bukti' }, icon('image'), h('span', { class: 'sr-only' }, 'Ada foto bukti')) : null));
}

function hdrSimple(title, opts = {}) {
  return h('header', { class: 'hdr' },
    h('div', { class: 'hdr-row' },
      opts.back ? h('button', { type: 'button', class: 'icon-btn', 'aria-label': 'Kembali', onclick: goBack }, icon('chevron-left')) : null,
      h('h1', { class: 'hdr-title', style: { flex: '1' } }, title),
      opts.action || null),
    statusPills());
}

function statusPills() {
  const pills = [];
  if (State.peran === 'kepsek') pills.push(h('div', { class: 'pantau-pill' }, icon('eye'), 'Mode Pantau — hanya melihat'));
  if (Api.isDemo) pills.push(h('div', { class: 'pantau-pill demo-pill' }, icon('info'), 'Mode Demo — data contoh'));
  return pills.length ? h('div', { style: { display: 'flex', gap: '6px', flexWrap: 'wrap' } }, pills) : null;
}

function refreshBtn(onHeader = true) {
  return h('button', {
    type: 'button', class: 'icon-btn' + (State.loading ? ' spinning' : ''), id: 'btn-refresh',
    'aria-label': 'Segarkan data', onclick: () => App.loadData({ toast: true })
  }, icon('refresh'));
}

function themeBtn() {
  const gelap = document.documentElement.dataset.theme === 'dark';
  return h('button', {
    type: 'button', class: 'icon-btn', 'aria-label': gelap ? 'Ganti ke mode terang' : 'Ganti ke mode gelap',
    onclick: () => { App.setTheme(gelap ? 'terang' : 'gelap'); render(); }
  }, icon(gelap ? 'sun' : 'moon'));
}

function skeletonList(n) {
  return h('div', { class: 'tx-list' }, Array.from({ length: n }, () => h('div', { class: 'skel skel-tx' })));
}

function emptyState(ic, title, text, action) {
  return h('div', { class: 'empty' }, icon(ic), h('h3', null, title), h('p', null, text),
    action ? h('div', { style: { marginTop: '16px' } }, action) : null);
}

function errorBox() {
  return h('div', { class: 'error-box', role: 'alert' },
    h('p', null, State.error || 'Data belum bisa dimuat.'),
    h('button', { type: 'button', class: 'btn btn-primary', onclick: () => App.loadData() }, icon('refresh'), 'Coba Lagi'));
}

// ============================================================================
// BERANDA
// ============================================================================
const Screens = {};
const namaPJ = () => (State.data && State.data.pengurus) || APP_CONFIG.ADMIN_NAME;

Screens.beranda = function () {
  const d = State.data;
  const s = d && d.summary;
  const nama = isAdmin() ? namaPJ() : 'Bapak/Ibu Kepala Sekolah';

  const header = h('header', { class: 'hdr hdr-home' },
    h('div', { class: 'hdr-row' },
      h('div', { class: 'brand-wrap' },
        h('img', { class: 'logo', src: APP_CONFIG.LOGO, alt: 'Logo ' + APP_CONFIG.SCHOOL_NAME, width: '40', height: '40' }),
        h('div', null, h('div', { class: 'brand' }, 'SKIL', h('b', null, 'Guru')), h('small', { class: 'brand-sub' }, APP_CONFIG.SCHOOL_NAME))),
      h('div', { class: 'hdr-actions' }, themeBtn(), refreshBtn())),
    h('div', { class: 'greet' }, h('small', null, Fmt.sapaan() + ','), h('h1', null, nama)),
    statusPills());

  const saldoText = !s ? '—' : State.hide ? 'Rp ••••••' : Fmt.rupiah(s.saldo);
  const quickItems = isAdmin()
    ? [['arrow-in', 'Masuk', () => FormTrx.open({ tipe: 'Masuk' })], ['arrow-out', 'Keluar', () => FormTrx.open({ tipe: 'Keluar' })],
      ['receipt', 'Riwayat', () => go('#/riwayat')], ['pie', 'Laporan', () => go('#/laporan')]]
    : [['receipt', 'Riwayat', () => go('#/riwayat')], ['pie', 'Laporan', () => go('#/laporan')], ['refresh', 'Segarkan', () => App.loadData({ toast: true })]];

  const saldo = h('div', { class: 'saldo-wrap' },
    h('div', { class: 'saldo-card' },
      h('div', { class: 'saldo-top' },
        h('span', { class: 'saldo-label' }, 'Saldo Kas SKIL Guru'),
        h('button', {
          type: 'button', class: 'saldo-eye', 'aria-label': State.hide ? 'Tampilkan saldo' : 'Sembunyikan saldo',
          onclick: () => { State.hide = !State.hide; Store.set('sembunyi', State.hide ? '1' : '0'); render(); }
        }, icon(State.hide ? 'eye-off' : 'eye'))),
      !s ? h('div', { class: 'skel', style: { height: '40px', width: '70%', marginTop: '6px', opacity: '.35' } })
        : h('div', { class: 'saldo-value num' + (s.saldo < 0 ? ' negatif' : '') }, saldoText),
      h('div', { class: 'saldo-meta' }, s ? 'Diperbarui ' + Fmt.jam(s.diperbarui) + ' · ' + s.jumlahTransaksi + ' transaksi' : 'Memuat data…'),
      h('div', { class: 'quick' + (quickItems.length === 3 ? ' q3' : '') },
        quickItems.map(([ic, label, fn]) => h('button', { type: 'button', class: 'quick-btn', onclick: fn },
          h('span', { class: 'bubble' }, icon(ic)), label)))));

  // Ringkasan per bulan — bisa mundur/maju dengan tombol ‹ ›
  const blnIni = Fmt.hariIni().slice(0, 7);
  const trxAll = (d && d.transaksi) || [];
  const blnAwal = trxAll.length ? trxAll[trxAll.length - 1].tanggal.slice(0, 7) : blnIni;
  const geserBulan = (ym, n) => { const [y, m] = ym.split('-').map(Number); const t = new Date(y, m - 1 + n, 1); return t.getFullYear() + '-' + String(t.getMonth() + 1).padStart(2, '0'); };
  let bln = State.bulanBeranda || blnIni;
  if (bln > blnIni) bln = blnIni;
  if (bln < blnAwal) bln = blnAwal;
  const rek = { masuk: 0, keluar: 0, n: 0 };
  trxAll.forEach((t) => { if (t.tanggal.startsWith(bln)) { rek.n++; if (t.tipe === 'Masuk') rek.masuk += t.nominal; else rek.keluar += t.nominal; } });
  const keBulan = (n) => { State.bulanBeranda = geserBulan(bln, n); render(); };
  const bukaRiwayat = (tipe) => { State.filter = { q: '', tipe, kat: 'all', bulan: bln }; go('#/riwayat'); };
  const bulanNama = Fmt.parse(bln + '-01').toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });
  const skel = () => h('div', { class: 'skel', style: { height: '22px', marginTop: '8px' } });
  const mini = h('section', { class: 'section' },
    h('div', { class: 'section-head' }, h('h2', null, bln === blnIni ? 'Bulan Ini' : 'Ringkasan Bulan'),
      h('div', { class: 'month-nav' },
        h('button', { type: 'button', class: 'icon-btn sm', 'aria-label': 'Bulan sebelumnya', disabled: !d || bln <= blnAwal, onclick: () => keBulan(-1) }, icon('chevron-left')),
        h('span', { class: 'month-label', 'aria-live': 'polite' }, bulanNama),
        h('button', { type: 'button', class: 'icon-btn sm', 'aria-label': 'Bulan berikutnya', disabled: !d || bln >= blnIni, onclick: () => keBulan(1) }, icon('chevron-right')))),
    h('div', { class: 'mini-grid' },
      h('button', { type: 'button', class: 'card mini', disabled: !d, onclick: () => bukaRiwayat('Masuk') },
        h('div', { class: 'mini-label' }, h('span', { class: 'dot dot-in' }, icon('arrow-in')), 'Uang Masuk'),
        d ? h('div', { class: 'mini-value num in' }, State.hide ? '••••' : Fmt.rupiah(rek.masuk)) : skel()),
      h('button', { type: 'button', class: 'card mini', disabled: !d, onclick: () => bukaRiwayat('Keluar') },
        h('div', { class: 'mini-label' }, h('span', { class: 'dot dot-out' }, icon('arrow-out')), 'Pengeluaran'),
        d ? h('div', { class: 'mini-value num out' }, State.hide ? '••••' : Fmt.rupiah(rek.keluar)) : skel())),
    d ? h('p', { class: 'hint month-hint' }, rek.n ? rek.n + ' transaksi · selisih ' + (State.hide ? '••••' : Fmt.rupiah(rek.masuk - rek.keluar)) + ' · ketuk kartu untuk melihat rinciannya' : 'Tidak ada transaksi di bulan ini.') : null);

  let recentBody;
  if (!d && State.error) recentBody = errorBox();
  else if (!d) recentBody = skeletonList(4);
  else if (!d.transaksi.length) recentBody = emptyState('receipt', 'Belum ada transaksi', 'Catatan kas akan muncul di sini.',
    isAdmin() ? h('button', { type: 'button', class: 'btn btn-primary', onclick: () => FormTrx.open({}) }, icon('plus'), 'Catat Sekarang') : null);
  else recentBody = h('div', { class: 'tx-list' }, d.transaksi.slice(0, 5).map(txItem));

  const recent = h('section', { class: 'section' },
    h('div', { class: 'section-head' }, h('h2', null, 'Transaksi Terakhir'),
      d && d.transaksi.length ? h('a', { href: '#/riwayat', class: 'link-btn' }, 'Lihat semua', icon('chevron-right')) : null),
    recentBody);

  return [header, saldo, mini, recent];
};

// ============================================================================
// RIWAYAT
// ============================================================================
function filterTrx() {
  const f = State.filter;
  const list = (State.data && State.data.transaksi) || [];
  const q = f.q.trim().toLowerCase();
  const qAngka = q.replace(/[^\d]/g, '');
  return list.filter((t) => {
    if (f.tipe !== 'all' && t.tipe !== f.tipe) return false;
    if (f.kat !== 'all' && t.kategoriId !== f.kat) return false;
    if (f.bulan !== 'all' && !t.tanggal.startsWith(f.bulan)) return false;
    if (q) {
      const teks = [t.keterangan, t.pihak, katOf(t.kategoriId).nama, t.id, Fmt.tanggal(t.tanggal)].join(' ').toLowerCase();
      const cocokAngka = qAngka.length >= 3 && /^[\d.,\s]+$/.test(q) && String(t.nominal).includes(qAngka);
      if (!teks.includes(q) && !cocokAngka) return false;
    }
    return true;
  });
}

Screens.riwayat = function () {
  const f = State.filter;
  const d = State.data;
  const header = hdrSimple('Riwayat Transaksi', { action: refreshBtn() });

  const search = h('input', {
    type: 'search', placeholder: 'Cari nama, keterangan, nominal…', 'aria-label': 'Cari transaksi',
    value: f.q, enterkeyhint: 'search', autocomplete: 'off'
  });
  const clearBtn = h('button', { type: 'button', class: 'clear', 'aria-label': 'Hapus pencarian', hidden: !f.q }, icon('x'));
  const onSearch = debounce(() => { f.q = search.value; clearBtn.hidden = !f.q; drawList(); }, 250);
  search.addEventListener('input', onSearch);
  clearBtn.addEventListener('click', () => { search.value = ''; f.q = ''; clearBtn.hidden = true; drawList(); search.focus(); });

  const chip = (val, label) => h('button', {
    type: 'button', class: 'chip', 'aria-pressed': String(f.tipe === val),
    onclick: () => { f.tipe = val; if (f.kat !== 'all' && katOf(f.kat).tipe !== val && val !== 'all') f.kat = 'all'; render(); }
  }, label);

  const katSel = h('select', { class: 'select', 'aria-label': 'Filter kategori', onchange: (e) => { f.kat = e.target.value; drawList(); } },
    h('option', { value: 'all' }, 'Semua kategori'),
    ((d && d.kategori) || []).filter((k) => f.tipe === 'all' || k.tipe === f.tipe)
      .map((k) => h('option', { value: k.id, selected: f.kat === k.id }, (k.tipe === 'Masuk' ? '↙ ' : '↗ ') + k.nama + (k.aktif ? '' : ' (nonaktif)'))));

  const months = [...new Set(((d && d.transaksi) || []).map((t) => t.tanggal.slice(0, 7)))].sort().reverse();
  const blnSel = h('select', { class: 'select', 'aria-label': 'Filter bulan', onchange: (e) => { f.bulan = e.target.value; drawList(); } },
    h('option', { value: 'all' }, 'Semua bulan'),
    months.map((m) => h('option', { value: m, selected: f.bulan === m }, Fmt.bulan(m))));
  if (f.bulan !== 'all' && !months.includes(f.bulan)) f.bulan = 'all';

  const strip = h('div', { class: 'result-strip', 'aria-live': 'polite' });
  const toolbar = h('div', { class: 'toolbar' },
    h('div', { class: 'search' }, icon('search'), search, clearBtn),
    h('div', { class: 'chips', role: 'group', 'aria-label': 'Jenis transaksi' }, chip('all', 'Semua'), chip('Masuk', 'Uang Masuk'), chip('Keluar', 'Pengeluaran')),
    h('div', { class: 'filter-row' }, katSel, blnSel),
    strip);

  const listWrap = h('div', { class: 'section', style: { marginTop: '4px' } });

  function drawList() {
    fill(listWrap);
    if (!d) { listWrap.append(State.error ? errorBox() : skeletonList(6)); strip.textContent = ''; return; }
    const hasil = filterTrx();
    let mIn = 0, mOut = 0;
    hasil.forEach((t) => (t.tipe === 'Masuk' ? (mIn += t.nominal) : (mOut += t.nominal)));
    fill(strip, 
      h('span', null, h('b', null, hasil.length), ' transaksi'),
      h('span', null, 'Masuk ', h('b', { class: 'in num' }, Fmt.rupiah(mIn)), ' · Keluar ', h('b', { class: 'out num' }, Fmt.rupiah(mOut))));

    if (!hasil.length) {
      const adaFilter = f.q || f.tipe !== 'all' || f.kat !== 'all' || f.bulan !== 'all';
      listWrap.append(emptyState('search', adaFilter ? 'Tidak ada yang cocok' : 'Belum ada transaksi',
        adaFilter ? 'Coba ubah kata kunci atau filter.' : 'Transaksi yang dicatat akan muncul di sini.',
        adaFilter ? h('button', { type: 'button', class: 'btn btn-ghost', onclick: () => { State.filter = { q: '', tipe: 'all', kat: 'all', bulan: 'all' }; render(); } }, 'Hapus semua filter') : null));
      return;
    }

    const PAGE = 30;
    let shown = 0, lastDate = null;
    const list = h('div');
    const sentinel = h('div', { style: { height: '1px' } });
    const more = () => {
      const frag = document.createDocumentFragment();
      hasil.slice(shown, shown + PAGE).forEach((t) => {
        if (t.tanggal !== lastDate) { lastDate = t.tanggal; frag.append(h('div', { class: 'group-label' }, Fmt.labelGrup(t.tanggal))); }
        frag.append(h('div', { style: { marginBottom: '8px' } }, txItem(t)));
      });
      shown += PAGE;
      list.append(frag);
      if (shown >= hasil.length) { io && io.disconnect(); sentinel.remove(); }
    };
    const io = 'IntersectionObserver' in window ? new IntersectionObserver((es) => es[0].isIntersecting && more(), { rootMargin: '400px' }) : null;
    more();
    listWrap.append(list, sentinel);
    if (io && shown < hasil.length) io.observe(sentinel);
    else if (!io) { while (shown < hasil.length) more(); }
  }
  drawList();
  return [header, toolbar, listWrap];
};

// ============================================================================
// DETAIL / STRUK
// ============================================================================
Screens.detail = function (id, baru) {
  const t = State.data && State.data.transaksi.find((x) => x.id === id);
  const top = h('div', { class: 'hdr-row' },
    h('button', { type: 'button', class: 'icon-btn', 'aria-label': 'Kembali', onclick: goBack }, icon('chevron-left')),
    h('div', { class: 'brand', style: { flex: 1, textAlign: 'center' } }, 'SKIL', h('b', null, 'Guru')),
    h('span', { style: { width: '44px' } }));

  if (!State.data) return h('div', { class: 'receipt-page' }, top, State.error ? errorBox() : h('div', { class: 'skel', style: { height: '420px', borderRadius: '16px', opacity: '.3' } }));
  if (!t) {
    return h('div', { class: 'receipt-page' }, top,
      h('div', { class: 'receipt' }, emptyState('receipt', 'Transaksi tidak ditemukan', 'Mungkin sudah dihapus.',
        h('a', { href: '#/riwayat', class: 'btn btn-primary' }, 'Ke Riwayat'))));
  }

  const kat = katOf(t.kategoriId);
  const masuk = t.tipe === 'Masuk';
  const row = (label, value) => h('div', { class: 'receipt-row' }, h('dt', null, label), h('dd', null, value || '-'));

  const foto = t.urlBukti ? h('button', {
    type: 'button', class: 'receipt-photo', 'aria-label': 'Lihat foto bukti layar penuh', onclick: () => App.showPhoto(t.urlBukti)
  }, h('img', { src: t.urlBukti, alt: 'Foto bukti ' + kat.nama, loading: 'lazy', referrerpolicy: 'no-referrer' }), h('span', null, 'Ketuk untuk perbesar')) : null;

  const receipt = h('article', { class: 'receipt' + (baru ? ' baru' : ''), 'aria-label': 'Struk transaksi' },
    h('div', { class: 'receipt-status' }, h('span', { class: 'check' }, icon('check')), baru ? 'Transaksi Tersimpan' : 'Transaksi Tercatat'),
    h('h1', { class: 'receipt-title' }, kat.nama),
    h('p', { class: 'receipt-id num' }, 'No. ' + t.id),
    h('div', { class: 'receipt-sep', role: 'presentation' }),
    h('dl', null,
      row('Tanggal', Fmt.tanggalPanjang(t.tanggal)),
      row('Jenis', masuk ? 'Uang Masuk' : 'Pengeluaran'),
      row('Kategori', kat.nama),
      row(masuk ? 'Penyetor' : 'Penerima', t.pihak),
      row('Keterangan', t.keterangan)),
    foto,
    h('div', { class: 'receipt-sep', role: 'presentation' }),
    h('div', { class: 'receipt-total' },
      h('span', null, masuk ? 'Total Diterima' : 'Total Dikeluarkan'),
      h('strong', { class: 'num ' + (masuk ? 'in' : 'out') }, Fmt.rupiah(t.nominal))));

  const actions = isAdmin()
    ? [h('div', { class: 'receipt-actions' },
      h('button', { type: 'button', class: 'btn btn-ghost', onclick: goBack }, 'Kembali'),
      h('button', { type: 'button', class: 'btn btn-primary', onclick: () => FormTrx.open({ edit: t }) }, icon('pencil'), 'Ubah')),
    h('div', { class: 'receipt-del' }, h('button', { type: 'button', class: 'btn-text', onclick: () => FormTrx.confirmDelete(t) }, icon('trash'), 'Hapus transaksi'))]
    : [h('div', { class: 'receipt-actions single' }, h('button', { type: 'button', class: 'btn btn-ghost', onclick: goBack }, 'Kembali'))];

  return h('div', { class: 'receipt-page' }, top, receipt, actions);
};

// ============================================================================
// LAPORAN
// ============================================================================
Screens.laporan = function () {
  const d = State.data;
  const header = hdrSimple('Laporan', { action: refreshBtn() });
  if (!d) return [header, State.error ? errorBox() : h('div', { class: 'section' }, h('div', { class: 'skel', style: { height: '420px', borderRadius: '18px' } }))];

  const perKat = {};
  let total = 0;
  d.transaksi.forEach((t) => {
    if (t.tipe !== 'Keluar') return;
    perKat[t.kategoriId] = perKat[t.kategoriId] || { n: 0, sum: 0 };
    perKat[t.kategoriId].n++; perKat[t.kategoriId].sum += t.nominal; total += t.nominal;
  });
  const rows = Object.entries(perKat).map(([id, v]) => ({ kat: katOf(id), ...v, pct: total ? (v.sum / total) * 100 : 0 }))
    .sort((a, b) => b.sum - a.sum);

  const s = d.summary;
  const ringkas = h('section', { class: 'section' },
    h('div', { class: 'mini-grid' },
      h('div', { class: 'card mini' }, h('div', { class: 'mini-label' }, h('span', { class: 'dot dot-in' }, icon('arrow-in')), 'Total Masuk'), h('div', { class: 'mini-value num in' }, Fmt.rupiah(s.totalMasuk))),
      h('div', { class: 'card mini' }, h('div', { class: 'mini-label' }, h('span', { class: 'dot dot-out' }, icon('arrow-out')), 'Total Keluar'), h('div', { class: 'mini-value num out' }, Fmt.rupiah(s.totalKeluar)))),
    h('p', { class: 'hint', style: { textAlign: 'center' } }, 'Seluruh data sejak awal pencatatan'));

  const unduh = laporanUnduh(d);

  if (!rows.length) return [header, ringkas, unduh, h('section', { class: 'section' }, h('div', { class: 'card' }, emptyState('pie', 'Belum ada pengeluaran', 'Grafik muncul setelah ada pengeluaran tercatat.')))];

  // Donat SVG: lingkaran keliling 100 agar persen = panjang busur
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 42 42');
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', 'Grafik donat pengeluaran per kategori: ' + rows.map((r) => r.kat.nama + ' ' + r.pct.toFixed(0) + '%').join(', '));
  const base = document.createElementNS(NS, 'circle');
  Object.entries({ cx: 21, cy: 21, r: 15.9155, fill: 'none', stroke: 'var(--surface-2)', 'stroke-width': 5 }).forEach(([k, v]) => base.setAttribute(k, v));
  svg.append(base);
  let acc = 0;
  const gap = rows.length > 1 ? 0.7 : 0;
  rows.forEach((r) => {
    const len = Math.max(0, r.pct - gap);
    const c = document.createElementNS(NS, 'circle');
    Object.entries({ cx: 21, cy: 21, r: 15.9155, fill: 'none', stroke: r.kat.warna, 'stroke-width': 5,
      'stroke-dasharray': len + ' ' + (100 - len), 'stroke-dashoffset': String(-acc) }).forEach(([k, v]) => c.setAttribute(k, v));
    svg.append(c);
    acc += r.pct;
  });

  const legend = h('div', { class: 'legend' }, rows.map((r) => h('button', {
    type: 'button', class: 'legend-row', 'aria-label': 'Lihat riwayat ' + r.kat.nama,
    onclick: () => { State.filter = { q: '', tipe: 'Keluar', kat: r.kat.id, bulan: 'all' }; go('#/riwayat'); }
  },
    h('span', { class: 'swatch', style: { background: r.kat.warna } }),
    h('span', { class: 'nm' }, r.kat.nama, h('small', null, r.n + ' transaksi'),
      h('span', { class: 'bar' }, h('i', { style: { width: r.pct.toFixed(1) + '%', background: r.kat.warna } }))),
    h('span', { class: 'vl num' }, Fmt.rupiah(r.sum), h('small', null, r.pct.toFixed(1).replace('.', ',') + '%')),
    icon('chevron-right'))));

  const chart = h('section', { class: 'section' },
    h('div', { class: 'section-head' }, h('h2', null, 'Pengeluaran per Kategori')),
    h('div', { class: 'card donut-card' },
      h('div', { class: 'donut-wrap' }, svg,
        h('div', { class: 'donut-center' }, h('div', null, h('small', null, 'Total Pengeluaran'), h('strong', { class: 'num' }, Fmt.rupiah(total))))),
      legend));

  return [header, ringkas, unduh, chart];
};

// ---------- Unduh Excel (pemasukan & pengeluaran di kolom terpisah) ----------
function laporanUnduh(d) {
  const bulanSet = [...new Set(d.transaksi.map((t) => t.tanggal.slice(0, 7)))].sort().reverse();
  const tahunSet = [...new Set(bulanSet.map((b) => b.slice(0, 4)))];
  const namaBulan = (ym) => Fmt.parse(ym + '-01').toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });
  if (!State.periodeUnduh) State.periodeUnduh = 'all';
  const sel = h('select', { class: 'select', id: 'periode-unduh', 'aria-label': 'Periode laporan', onchange: (e) => { State.periodeUnduh = e.target.value; } },
    h('option', { value: 'all' }, 'Semua data'),
    h('optgroup', { label: 'Per tahun' }, tahunSet.map((y) => h('option', { value: y }, 'Tahun ' + y))),
    h('optgroup', { label: 'Per bulan' }, bulanSet.map((b) => h('option', { value: b }, namaBulan(b)))));
  sel.value = State.periodeUnduh;
  const btn = h('button', { type: 'button', class: 'btn btn-primary', disabled: !d.transaksi.length }, icon('download'), 'Unduh Excel');
  btn.addEventListener('click', () => {
    try {
      const p = sel.value;
      const label = p === 'all' ? 'Semua data' : p.length === 4 ? 'Tahun ' + p : namaBulan(p);
      Xlsx.download(buatExcelLaporan(d, p, label), 'SKIL-Guru_Laporan_' + (p === 'all' ? 'Semua' : p) + '.xlsx');
      toast('Excel diunduh: ' + label);
    } catch (e) { console.error(e); toast('Gagal membuat file Excel.', 'error'); }
  });
  return h('section', { class: 'section' },
    h('div', { class: 'section-head' }, h('h2', null, 'Unduh Laporan Excel')),
    h('div', { class: 'card unduh-card' },
      h('label', { class: 'label', for: 'periode-unduh' }, 'Periode'),
      h('div', { class: 'unduh-row' }, sel, btn),
      h('p', { class: 'hint', style: { margin: '8px 0 0' } }, 'Kolom Pemasukan dan Pengeluaran dipisah, lengkap dengan saldo berjalan dan rekap per kategori.')));
}

function buatExcelLaporan(d, periode, label) {
  const cocok = (t) => periode === 'all' || t.tanggal.startsWith(periode);
  const urut = d.transaksi.slice().sort((a, b) => (a.tanggal === b.tanggal ? (a.id < b.id ? -1 : 1) : (a.tanggal < b.tanggal ? -1 : 1)));
  let saldo = 0;
  urut.forEach((t) => { if (!cocok(t) && t.tanggal < (periode === 'all' ? '' : periode)) saldo += t.tipe === 'Masuk' ? t.nominal : -t.nominal; });
  const saldoAwal = saldo;
  const isi = urut.filter(cocok);

  const N = (v, s) => ({ v, t: 'n', s });
  const rows = [
    [{ v: 'Laporan Kas ' + APP_CONFIG.APP_NAME + ' — ' + APP_CONFIG.SCHOOL_NAME, s: 5 }],
    [{ v: 'Periode: ' + label, s: 7 }],
    [{ v: 'Diunduh: ' + new Date().toLocaleString('id-ID', { dateStyle: 'long', timeStyle: 'short' }) + ' · Penanggung jawab: ' + namaPJ(), s: 7 }],
    [],
    ['No', 'Tanggal', 'Kategori', 'Keterangan', 'Penyetor / Penerima', 'Pemasukan (Rp)', 'Pengeluaran (Rp)', 'Saldo (Rp)'].map((v) => ({ v, s: 1 }))
  ];
  if (periode !== 'all') rows.push([{ v: '', s: 4 }, { v: '', s: 4 }, { v: 'Saldo awal periode', s: 4 }, { v: '', s: 4 }, { v: '', s: 4 }, { v: '', s: 4 }, { v: '', s: 4 }, N(saldoAwal, 6)]);
  let masuk = 0, keluar = 0;
  const perKat = {};
  isi.forEach((t, i) => {
    const m = t.tipe === 'Masuk';
    saldo += m ? t.nominal : -t.nominal;
    if (m) masuk += t.nominal; else keluar += t.nominal;
    const k = katOf(t.kategoriId).nama;
    const key = t.tipe + '|' + k;
    perKat[key] = perKat[key] || { tipe: t.tipe, nama: k, n: 0, sum: 0 };
    perKat[key].n++; perKat[key].sum += t.nominal;
    rows.push([N(i + 1, 9), { v: t.tanggal, t: 'd' }, k, t.keterangan || '', t.pihak || '',
      m ? N(t.nominal, 8) : { v: '', s: 2 }, m ? { v: '', s: 2 } : N(t.nominal, 9), N(saldo, 2)]);
  });
  rows.push([{ v: '', s: 4 }, { v: '', s: 4 }, { v: 'JUMLAH', s: 4 }, { v: isi.length + ' transaksi', s: 4 }, { v: '', s: 4 }, N(masuk, 6), N(keluar, 6), N(saldo, 6)]);
  rows.push([]);
  rows.push([null, null, null, null, null, null, { v: 'Saldo akhir', s: 4 }, N(saldo, 6)]);

  const rekap = [
    [{ v: 'Rekap per Kategori — ' + label, s: 5 }], [],
    ['Tipe', 'Kategori', 'Jumlah Transaksi', 'Total (Rp)'].map((v) => ({ v, s: 1 }))
  ];
  const daftar = Object.values(perKat).sort((a, b) => (a.tipe === b.tipe ? b.sum - a.sum : a.tipe === 'Masuk' ? -1 : 1));
  ['Masuk', 'Keluar'].forEach((tp) => {
    const grup = daftar.filter((x) => x.tipe === tp);
    grup.forEach((x) => rekap.push([tp === 'Masuk' ? 'Pemasukan' : 'Pengeluaran', x.nama, N(x.n, 9), N(x.sum, tp === 'Masuk' ? 8 : 9)]));
    rekap.push([{ v: 'Total ' + (tp === 'Masuk' ? 'Pemasukan' : 'Pengeluaran'), s: 4 }, { v: '', s: 4 },
      N(grup.reduce((a, x) => a + x.n, 0), 6), N(grup.reduce((a, x) => a + x.sum, 0), 6)]);
    rekap.push([]);
  });
  rekap.push([{ v: 'Saldo akhir', s: 4 }, { v: '', s: 4 }, { v: '', s: 4 }, N(saldo, 6)]);

  return Xlsx.build([
    { name: 'Laporan', rows, cols: [6, 13, 24, 42, 24, 16, 16, 16], freezeRow: 5, merges: ['A1:H1', 'A2:H2', 'A3:H3'] },
    { name: 'Rekap Kategori', rows: rekap, cols: [14, 32, 17, 17], merges: ['A1:D1'] }
  ]);
}

// ============================================================================
// PENGATURAN
// ============================================================================
Screens.pengaturan = function () {
  const header = hdrSimple('Pengaturan');
  const tema = Store.get('tema', 'sistem');
  const temaBtn = (val, ic, label) => h('button', {
    type: 'button', 'aria-pressed': String(tema === val), onclick: () => { App.setTheme(val); render(); }
  }, icon(ic), label);

  const item = (ic, title, sub, fn, cls) => h('button', { type: 'button', class: 'menu-item ' + (cls || ''), onclick: fn },
    h('span', { class: 'tx-icon' }, icon(ic)),
    h('span', { class: 'mi-text' }, h('b', null, title), sub ? h('small', null, sub) : null),
    cls === 'danger' ? null : icon('chevron-right'));

  const tampilan = h('section', { class: 'section' },
    h('div', { class: 'section-head' }, h('h2', null, 'Tampilan')),
    h('div', { class: 'seg seg-3', role: 'group', 'aria-label': 'Pilih tema', style: { marginBottom: 0 } },
      temaBtn('terang', 'sun', 'Terang'), temaBtn('gelap', 'moon', 'Gelap'), temaBtn('sistem', 'phone', 'Ikuti HP')));

  const sections = [header, tampilan];

  if (isAdmin()) {
    sections.push(h('section', { class: 'section' },
      h('div', { class: 'section-head' }, h('h2', null, 'Kelola')),
      h('div', { class: 'card menu' },
        item('users', 'Penanggung Jawab', namaPJ() + ' · ketuk untuk mengganti', () => ProfilForm.open()),
        item('tag', 'Kelola Kategori', 'Tambah, ubah, urutkan kategori', () => go('#/kategori')),
        item('key', 'Ganti PIN', 'PIN untuk masuk sebagai Admin', () => Pin.show({ mode: 'ganti' })))));

    sections.push(h('section', { class: 'section' },
      h('div', { class: 'section-head' }, h('h2', null, 'Link Kepala Sekolah')),
      h('div', { class: 'card menu' },
        item('link', 'Salin Link Kepsek', 'Kirim ke Kepala Sekolah lewat WhatsApp', App.copyKepsekLink),
        item('refresh', 'Buat Link Baru', 'Link lama langsung tidak berlaku', App.resetKepsekLink)),
      h('p', { class: 'hint' }, 'Link Kepsek bisa dibuka tanpa PIN dan hanya untuk melihat. Buat link baru jika link lama tersebar ke orang lain.')));

    sections.push(h('section', { class: 'section' },
      h('div', { class: 'card menu' }, item('logout', 'Keluar', 'PIN diminta lagi saat membuka aplikasi', App.logout, 'danger'))));
  } else {
    sections.push(h('section', { class: 'section' },
      h('div', { class: 'card menu' },
        item('lock', 'Masuk sebagai Admin', 'Khusus pengurus SKIL Guru (pakai PIN)', App.leavePantau),
        item('logout', 'Keluar dari Mode Pantau', 'Link Kepsek perlu dibuka lagi', App.leavePantau, 'danger'))));
  }

  if (Api.isDemo) {
    sections.push(h('section', { class: 'section' },
      h('div', { class: 'card menu' }, item('refresh', 'Reset Data Demo', 'Kembalikan data contoh & PIN 1234', () => { DemoServer.reset(); Session.clear(); location.hash = ''; location.reload(); }))));
  }

  sections.push(h('p', { class: 'app-info' }, APP_CONFIG.APP_FULL_NAME + ' · ' + APP_CONFIG.SCHOOL_NAME, h('br'), 'Versi ' + APP_CONFIG.VERSION + (Api.isDemo ? ' · Mode Demo' : '')),
    h('p', { class: 'credit' }, 'Dikembangkan oleh ', h('b', null, APP_CONFIG.PEMBUAT)));
  return sections;
};

// ============================================================================
// KELOLA KATEGORI
// ============================================================================
Screens.kategori = function () {
  if (!isAdmin()) { go('#/pengaturan'); return []; }
  const header = hdrSimple('Kelola Kategori', { back: true });
  const d = State.data;
  if (!d) return [header, State.error ? errorBox() : skeletonList(6)];

  const group = (tipe) => {
    const list = d.kategori.filter((k) => k.tipe === tipe);
    return h('section', { class: 'section' },
      h('div', { class: 'section-head' }, h('h2', null, tipe === 'Masuk' ? 'Kategori Uang Masuk' : 'Kategori Pengeluaran'),
        h('button', { type: 'button', class: 'link-btn', onclick: () => KatForm.open({ tipe }) }, icon('plus'), 'Tambah')),
      h('div', { class: 'card' }, list.map((k, i) => {
        const sw = h('input', { type: 'checkbox', role: 'switch', 'aria-label': (k.aktif ? 'Nonaktifkan ' : 'Aktifkan ') + k.nama });
        sw.checked = k.aktif;
        sw.addEventListener('change', () => KatForm.save(d.kategori.map((x) => (x.id === k.id ? { ...x, aktif: sw.checked } : x)), sw));
        return h('div', { class: 'kat-row' + (k.aktif ? '' : ' off') },
          katIcon(k),
          h('span', { class: 'nm' }, k.nama, h('small', null, k.aktif ? 'Aktif' : 'Nonaktif — tidak muncul di form')),
          h('button', { type: 'button', class: 'mini-btn', 'aria-label': 'Naikkan ' + k.nama, disabled: i === 0, onclick: () => KatForm.move(k, -1) }, icon('chevron-up')),
          h('button', { type: 'button', class: 'mini-btn', 'aria-label': 'Turunkan ' + k.nama, disabled: i === list.length - 1, onclick: () => KatForm.move(k, 1) }, icon('chevron-down')),
          h('button', { type: 'button', class: 'mini-btn', 'aria-label': 'Ubah ' + k.nama, onclick: () => KatForm.open({ edit: k }) }, icon('pencil')),
          h('label', { class: 'switch' }, sw, h('span')));
      })));
  };
  return [header, group('Masuk'), group('Keluar'),
    h('p', { class: 'hint', style: { padding: '0 20px' } }, 'Kategori tidak bisa dihapus agar riwayat lama tetap terbaca. Nonaktifkan saja jika tidak dipakai lagi.')];
};
