// Teks panel admin. Panel hanya dalam Bahasa Indonesia (dipakai pengelola
// situs, bukan pengunjung), jadi tidak ada kamus bahasa lain.

const LANG_NAME = { id: "Indonesia", en: "Inggris" } as const;
type L = keyof typeof LANG_NAME;

export const ADMIN_TEXT = {
  /** Peringatan sebelum mengubah soal kuis utama yang sudah terbit. */
  mainQuizEditWarning: "Soal ini bagian dari kuis utama yang tertulis di naskah (Bab III). Mengubahnya membuat isi naskah tidak sesuai lagi.",
  validate: {
    id: "Kode soal berbentuk huruf besar, tanda hubung, dan angka, mis. B-GAM-01.",
    bankSlot: "Soal bank tidak punya slot.",
    mainSlot: "Soal kuis utama hanya slot 1 atau 2.",
    checkSlot: "Soal cek perlu slot 1 atau lebih.",
    answer: "Pilih satu kunci jawaban.",
    required: (lang: L) => `Isian ini wajib diisi dalam bahasa ${LANG_NAME[lang]}.`,
    fourOptions: (lang: L) => `Soal harus punya tepat 4 pilihan (bahasa ${LANG_NAME[lang]}).`,
    optionEmpty: (letter: string, lang: L) => `Pilihan ${letter} kosong (bahasa ${LANG_NAME[lang]}).`,
    keyNote: (letter: string, lang: L) => `Kunci (${letter}) tidak diberi pembahasan pengecoh (bahasa ${LANG_NAME[lang]}).`,
    distractorNote: (letter: string, lang: L) => `Pengecoh ${letter} perlu pembahasan (bahasa ${LANG_NAME[lang]}).`,
    mainCount: (part: string, n: number, need: number) => `Bagian ${part} punya ${n} soal utama terbit; harus ${need}.`,
  },
};

/** Teks halaman login dan kerangka panel. */
export const ADMIN_UI = {
  title: "Panel Admin Emberguard",
  login: {
    heading: "Masuk panel admin",
    email: "Email",
    password: "Kata sandi",
    submit: "Masuk",
    submitting: "Memeriksa…",
    wrong: "Email atau kata sandi salah.",
    notAdmin: "Akun ini tidak punya hak admin.",
    failed: "Tidak bisa menghubungi basis data. Coba lagi sebentar lagi.",
    notConnected: "Panel belum tersambung ke basis data. Situs tetap berjalan memakai isi cadangan.",
  },
  nav: { home: "Beranda panel", questions: "Soal kuis", modules: "Susunan modul", logout: "Keluar", site: "Lihat situs" },
  home: {
    heading: "Panel admin",
    signedInAs: (email: string) => `Masuk sebagai ${email}`,
    questions: "Tulis, ubah, dan terbitkan soal kuis utama, cek per bagian, dan bank soal.",
    modules: "Atur urutan modul, bagiannya, tampil atau tersembunyi, dan Segera hadir.",
  },
};
