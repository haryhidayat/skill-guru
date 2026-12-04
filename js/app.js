/**
 * SKIL GURU v2 — PENGENDALI APLIKASI
 * Router hash (#/beranda, #/riwayat, #/trx/ID, #/laporan, #/pengaturan, #/kategori),
 * sesi, tema, layar PIN, dan pemuatan data.
 */
const State = {
  data: null,
  peran: null,
  katMap: {},
  error: '',
  loading: false,
  hide: Store.get('sembunyi', '0') === '1',
  filter: { q: '', tipe: 'all', kat: 'all', bulan: 'all' },
  pinLama: null,
  navDepth: 0,
  scroll: {}
};

// ============================================================================
// ROUTER
// ============================================================================
function parseRoute() {
  const raw = (location.hash || '#/beranda').replace(/^#\/?/, '');
  const [path, query] = raw.split('?');
  const parts = path.split('/').filter(Boolean);
  return { name: parts[0] || 'beranda', arg: parts[1] ? decodeURIComponent(parts[1]) : '', query: new URLSearchParams(query || '') };
}

function go(hash, opts = {}) {
  if (opts.replace) { history.replaceState(null, '', hash); render(); return; }
  if (location.hash === hash) { render(); return; }
  State.navDepth++;
  location.hash = hash;
}

function goBack() {
  if (State.navDepth > 0) { State.navDepth--; history.back(); }
  else go(parseRoute().name === 'kategori' ? '#/pengaturan' : '#/riwayat', { replace: true });
}

let lastRouteKey = '';
function render() {
  if (document.getElementById('app').hidden) return;
  const r = parseRoute();
  const view = document.getElementById('view');
  const key = r.name + '/' + r.arg;
  const sameRoute = key === lastRouteKey;
  if (!sameRoute && lastRouteKey) State.scroll[lastRouteKey] = window.scrollY;

  let nodes;
  switch (r.name) {
    case 'riwayat': nodes = Screens.riwayat(); break;
    case 'trx': nodes = Screens.detail(r.arg, r.query.get('baru') === '1'); break;
    case 'laporan': nodes = Screens.laporan(); break;
    case 'pengaturan': nodes = Screens.pengaturan(); break;
    case 'kategori': nodes = Screens.kategori(); break;
    default: nodes = Screens.beranda();
  }
  const scrollY = sameRoute ? window.scrollY : (State.scroll[key] || 0);
  fill(view, ...[].concat(nodes));
  if (!sameRoute) {
    view.classList.remove('view-enter'); void view.offsetWidth; view.classList.add('view-enter');
    document.title = ({ beranda: 'Beranda', riwayat: 'Riwayat', trx: 'Struk Transaksi', laporan: 'Laporan', pengaturan: 'Pengaturan', kategori: 'Kategori' }[r.name] || 'Beranda') + ' — SKIL Guru';
  }
  window.scrollTo(0, r.name === 'trx' && !sameRoute ? 0 : scrollY);
  lastRouteKey = key;
  updateNav(r.name);
}

function updateNav(name) {
  const nav = document.getElementById('bottom-nav');
  const admin = State.peran === 'admin';
  nav.hidden = name === 'trx';
  nav.classList.toggle('no-fab', !admin);
  document.getElementById('fab').hidden = !admin;
  const aktif = name === 'kategori' ? 'pengaturan' : name;
  nav.querySelectorAll('.nav-item').forEach((a) => {
    const on = a.dataset.route === aktif;
    a.classList.toggle('active', on);
    on ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current');
  });
}

// ============================================================================
// APLIKASI
// ============================================================================
const App = {
  setTheme(val) {
    Store.set('tema', val);
    const gelap = val === 'gelap' || (val === 'sistem' && matchMedia('(prefers-color-scheme: dark)').matches);
    document.documentElement.dataset.theme = gelap ? 'dark' : 'light';
    document.querySelector('meta[name="theme-color"]').setAttribute('content', gelap ? '#070B17' : '#141A2E');
  },

  indexKategori() {
    State.katMap = {};
    ((State.data && State.data.kategori) || []).forEach((k) => { State.katMap[k.id] = k; });
  },

  showApp() {
    document.getElementById('pin-screen').hidden = true;
    document.getElementById('app').hidden = false;
    render();
  },

  async loadData({ silent = false, toast: showToast = false } = {}) {
    if (State.loading) return;
    State.loading = true;
    const btn = document.getElementById('btn-refresh');
    if (btn) btn.classList.add('spinning');
    try {
      const res = await Api.getData();
      State.data = res.data;
      State.peran = res.data.peran;
      State.error = '';
      App.indexKategori();
      if (showToast) toast('Data diperbarui.');
      if (State.peran === 'admin' && res.data.wajibGantiPin) { State.loading = false; Pin.show({ mode: 'ganti', wajib: true }); return; }
    } catch (err) {
      if (err.code === 'AUTH') { State.loading = false; App.authFailed(err.message); return; }
      State.error = err.message;
      if (!silent || !State.data) toast(err.message, 'error');
    } finally {
      State.loading = false;
      const b = document.getElementById('btn-refresh');
      if (b) b.classList.remove('spinning');
    }
    if (!document.getElementById('app').hidden && !Sheet.isOpen) render();
  },

  authFailed(pesan) {
    const wasKepsek = !Session.token && Session.k;
    Session.clear();
    State.data = null; State.peran = null;
    Pin.show({ mode: 'login', pesan: wasKepsek ? pesan + ' Atau masukkan PIN jika Anda pengurus.' : pesan });
  },

  logout() {
    Session.clear();
    State.data = null; State.peran = null; State.pinLama = null;
    history.replaceState(null, '', location.pathname + '#/beranda');
    Pin.show({ mode: 'login', pesan: 'Anda sudah keluar.', ok: true });
  },

  leavePantau() {
    Session.clear();
    State.data = null; State.peran = null;
    history.replaceState(null, '', location.pathname + '#/beranda');
    Pin.show({ mode: 'login' });
  },

  kepsekUrl(k) { return location.origin + location.pathname + '?k=' + encodeURIComponent(k); },

  async copyKepsekLink() {
    const k = State.data && State.data.kepsekToken;
    if (!k) { toast('Link Kepsek belum tersedia. Segarkan data lalu coba lagi.', 'error'); return; }
    const ok = await salinTeks(App.kepsekUrl(k));
    toast(ok ? 'Link Kepsek disalin. Tempel di WhatsApp ke Kepala Sekolah.' : 'Gagal menyalin. Link: ' + App.kepsekUrl(k), ok ? 'success' : 'error');
  },

  async resetKepsekLink() {
    const ya = await App.confirm('Buat link Kepsek baru?', 'Link lama langsung tidak berlaku. Kirim ulang link baru ke Kepala Sekolah setelah ini.', 'Buat Link Baru', true);
    if (!ya) return;
    const k = await App._resetK();
    if (k) { const ok = await salinTeks(App.kepsekUrl(k)); toast(ok ? 'Link baru dibuat & disalin.' : 'Link baru dibuat.'); }
  },

  async _resetK() {
    try {
      const res = await Api.resetKepsekLink();
      if (State.data) State.data.kepsekToken = res.data.k;
      return res.data.k;
    } catch (err) {
      if (err.code === 'AUTH') { App.authFailed(err.message); return null; }
      toast(err.message, 'error');
      return null;
    }
  },

  confirm(title, text, okLabel, danger) {
    return new Promise((resolve) => {
      let hasil = false;
      const ok = h('button', { type: 'button', class: 'btn ' + (danger ? 'btn-danger' : 'btn-primary'), style: { flex: 1 } }, okLabel);
      ok.addEventListener('click', () => { hasil = true; Sheet.close(); });
      Sheet.open({
        title, dialog: true, body: h('p', { style: { color: 'var(--text-muted)' } }, text),
        foot: h('div', { style: { display: 'flex', gap: '10px' } },
          h('button', { type: 'button', class: 'btn btn-ghost', style: { flex: 1 }, onclick: () => Sheet.close() }, 'Batal'), ok),
        onClose: () => setTimeout(() => resolve(hasil), 0)
      });
    });
  },

  showPhoto(url) {
    const v = document.getElementById('viewer');
    const img = document.getElementById('viewer-img');
    img.src = url;
    img.referrerPolicy = 'no-referrer';
    v.hidden = false;
    document.body.style.overflow = 'hidden';
    history.pushState({ viewer: true }, '');
    App._viewerPushed = true;
    document.getElementById('viewer-close').focus();
  },

  closePhoto(fromPop) {
    const v = document.getElementById('viewer');
    if (v.hidden) return false;
    v.hidden = true;
    document.body.style.overflow = '';
    if (!fromPop && App._viewerPushed) { App._viewerPushed = false; history.back(); }
    App._viewerPushed = false;
    return true;
  }
};

// ============================================================================
// LAYAR PIN (masuk & ganti PIN)
// ============================================================================
const Pin = {
  show({ mode = 'login', wajib = false, pesan = '', ok = false } = {}) {
    if (Sheet.isOpen) Sheet.close();
    const screen = document.getElementById('pin-screen');
    document.getElementById('app').hidden = true;
    screen.hidden = false;
    window.scrollTo(0, 0);

    // Langkah untuk ganti PIN: lama (jika belum diketahui) → baru → ulangi
    const steps = mode === 'login' ? ['login'] : (State.pinLama ? ['baru', 'ulang'] : ['lama', 'baru', 'ulang']);
    let step = 0, digits = '', pinBaru = '', busy = false;

    const judul = {
      login: 'Masukkan PIN Admin',
      lama: 'Masukkan PIN saat ini',
      baru: wajib ? 'Buat PIN baru Anda' : 'Masukkan PIN baru',
      ulang: 'Ulangi PIN baru'
    };
    const title = h('h1', { id: 'pin-title' });
    const dots = h('div', { class: 'pin-dots', 'aria-hidden': 'true' });
    const msg = h('div', { class: 'pin-msg' + (ok ? ' ok' : ''), role: 'status', 'aria-live': 'assertive' }, pesan);
    const hidden = h('span', { class: 'sr-only', 'aria-live': 'polite' });
    const submit = h('button', { type: 'button', class: 'btn btn-primary pin-submit', disabled: true });

    const draw = () => {
      const s = steps[step];
      title.textContent = judul[s];
      fill(dots, ...Array.from({ length: Math.max(4, Math.min(6, digits.length + (digits.length < 6 ? 1 : 0))) }, (_, i) => h('i', { class: i < digits.length ? 'on' : '' })));
      hidden.textContent = digits.length + ' angka dimasukkan';
      submit.disabled = digits.length < 4 || busy;
      fill(submit, busy ? h('span', { class: 'spinner' }) : null, busy ? 'Memeriksa…' : (s === 'login' ? 'Masuk' : s === 'ulang' ? 'Simpan PIN' : 'Lanjut'));
    };
    const salah = (m) => {
      msg.className = 'pin-msg'; msg.textContent = m;
      dots.classList.remove('shake'); void dots.offsetWidth; dots.classList.add('shake');
      if (navigator.vibrate) navigator.vibrate(120);
      digits = ''; draw();
    };

    const press = (d) => {
      if (busy) return;
      if (d === 'del') digits = digits.slice(0, -1);
      else if (digits.length < 6) digits += d;
      if (msg.textContent && d !== 'del') { msg.textContent = ''; }
      draw();
    };

    const kirim = async () => {
      if (busy || digits.length < 4) return;
      const s = steps[step];
      if (s === 'login') {
        busy = true; draw();
        try {
          const res = await Api.login(digits);
          Session.setK(''); Session.setToken(res.data.token);
          State.pinLama = digits;
          busy = false;
          cleanup();
          if (res.data.wajibGantiPin) { Pin.show({ mode: 'ganti', wajib: true }); return; }
          App.showApp(); App.loadData();
        } catch (err) { busy = false; salah(err.message); }
        return;
      }
      if (s === 'lama') { State.pinLama = digits; step++; digits = ''; msg.textContent = ''; draw(); return; }
      if (s === 'baru') {
        if (digits === '1234') return salah('PIN baru tidak boleh 1234. Pilih angka lain.');
        if (/^(\d)\1+$/.test(digits)) return salah('Terlalu mudah ditebak. Jangan pakai angka sama semua.');
        pinBaru = digits; step++; digits = ''; msg.textContent = ''; draw(); return;
      }
      if (s === 'ulang') {
        if (digits !== pinBaru) { step = steps.indexOf('baru'); pinBaru = ''; return salah('PIN tidak sama. Ulangi dari awal.'); }
        busy = true; draw();
        try {
          const res = await Api.changePin(State.pinLama, pinBaru);
          Session.setToken(res.data.token);
          State.pinLama = null;
          busy = false;
          cleanup();
          App.showApp();
          toast('PIN berhasil diganti. Ingat baik-baik PIN baru Anda.');
          App.loadData({ silent: true });
        } catch (err) {
          busy = false;
          if (err.code === 'PIN_SALAH') { State.pinLama = null; Pin.show({ mode: 'ganti', wajib, pesan: 'PIN saat ini salah. Coba lagi.' }); return; }
          if (err.code === 'AUTH') { cleanup(); App.authFailed(err.message); return; }
          step = steps.indexOf('baru'); pinBaru = ''; salah(err.message);
        }
      }
    };
    submit.addEventListener('click', kirim);

    const onKey = (e) => {
      if (screen.hidden) return;
      if (/^\d$/.test(e.key)) press(e.key);
      else if (e.key === 'Backspace') press('del');
      else if (e.key === 'Enter') kirim();
    };
    document.addEventListener('keydown', onKey);
    const cleanup = () => document.removeEventListener('keydown', onKey);
    Pin._cleanup && Pin._cleanup();
    Pin._cleanup = cleanup;

    const key = (label, val, cls, aria) => h('button', { type: 'button', class: 'key ' + (cls || ''), 'aria-label': aria || label, onclick: () => press(val) }, label);
    const keypad = h('div', { class: 'keypad' },
      ['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((n) => key(n, n)),
      h('span'), key('0', '0'),
      h('button', { type: 'button', class: 'key fn', 'aria-label': 'Hapus satu angka', onclick: () => press('del') }, icon('backspace')));

    const cancel = mode === 'ganti' && !wajib
      ? h('button', { type: 'button', class: 'pin-cancel', onclick: () => { cleanup(); State.pinLama = null; App.showApp(); } }, 'Batal')
      : null;

    const lead = mode === 'login'
      ? 'Khusus pengurus SKIL Guru. Kepala Sekolah cukup membuka link khusus yang dikirim pengurus.'
      : wajib ? 'Demi keamanan kas, ganti PIN awal dengan PIN pilihan Anda sendiri (4–6 angka).' : 'PIN dipakai setiap kali masuk sebagai Admin.';

    fill(screen, 
      h('img', { class: 'pin-logo-img', src: APP_CONFIG.LOGO, alt: 'Logo ' + APP_CONFIG.SCHOOL_NAME, width: '88', height: '88' }),
      h('div', { class: 'brand' }, 'SKIL', h('b', null, 'Guru')),
      h('p', { class: 'lead' }, lead),
      Api.isDemo && mode === 'login' ? h('div', { class: 'pantau-pill demo-pill' }, icon('info'), 'Mode Demo — PIN: 1234') : null,
      title, dots, hidden, msg, keypad, submit, cancel,
      mode === 'login' ? h('p', { class: 'pin-foot' }, 'Lupa PIN? Reset lewat editor Apps Script (fungsi resetPinKeAwal).') : null,
      mode === 'login' ? h('p', { class: 'credit on-dark' }, APP_CONFIG.SCHOOL_NAME + ' · Dibuat dengan ', h('span', { class: 'heart' }, '♥'), ' oleh ', h('b', null, APP_CONFIG.PEMBUAT)) : null);
    draw();
  }
};

// ============================================================================
// MULAI
// ============================================================================
window.addEventListener('hashchange', () => { if (!Sheet.isOpen) render(); });
window.addEventListener('popstate', () => {
  if (App.closePhoto(true)) return;
  Sheet.onPopState();
});
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
  if (Store.get('tema', 'sistem') === 'sistem') { App.setTheme('sistem'); render(); }
});

document.addEventListener('DOMContentLoaded', () => {
  hydrateIcons();
  App.setTheme(Store.get('tema', 'sistem'));

  document.getElementById('fab').addEventListener('click', () => FormTrx.open({}));
  document.getElementById('viewer-close').addEventListener('click', () => App.closePhoto());
  document.getElementById('viewer').addEventListener('click', (e) => { if (e.target.id === 'viewer') App.closePhoto(); });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (!App.closePhoto()) Sheet.close();
  });

  // Link Kepsek: ?k=TOKEN → simpan, lalu bersihkan URL
  const params = new URLSearchParams(location.search);
  const k = params.get('k');
  if (k) {
    Session.setToken('');
    Session.setK(k);
    history.replaceState(null, '', location.pathname + (location.hash || '#/beranda'));
  }

  if (Session.token || Session.k) { App.showApp(); App.loadData(); }
  else Pin.show({ mode: 'login' });
});
