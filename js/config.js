/**
 * SKIL GURU v2 — KONFIGURASI FRONTEND
 * File ini TIDAK berisi rahasia apa pun. PIN & token disimpan di server (Script Properties).
 *
 * GAS_URL: isi dengan URL Web App (/exec) hasil Deploy Google Apps Script.
 *          Jika dikosongkan, aplikasi berjalan dalam MODE DEMO (data contoh di browser).
 */
const APP_CONFIG = {
  GAS_URL: 'https://script.google.com/macros/s/AKfycbz6NOh3TQng5GMb3UBsJ2kTeXYE4-Nq5HKWkzd2uANl3hiKRTpgs0EgWnWYfKjsFU3P2g/exec',

  APP_NAME: 'SKIL Guru',
  APP_FULL_NAME: 'Sedekah Kilat Guru',
  SCHOOL_NAME: 'SDIT Al-Multazam',
  ADMIN_NAME: 'Bu Rina',
  VERSION: '2.1.0',
  PEMBUAT: 'Hary Hidayat',
  LOGO: 'img/logo.png',

  FOTO: { MAX_WIDTH: 1080, QUALITY: 0.7 },
  REQUEST_TIMEOUT_MS: 45000
};
