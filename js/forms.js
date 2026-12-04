/**
 * SKIL GURU v2 — LEMBAR BAWAH & FORM (Catat/Ubah transaksi, Hapus, Kategori)
 */

// ============================================================================
// LEMBAR BAWAH (bottom sheet) — tombol Kembali HP menutup lembar
// ============================================================================
const Sheet = {
  isOpen: false,
  pushed: false,
  _popResolve: null,
  _lastFocus: null,

  open({ title, body, foot, dialog = false, onClose }) {
    const sheet = document.getElementById('sheet');
    const backdrop = document.getElementById('sheet-backdrop');
    this._onClose = onClose;
    this._lastFocus = document.activeElement;
    sheet.className = 'sheet' + (dialog ? ' dialog' : '');
    sheet.setAttribute('aria-label', title);
    fill(sheet, 
      h('div', { class: 'sheet-handle', 'aria-hidden': 'true' }),
      h('div', { class: 'sheet-head' }, h('h2', null, title),
        h('button', { type: 'button', class: 'sheet-close', 'aria-label': 'Tutup', onclick: () => this.close() }, icon('x'))),
      h('div', { class: 'sheet-body' }, body),
      foot ? h('div', { class: 'sheet-foot' }, foot) : null);
    sheet.hidden = false;
    backdrop.hidden = false;
    backdrop.onclick = () => this.close();
    document.body.style.overflow = 'hidden';
    if (!this.isOpen) { history.pushState({ sheet: true }, ''); this.pushed = true; }
    this.isOpen = true;
    setTimeout(() => { const f = sheet.querySelector('[autofocus]') || sheet.querySelector('.sheet-close'); f && f.focus({ preventScroll: true }); }, 280);
  },

  /** Tutup lembar. Mengembalikan Promise yang selesai setelah riwayat browser ikut mundur. */
  close(fromPop = false) {
    if (!this.isOpen) return Promise.resolve();
    this.isOpen = false;
    const sheet = document.getElementById('sheet');
    const backdrop = document.getElementById('sheet-backdrop');
    sheet.classList.add('closing');
    setTimeout(() => { sheet.hidden = true; backdrop.hidden = true; sheet.classList.remove('closing'); fill(sheet); }, 170);
    document.body.style.overflow = '';
    if (this._onClose) this._onClose();
    if (this._lastFocus && this._lastFocus.focus) this._lastFocus.focus({ preventScroll: true });
    if (!fromPop && this.pushed) {
      this.pushed = false;
      return new Promise((resolve) => { this._popResolve = resolve; history.back(); setTimeout(resolve, 400); });
    }
    this.pushed = false;
    return Promise.resolve();
  },

  onPopState() {
    if (this._popResolve) { const r = this._popResolve; this._popResolve = null; r(); return true; }
    if (this.isOpen) { this.pushed = false; this.close(true); return true; }
    return false;
  }
};

// ============================================================================
// FORM CATAT / UBAH TRANSAKSI
// ============================================================================
const FormTrx = {
  open({ tipe, edit } = {}) {
    if (!isAdmin()) return;
    if (!State.data) { toast('Data belum dimuat. Tunggu sebentar.', 'info'); return; }
    const f = edit ? {
      mode: 'edit', id: edit.id, tipe: edit.tipe, kategoriId: edit.kategoriId, nominal: edit.nominal, pihak: edit.pihak,
      tanggal: edit.tanggal, keterangan: edit.keterangan, urlBukti: edit.urlBukti, foto: null, hapusFoto: false
    } : {
      mode: 'baru', tipe: tipe || 'Keluar', kategoriId: '', nominal: 0, pihak: '', tanggal: Fmt.hariIni(),
      keterangan: '', urlBukti: '', foto: null, hapusFoto: false, requestId: uuid()
    };
    const els = {};

    // --- Tipe (Masuk/Keluar) ---
    const segBtn = (val, ic, label) => h('button', {
      type: 'button', class: val === 'Masuk' ? 'masuk' : 'keluar', 'aria-pressed': String(f.tipe === val),
      onclick: () => {
        if (f.tipe === val) return;
        f.tipe = val;
        if (katOf(f.kategoriId).tipe !== val) f.kategoriId = '';
        els.seg.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.textContent.includes(val === 'Masuk' ? 'Masuk' : 'Pengeluaran'))));
        drawKategori(); drawPihak();
        els.pihakLabel.firstChild.textContent = val === 'Masuk' ? 'Penyetor' : 'Penerima';
        submitBtn.classList.toggle('btn-danger', val === 'Keluar');
      }
    }, icon(ic), label);
    els.seg = h('div', { class: 'seg', role: 'group', 'aria-label': 'Jenis transaksi' },
      segBtn('Masuk', 'arrow-in', 'Uang Masuk'), segBtn('Keluar', 'arrow-out', 'Pengeluaran'));

    // --- 1. Kategori ---
    els.katGrid = h('div', { class: 'kat-grid', role: 'radiogroup', 'aria-label': 'Kategori' });
    const fKat = h('div', { class: 'field' }, h('div', { class: 'label', id: 'lbl-kat' }, 'Kategori', h('span', null, 'wajib')), els.katGrid,
      h('div', { class: 'field-error' }, 'Pilih salah satu kategori.'));
    function drawKategori() {
      const list = State.data.kategori.filter((k) => k.tipe === f.tipe && (k.aktif || k.id === f.kategoriId));
      fill(els.katGrid, ...list.map((k) => h('button', {
        type: 'button', class: 'kat-opt', role: 'radio', 'aria-checked': String(f.kategoriId === k.id),
        onclick: (e) => {
          f.kategoriId = k.id;
          els.katGrid.querySelectorAll('.kat-opt').forEach((b) => b.setAttribute('aria-checked', String(b === e.currentTarget)));
          fKat.classList.remove('invalid');
        }
      }, katIcon(k), k.nama)));
    }

    // --- 2. Nominal ---
    els.nominal = h('input', { class: 'input num', id: 'f-nominal', inputmode: 'numeric', autocomplete: 'off', placeholder: '0', 'aria-describedby': 'f-terbilang' });
    els.terbilang = h('div', { class: 'terbilang', id: 'f-terbilang', 'aria-live': 'polite' });
    const setNominal = (n) => {
      f.nominal = Math.min(Number(n) || 0, 99999999999);
      els.nominal.value = f.nominal ? Fmt.angka(f.nominal) : '';
      els.terbilang.textContent = f.nominal ? terbilang(f.nominal) + ' rupiah' : '';
      if (f.nominal > 0) fNom.classList.remove('invalid');
    };
    els.nominal.addEventListener('input', () => setNominal(els.nominal.value.replace(/\D/g, '')));
    const fNom = h('div', { class: 'field' },
      h('label', { class: 'label', for: 'f-nominal' }, 'Nominal', h('span', null, 'wajib')),
      h('div', { class: 'money' }, h('span', { class: 'prefix', 'aria-hidden': 'true' }, 'Rp'), els.nominal),
      els.terbilang,
      h('div', { class: 'quick-amt' }, [50000, 100000, 150000, 200000].map((v) => h('button', { type: 'button', onclick: () => setNominal(v) }, Fmt.rupiah(v))),
        h('button', { type: 'button', onclick: () => setNominal(0) }, 'Hapus')),
      h('div', { class: 'field-error' }, 'Nominal harus lebih dari 0.'));

    // --- 3. Penyetor / Penerima ---
    els.pihak = h('input', { class: 'input', id: 'f-pihak', list: 'dl-pihak', maxlength: '100', autocomplete: 'off', placeholder: 'Contoh: Guru Ibu-ibu / Pak Budi', enterkeyhint: 'next' });
    els.datalist = h('datalist', { id: 'dl-pihak' });
    els.pihakLabel = h('label', { class: 'label', for: 'f-pihak' }, f.tipe === 'Masuk' ? 'Penyetor' : 'Penerima', h('span', null, 'opsional'));
    function drawPihak() {
      const count = {};
      State.data.transaksi.filter((t) => t.tipe === f.tipe && t.pihak).forEach((t) => { count[t.pihak] = (count[t.pihak] || 0) + 1; });
      fill(els.datalist, ...Object.keys(count).sort((a, b) => count[b] - count[a]).slice(0, 60).map((n) => h('option', { value: n })));
    }
    const fPihak = h('div', { class: 'field' }, els.pihakLabel, els.pihak, els.datalist);

    // --- 4. Tanggal ---
    els.tanggal = h('input', { class: 'input', id: 'f-tanggal', type: 'date', max: Fmt.hariIni() });
    const fTgl = h('div', { class: 'field' }, h('label', { class: 'label', for: 'f-tanggal' }, 'Tanggal', h('span', null, 'wajib')), els.tanggal,
      h('div', { class: 'field-error' }, 'Tanggal wajib diisi.'));

    // --- 5. Keterangan ---
    els.ket = h('textarea', { class: 'textarea', id: 'f-ket', maxlength: '300', rows: '3', placeholder: 'Contoh: Jenguk anaknya Bu Ani di RS' });
    const counter = h('span', null, '0/300');
    els.ket.addEventListener('input', () => { counter.textContent = els.ket.value.length + '/300'; if (els.ket.value.trim()) fKet.classList.remove('invalid'); });
    const fKet = h('div', { class: 'field' }, h('label', { class: 'label', for: 'f-ket' }, 'Keterangan', counter), els.ket,
      h('div', { class: 'field-error' }, 'Keterangan wajib diisi.'));

    // --- 6. Foto ---
    const inCam = h('input', { type: 'file', accept: 'image/*', capture: 'environment', hidden: true });
    const inGal = h('input', { type: 'file', accept: 'image/*', hidden: true });
    els.fotoBox = h('div');
    const onFile = async (input) => {
      const file = input.files && input.files[0];
      input.value = '';
      if (!file) return;
      fill(els.fotoBox, h('div', { class: 'photo-preview' }, h('span', { class: 'spinner', style: { color: 'var(--primary)' } }), h('span', { class: 'info' }, 'Mengompres foto…')));
      try { f.foto = await kompresFoto(file); f.hapusFoto = false; } catch (err) { f.foto = null; toast(err.message, 'error'); }
      drawFoto();
    };
    inCam.addEventListener('change', () => onFile(inCam));
    inGal.addEventListener('change', () => onFile(inGal));
    function drawFoto() {
      const pick = h('div', { class: 'photo-pick' },
        h('button', { type: 'button', class: 'btn btn-ghost', onclick: () => inCam.click() }, icon('camera'), 'Kamera'),
        h('button', { type: 'button', class: 'btn btn-ghost', onclick: () => inGal.click() }, icon('image'), 'Galeri'));
      if (f.foto) {
        fill(els.fotoBox, h('div', { class: 'photo-preview' },
          h('img', { src: f.foto.dataUrl, alt: 'Pratinjau foto bukti' }),
          h('span', { class: 'info' }, h('b', null, 'Foto siap dikirim'), Fmt.ukuran(f.foto.ukuranAsli) + ' → ' + Fmt.ukuran(f.foto.ukuran)),
          h('button', { type: 'button', class: 'icon-only', 'aria-label': 'Hapus foto', onclick: () => { f.foto = null; drawFoto(); } }, icon('trash'))));
      } else if (f.urlBukti && !f.hapusFoto) {
        fill(els.fotoBox, h('div', { class: 'photo-preview' },
          h('img', { src: f.urlBukti, alt: 'Foto bukti tersimpan', referrerpolicy: 'no-referrer' }),
          h('span', { class: 'info' }, h('b', null, 'Foto tersimpan'), 'Pilih foto baru untuk mengganti'),
          h('button', { type: 'button', class: 'icon-only', 'aria-label': 'Hapus foto tersimpan', onclick: () => { f.hapusFoto = true; drawFoto(); } }, icon('trash'))), h('div', { style: { height: '10px' } }), pick);
      } else {
        fill(els.fotoBox, pick, f.hapusFoto ? h('p', { class: 'hint' }, 'Foto lama akan dihapus saat disimpan.') : null);
      }
    }
    const fFoto = h('div', { class: 'field' }, h('div', { class: 'label' }, 'Foto Bukti', h('span', null, 'opsional')), els.fotoBox, inCam, inGal);

    // --- Galat kirim ---
    els.alert = h('div', { role: 'alert' });

    // --- Isi nilai awal ---
    drawKategori(); drawPihak(); drawFoto();
    setNominal(f.nominal);
    els.pihak.value = f.pihak || '';
    els.tanggal.value = f.tanggal;
    els.ket.value = f.keterangan || '';
    counter.textContent = els.ket.value.length + '/300';

    const submitBtn = h('button', { type: 'submit', form: 'form-trx', class: 'btn btn-primary btn-block' + (f.tipe === 'Keluar' ? ' btn-danger' : '') }, icon('check'), f.mode === 'edit' ? 'Simpan Perubahan' : 'Simpan');
    const form = h('form', { id: 'form-trx', novalidate: true, onsubmit: (e) => { e.preventDefault(); submit(); } },
      els.alert, els.seg, fKat, fNom, fPihak, fTgl, fKet, fFoto);

    function validate() {
      const bad = [];
      fKat.classList.toggle('invalid', !f.kategoriId); if (!f.kategoriId) bad.push(fKat);
      fNom.classList.toggle('invalid', !(f.nominal > 0)); if (!(f.nominal > 0)) bad.push(fNom);
      fTgl.classList.toggle('invalid', !els.tanggal.value); if (!els.tanggal.value) bad.push(fTgl);
      fKet.classList.toggle('invalid', !els.ket.value.trim()); if (!els.ket.value.trim()) bad.push(fKet);
      if (bad.length) {
        bad[0].scrollIntoView({ behavior: 'smooth', block: 'center' });
        const inp = bad[0].querySelector('input, textarea, button'); inp && inp.focus({ preventScroll: true });
      }
      return !bad.length;
    }

    let sending = false;
    async function submit() {
      if (sending || !validate()) return;
      sending = true;
      fill(els.alert);
      submitBtn.disabled = true;
      fill(submitBtn, h('span', { class: 'spinner' }), 'Menyimpan…');
      const payload = {
        id: f.id, tipe: f.tipe, kategoriId: f.kategoriId, nominal: f.nominal, pihak: els.pihak.value.trim(),
        tanggal: els.tanggal.value, keterangan: els.ket.value.trim(),
        fileBase64: f.foto ? f.foto.base64 : '', hapusFoto: f.hapusFoto
      };
      try {
        const res = f.mode === 'edit' ? await Api.updateTransaction(payload) : await Api.saveTransaction(payload, f.requestId);
        await Sheet.close();
        toast(res.message || 'Tersimpan.');
        await App.loadData({ silent: true });
        go('#/trx/' + encodeURIComponent(res.data.id) + (f.mode === 'baru' ? '?baru=1' : ''), { replace: f.mode === 'edit' });
      } catch (err) {
        if (err.code === 'AUTH') { await Sheet.close(); App.authFailed(err.message); return; }
        const jaringan = err.code === 'NETWORK';
        fill(els.alert, h('div', { class: 'alert ' + (jaringan ? 'alert-warn' : 'alert-error') }, icon('alert'),
          h('span', null, h('b', null, 'Belum tersimpan. '), err.message, jaringan ? ' Isian Anda tetap aman di sini.' : '')));
        els.alert.scrollIntoView({ behavior: 'smooth', block: 'start' });
        submitBtn.disabled = false;
        fill(submitBtn, icon('refresh'), 'Coba Lagi');
      } finally {
        sending = false;
      }
    }

    Sheet.open({ title: f.mode === 'edit' ? 'Ubah Transaksi' : 'Catat Transaksi', body: form, foot: submitBtn });
  },

  confirmDelete(t) {
    const kat = katOf(t.kategoriId);
    const btn = h('button', { type: 'button', class: 'btn btn-danger', style: { flex: 1 } }, icon('trash'), 'Ya, Hapus');
    const alert = h('div', { role: 'alert' });
    btn.addEventListener('click', async () => {
      btn.disabled = true; fill(btn, h('span', { class: 'spinner' }), 'Menghapus…');
      try {
        const res = await Api.deleteTransaction(t.id);
        await Sheet.close();
        toast(res.message || 'Transaksi dihapus.');
        await App.loadData({ silent: true });
        go('#/riwayat', { replace: true });
      } catch (err) {
        if (err.code === 'AUTH') { await Sheet.close(); App.authFailed(err.message); return; }
        fill(alert, h('div', { class: 'alert alert-error' }, icon('alert'), h('span', null, err.message)));
        btn.disabled = false; fill(btn, icon('refresh'), 'Coba Lagi');
      }
    });
    Sheet.open({
      title: 'Hapus transaksi?', dialog: true,
      body: h('div', null, alert,
        h('div', { class: 'card', style: { padding: '14px', display: 'flex', gap: '12px', alignItems: 'center' } },
          katIcon(kat),
          h('div', { style: { flex: 1, minWidth: 0 } }, h('b', null, kat.nama), h('div', { class: 'tx-sub' }, Fmt.tanggal(t.tanggal) + ' · ' + t.keterangan)),
          h('b', { class: 'num ' + (t.tipe === 'Masuk' ? 'in' : 'out') }, Fmt.rupiah(t.nominal))),
        h('p', { class: 'hint', style: { marginTop: '12px' } }, 'Saldo akan dihitung ulang. Catatan tetap tersimpan di log spreadsheet untuk keperluan audit.')),
      foot: h('div', { style: { display: 'flex', gap: '10px' } },
        h('button', { type: 'button', class: 'btn btn-ghost', style: { flex: 1 }, onclick: () => Sheet.close() }, 'Batal'), btn)
    });
  }
};

// ============================================================================
// FORM KATEGORI
// ============================================================================
const KatForm = {
  saving: false,

  async save(list, controlEl) {
    if (this.saving) return false;
    this.saving = true;
    if (controlEl) controlEl.disabled = true;
    try {
      const res = await Api.saveKategori(list.map((k, i) => ({ ...k, urutan: k.urutan || i + 1 })));
      State.data.kategori = res.data.kategori;
      App.indexKategori();
      toast(res.message || 'Kategori disimpan.');
      App.loadData({ silent: true });
      return true;
    } catch (err) {
      if (err.code === 'AUTH') { App.authFailed(err.message); return false; }
      toast(err.message, 'error');
      return false;
    } finally {
      this.saving = false;
      if (location.hash.startsWith('#/kategori')) render();
    }
  },

  move(k, dir) {
    const list = State.data.kategori.filter((x) => x.tipe === k.tipe);
    const i = list.findIndex((x) => x.id === k.id);
    const j = i + dir;
    if (j < 0 || j >= list.length) return;
    [list[i], list[j]] = [list[j], list[i]];
    list.forEach((x, n) => { x.urutan = n + 1; });
    const lain = State.data.kategori.filter((x) => x.tipe !== k.tipe);
    this.save([...lain, ...list].map((x) => ({ ...x })));
  },

  open({ tipe, edit } = {}) {
    const f = edit ? { ...edit } : { id: '', nama: '', tipe: tipe || 'Keluar', ikon: 'tag', warna: WARNA_KATEGORI[0], aktif: true };
    const nama = h('input', { class: 'input', id: 'k-nama', maxlength: '40', value: f.nama, placeholder: 'Contoh: Bantuan Bencana', autofocus: !edit });
    const preview = h('div');
    const drawPreview = () => fill(preview, h('div', { class: 'card', style: { padding: '12px', display: 'flex', gap: '12px', alignItems: 'center' } },
      katIcon(f), h('b', null, nama.value.trim() || 'Nama kategori')));
    nama.addEventListener('input', drawPreview);

    const iconGrid = h('div', { class: 'icon-grid', role: 'radiogroup', 'aria-label': 'Ikon' }, IKON_KATEGORI.map((ic) => h('button', {
      type: 'button', role: 'radio', 'aria-checked': String(f.ikon === ic), 'aria-label': 'Ikon ' + ic,
      onclick: (e) => { f.ikon = ic; iconGrid.querySelectorAll('button').forEach((b) => b.setAttribute('aria-checked', String(b === e.currentTarget))); drawPreview(); }
    }, icon(ic))));
    const colorGrid = h('div', { class: 'color-grid', role: 'radiogroup', 'aria-label': 'Warna' }, WARNA_KATEGORI.map((c) => h('button', {
      type: 'button', role: 'radio', 'aria-checked': String(f.warna === c), 'aria-label': 'Warna ' + c, style: { background: c },
      onclick: (e) => { f.warna = c; colorGrid.querySelectorAll('button').forEach((b) => b.setAttribute('aria-checked', String(b === e.currentTarget))); drawPreview(); }
    })));

    const seg = edit ? null : h('div', { class: 'seg', role: 'group', 'aria-label': 'Jenis kategori' },
      ['Masuk', 'Keluar'].map((t) => h('button', {
        type: 'button', class: t === 'Masuk' ? 'masuk' : 'keluar', 'aria-pressed': String(f.tipe === t),
        onclick: (e) => { f.tipe = t; seg.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b === e.currentTarget))); }
      }, icon(t === 'Masuk' ? 'arrow-in' : 'arrow-out'), t === 'Masuk' ? 'Uang Masuk' : 'Pengeluaran')));

    const err = h('div', { class: 'field-error' }, 'Nama kategori wajib diisi.');
    const fNama = h('div', { class: 'field' }, h('label', { class: 'label', for: 'k-nama' }, 'Nama Kategori'), nama, err);
    const btn = h('button', { type: 'button', class: 'btn btn-primary btn-block' }, icon('check'), edit ? 'Simpan Perubahan' : 'Tambah Kategori');
    btn.addEventListener('click', async () => {
      f.nama = nama.value.trim();
      if (!f.nama) { fNama.classList.add('invalid'); nama.focus(); return; }
      btn.disabled = true; fill(btn, h('span', { class: 'spinner' }), 'Menyimpan…');
      const list = State.data.kategori.map((x) => ({ ...x }));
      if (edit) { const i = list.findIndex((x) => x.id === f.id); list[i] = { ...list[i], nama: f.nama, ikon: f.ikon, warna: f.warna }; }
      else list.push({ ...f, urutan: list.filter((x) => x.tipe === f.tipe).length + 1 });
      const ok = await KatForm.save(list);
      if (ok) await Sheet.close();
      else { btn.disabled = false; fill(btn, icon('refresh'), 'Coba Lagi'); }
    });

    drawPreview();
    Sheet.open({
      title: edit ? 'Ubah Kategori' : 'Tambah Kategori',
      body: h('div', null, seg, fNama,
        h('div', { class: 'field' }, h('div', { class: 'label' }, 'Ikon'), iconGrid),
        h('div', { class: 'field' }, h('div', { class: 'label' }, 'Warna'), colorGrid),
        h('div', { class: 'field' }, h('div', { class: 'label' }, 'Pratinjau'), preview)),
      foot: btn
    });
  }
};

// ============================================================================
// FORM PENANGGUNG JAWAB (ganti nama saat pergantian Ketua SKIL)
// ============================================================================
const ProfilForm = {
  open() {
    const input = h('input', { class: 'input', id: 'p-nama', maxlength: '40', autocomplete: 'off', autofocus: true,
      value: namaPJ(), placeholder: 'Contoh: Bu Rina', enterkeyhint: 'done' });
    const fNama = h('div', { class: 'field' },
      h('label', { class: 'label', for: 'p-nama' }, 'Nama Penanggung Jawab'), input,
      h('div', { class: 'field-error' }, 'Nama minimal 2 huruf.'));
    const btn = h('button', { type: 'button', class: 'btn btn-primary btn-block' }, icon('check'), 'Simpan');
    const simpan = async () => {
      const nama = input.value.replace(/\s+/g, ' ').trim();
      if (nama.length < 2) { fNama.classList.add('invalid'); input.focus(); return; }
      if (nama === namaPJ()) { Sheet.close(); return; }
      btn.disabled = true; fill(btn, h('span', { class: 'spinner' }), 'Menyimpan…');
      try {
        const res = await Api.saveProfil(nama);
        State.data.pengurus = res.data.pengurus;
        toast(res.message || 'Tersimpan.');
        await Sheet.close();
        render();
      } catch (err) {
        if (err.code === 'AUTH') { Sheet.close(); App.authFailed(err.message); return; }
        toast(err.message, 'error');
        btn.disabled = false; fill(btn, icon('refresh'), 'Coba Lagi');
      }
    };
    btn.addEventListener('click', simpan);
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); simpan(); } });
    Sheet.open({
      title: 'Penanggung Jawab',
      body: h('div', null, fNama,
        h('p', { class: 'hint' }, 'Nama ini tampil di sapaan Beranda. Ganti jika Ketua SKIL berganti. PIN tidak ikut berubah — serahkan PIN ke pengurus baru atau ganti PIN di menu Ganti PIN.')),
      foot: btn
    });
  }
};
