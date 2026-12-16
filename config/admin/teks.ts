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
  nav: { home: "Beranda panel", questions: "Soal kuis", modules: "Susunan modul", logout: "Keluar", site: "Lihat situs", account: "Admin" },
  home: {
    heading: "Panel admin",
    signedInAs: (email: string) => `Masuk sebagai ${email}`,
    questions: "Tulis, ubah, dan terbitkan soal kuis utama, cek per bagian, dan bank soal.",
    modules: "Atur urutan modul, bagiannya, tampil atau tersembunyi, dan Segera hadir.",
  },
};

/** Teks halaman daftar soal (/admin/soal). */
export const QUESTION_LIST_TEXT = {
  heading: "Soal kuis",
  add: "Tambah soal",
  count: (shown: number, total: number) => (shown === total ? `${total} soal` : `${shown} dari ${total} soal`),
  filter: { part: "Bagian", role: "Peran", status: "Status", all: "Semua", apply: "Saring", clear: "Hapus saringan" },
  readiness: {
    ready: (n: number, m: number) => `Kuis utama ${n}/${m} siap`,
    notReady: (n: number, m: number) => `Kuis utama ${n}/${m}: belum siap. Situs memakai kuis cadangan sampai tiap bagian punya 2 soal utama terbit.`,
    part: (main: number, need: number) => `${main}/${need} utama`,
    checks: (n: number, shown: number) => (n === shown ? `${n} cek` : `${n} cek, ${shown} tampil`),
    noCheck: "tanpa cek",
  },
  columns: { id: "Kode", part: "Bagian", role: "Peran", stem: "Soal", status: "Status", updated: "Terakhir diubah" },
  role: { utama: (slot: number | null) => `Utama ${slot ?? ""}`.trim(), cek: (slot: number | null) => `Cek ${slot ?? ""}`.trim(), bank: () => "Bank" },
  status: { draf: "Draf", terbit: "Terbit", arsip: "Arsip" },
  by: { you: "Anda", seed: "skrip seed", other: "admin lain" },
  updated: (when: string, who: string) => `${when} · ${who}`,
  empty: "Tidak ada soal yang cocok dengan saringan ini.",
  /** Tanda kecil di samping soal yang angkanya diisi dari model (penanda seperti {pm25PerHair}). */
  fromModel: "(dari model)",
  loadError: "Daftar soal tidak bisa dibaca dari basis data. Coba muat ulang halaman.",
};
