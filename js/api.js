/**
 * SKIL GURU v2 — KLIEN API
 * Semua permintaan memakai POST + Content-Type text/plain (tanpa preflight CORS),
 * sesuai pola GAS-PRO-API. Jika GAS_URL kosong → Mode Demo (DemoServer di demo.js).
 */
class ApiError extends Error {
  constructor(message, code) { super(message); this.code = code || 'ERROR'; }
}

/** Sesi login: token Admin atau token link Kepsek (k) */
const Session = {
  token: Store.get('token', ''),
  k: Store.get('k', ''),
  setToken(t) { this.token = t || ''; t ? Store.set('token', t) : Store.del('token'); },
  setK(k) { this.k = k || ''; k ? Store.set('k', k) : Store.del('k'); },
  clear() { this.setToken(''); this.setK(''); }
};

const Api = {
  isDemo: !String(APP_CONFIG.GAS_URL || '').trim(),

  async call(action, data, opsi = {}) {
    const body = { action, data: data || {} };
    if (opsi.requestId) body.requestId = opsi.requestId;
    if (action !== 'login') {
      if (Session.token) body.token = Session.token;
      else if (Session.k) body.k = Session.k;
    }

    let res;
    if (this.isDemo) {
      res = await DemoServer.handle(JSON.parse(JSON.stringify(body)));
    } else {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), APP_CONFIG.REQUEST_TIMEOUT_MS);
      try {
        const r = await fetch(APP_CONFIG.GAS_URL, {
          method: 'POST',
          // ⚠️ WAJIB text/plain agar browser tidak mengirim preflight OPTIONS (diblok GAS)
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify(body),
          signal: ctrl.signal,
          redirect: 'follow'
        });
        if (!r.ok) throw new ApiError('Server membalas dengan galat (' + r.status + ').', 'HTTP');
        res = await r.json();
      } catch (err) {
        if (err instanceof ApiError) throw err;
        throw new ApiError(err.name === 'AbortError'
          ? 'Server terlalu lama merespons. Periksa sinyal lalu coba lagi.'
          : 'Tidak terhubung ke server. Periksa sinyal internet lalu coba lagi.', 'NETWORK');
      } finally {
        clearTimeout(timer);
      }
    }

    if (!res || res.success !== true) {
      throw new ApiError((res && res.message) || 'Terjadi kesalahan di server.', res && res.code);
    }
    return res;
  },

  login(pin) { return this.call('login', { pin }); },
  getData() { return this.call('getData'); },
  saveTransaction(data, requestId) { return this.call('saveTransaction', data, { requestId }); },
  updateTransaction(data) { return this.call('updateTransaction', data); },
  deleteTransaction(id) { return this.call('deleteTransaction', { id }); },
  saveKategori(kategori) { return this.call('saveKategori', { kategori }); },
  changePin(pinLama, pinBaru) { return this.call('changePin', { pinLama, pinBaru }); },
  resetKepsekLink() { return this.call('resetKepsekLink'); },
  saveProfil(pengurus) { return this.call('saveProfil', { pengurus }); }
};
