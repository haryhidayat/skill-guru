/**
 * SKIL GURU v2 — UTILITAS
 * Semua teks dari data dimasukkan lewat textContent (aman dari XSS).
 */

/** Pembuat elemen DOM: h('div', {class:'x', onclick: fn}, 'teks', anak...) */
function h(tag, attrs, ...children) {
  const el = document.createElement(tag);
  if (attrs) {
    for (const [k, v] of Object.entries(attrs)) {
      if (v === null || v === undefined || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
      else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
      else if (k === 'dataset') Object.assign(el.dataset, v);
      else if (v === true) el.setAttribute(k, '');
      else el.setAttribute(k, String(v));
    }
  }
  appendKids(el, children);
  return el;
}

function appendKids(el, kids) {
  for (const c of kids.flat(Infinity)) {
    if (c === null || c === undefined || c === false) continue;
    el.appendChild(c instanceof Node ? c : document.createTextNode(String(c)));
  }
}

/** Ganti isi elemen; null/false/undefined diabaikan (bukan jadi teks "null") */
function fill(el, ...kids) { el.replaceChildren(); appendKids(el, kids); return el; }

const Fmt = {
  angka(n) { return new Intl.NumberFormat('id-ID').format(Math.round(Number(n) || 0)); },
  rupiah(n) { const v = Math.round(Number(n) || 0); return (v < 0 ? '−Rp ' : 'Rp ') + Fmt.angka(Math.abs(v)); },
  /** 'yyyy-mm-dd' → Date lokal (tanpa geser zona waktu) */
  parse(ymd) { const [y, m, d] = String(ymd).split('-').map(Number); return new Date(y, (m || 1) - 1, d || 1); },
  tanggal(ymd, opsi) {
    const d = Fmt.parse(ymd);
    if (isNaN(d)) return String(ymd || '-');
    return d.toLocaleDateString('id-ID', opsi || { day: 'numeric', month: 'short', year: 'numeric' });
  },
  tanggalPanjang(ymd) { return Fmt.tanggal(ymd, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }); },
  bulan(ym) { return Fmt.parse(ym + '-01').toLocaleDateString('id-ID', { month: 'long', year: 'numeric' }); },
  jam(iso) {
    const d = new Date(iso);
    return isNaN(d) ? '' : d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }).replace(':', '.') + ' WIB';
  },
  /** Tanggal hari ini menurut jam HP (bukan UTC) */
  hariIni() { const d = new Date(); return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-'); },
  kemarin() { const d = new Date(); d.setDate(d.getDate() - 1); return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-'); },
  labelGrup(ymd) {
    if (ymd === Fmt.hariIni()) return 'Hari ini';
    if (ymd === Fmt.kemarin()) return 'Kemarin';
    return Fmt.tanggal(ymd, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
  },
  sapaan() {
    const j = new Date().getHours();
    if (j < 11) return 'Selamat Pagi';
    if (j < 15) return 'Selamat Siang';
    if (j < 18) return 'Selamat Sore';
    return 'Selamat Malam';
  },
  ukuran(bytes) { return bytes > 1048576 ? (bytes / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(bytes / 1024)) + ' KB'; }
};

/** Angka → kata Bahasa Indonesia */
function terbilang(n) {
  n = Math.floor(Math.abs(Number(n) || 0));
  if (n === 0) return 'nol';
  const a = ['', 'satu', 'dua', 'tiga', 'empat', 'lima', 'enam', 'tujuh', 'delapan', 'sembilan', 'sepuluh', 'sebelas'];
  const f = (x) => {
    if (x < 12) return ' ' + a[x];
    if (x < 20) return f(x - 10) + ' belas';
    if (x < 100) return f(Math.floor(x / 10)) + ' puluh' + f(x % 10);
    if (x < 200) return ' seratus' + f(x - 100);
    if (x < 1000) return f(Math.floor(x / 100)) + ' ratus' + f(x % 100);
    if (x < 2000) return ' seribu' + f(x - 1000);
    if (x < 1e6) return f(Math.floor(x / 1000)) + ' ribu' + f(x % 1000);
    if (x < 1e9) return f(Math.floor(x / 1e6)) + ' juta' + f(x % 1e6);
    if (x < 1e12) return f(Math.floor(x / 1e9)) + ' miliar' + f(x % 1e9);
    return '';
  };
  return f(n).replace(/\s+/g, ' ').trim();
}

const Store = {
  get(k, def) { try { const v = localStorage.getItem('skil_' + k); return v === null ? def : v; } catch (e) { return def; } },
  set(k, v) { try { localStorage.setItem('skil_' + k, v); } catch (e) { /* abaikan */ } },
  del(k) { try { localStorage.removeItem('skil_' + k); } catch (e) { /* abaikan */ } }
};

function uuid() {
  if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
  return 'r' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
}

function debounce(fn, ms) {
  let t;
  return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), ms); };
}

/** Notifikasi singkat di atas navigasi bawah */
function toast(pesan, tipe = 'success') {
  const zone = document.getElementById('toast-zone');
  const el = h('div', { class: 'toast ' + tipe, role: tipe === 'error' ? 'alert' : 'status' },
    icon(tipe === 'error' ? 'alert' : tipe === 'info' ? 'info' : 'check-circle'), h('span', null, pesan));
  zone.appendChild(el);
  const tutup = () => { el.classList.add('out'); setTimeout(() => el.remove(), 180); };
  el.addEventListener('click', tutup);
  setTimeout(tutup, tipe === 'error' ? 5000 : 3000);
}

/** Kompres foto di HP: lebar maks 1080 px, JPEG, latar putih (untuk PNG transparan) */
function kompresFoto(file) {
  return new Promise((resolve, reject) => {
    if (!file || !/^image\//.test(file.type)) return reject(new Error('File harus berupa foto/gambar.'));
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      const max = APP_CONFIG.FOTO.MAX_WIDTH;
      const skala = Math.min(1, max / Math.max(img.width, img.height));
      const w = Math.round(img.width * skala), hgt = Math.round(img.height * skala);
      const c = document.createElement('canvas');
      c.width = w; c.height = hgt;
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, w, hgt);
      ctx.drawImage(img, 0, 0, w, hgt);
      const dataUrl = c.toDataURL('image/jpeg', APP_CONFIG.FOTO.QUALITY);
      const base64 = dataUrl.split(',')[1];
      resolve({ dataUrl, base64, ukuranAsli: file.size, ukuran: Math.round(base64.length * 0.75), nama: file.name });
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Foto tidak bisa dibaca. Coba foto lain.')); };
    img.src = url;
  });
}

/** Salin teks ke clipboard (dengan cadangan untuk browser lama) */
async function salinTeks(teks) {
  try { await navigator.clipboard.writeText(teks); return true; } catch (e) {
    const ta = h('textarea', { style: { position: 'fixed', opacity: '0' } });
    ta.value = teks; document.body.appendChild(ta); ta.select();
    let ok = false; try { ok = document.execCommand('copy'); } catch (e2) { ok = false; }
    ta.remove(); return ok;
  }
}
