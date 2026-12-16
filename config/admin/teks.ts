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
    idTaken: (id: string) => `Kode ${id} sudah dipakai soal lain.`,
    slotTaken: (occupant: string) => `Slot ini sudah dipakai soal ${occupant}. Centang "pindahkan ke bank" untuk menukarnya.`,
    breaksMain: (n: number, need: number) =>
      `Perubahan ini membuat kuis utama tinggal ${n}/${need} soal terbit. Tukar dengan soal lain lewat slot yang sama, bukan dengan mengarsipkan atau menjadikan draf.`,
    sourceHidden: (module: string) =>
      `Modul sumber (${module}) sedang disembunyikan atau "Segera hadir". Soal utama dan cek hanya bisa terbit bila modul sumbernya tampil; pilih modul lain atau simpan sebagai draf/bank.`,
    unknownPlaceholder: (names: string) => `Penanda tidak dikenal: ${names}. Hapus atau ganti dengan penanda yang tersedia.`,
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

/** Pesan aksi simpan dan hapus soal. */
export const QUESTION_ACTION_TEXT = {
  notAdmin: "Sesi admin berakhir. Masuk lagi lalu ulangi.",
  badInput: "Isian tidak lengkap atau rusak. Muat ulang halaman lalu coba lagi.",
  loadFailed: "Daftar soal tidak bisa dibaca dari basis data. Coba lagi sebentar lagi.",
  saveFailed: "Soal tidak tersimpan karena basis data menolak. Periksa isian lalu coba lagi.",
  notInstalled: "Fungsi penyimpan soal (save_question) belum dipasang di basis data. Jalankan migrasi 20261217090000_save_question.sql di SQL Editor.",
  onlyDraftDelete: "Hanya soal draf yang boleh dihapus. Soal terbit atau arsip cukup diarsipkan.",
  deleteFailed: "Soal tidak terhapus. Coba lagi sebentar lagi.",
};

/** Teks form tambah dan ubah soal (/admin/soal/[kode]). */
export const QUESTION_FORM_TEXT = {
  back: "Kembali ke daftar soal",
  headingNew: "Tambah soal",
  headingEdit: (id: string) => `Ubah soal ${id}`,
  statusNow: (status: string) => `Status sekarang: ${status}`,
  lang: { id: "Bahasa Indonesia", en: "English" },
  meta: {
    id: "Kode soal",
    idHint: "Huruf besar, tanda hubung, dan angka. Contoh: B-GAM-01. Tidak bisa diubah sesudah disimpan.",
    part: "Bagian",
    role: "Peran",
    roleHint: "Utama = kuis 10 soal (2 per bagian). Cek = cek singkat di akhir bagian (tampil paling banyak 3). Bank = disimpan, tidak tampil.",
    slot: "Slot",
    slotHintMain: "1 atau 2",
    slotHintCheck: "Urutan dalam cek singkat",
    process: "Proses berpikir",
    module: "Modul sumber (tautan Pelajari lagi)",
    answer: "Kunci jawaban (sama untuk kedua bahasa)",
    sourceNote: "Catatan sumber (tidak tampil di situs)",
  },
  fields: {
    concept: "Konsep yang diuji",
    stem: "Soal",
    option: (letter: string) => `Pilihan ${letter}`,
    note: (letter: string) => `Pembahasan bila memilih ${letter}`,
    keyNote: "Kunci: tanpa pembahasan pengecoh",
    core: "Inti pembahasan",
    takeaway: "Pegangan",
    act: "Babak modul (mis. Babak 02)",
  },
  placeholders: {
    heading: "Angka dari model",
    intro: "Teks boleh memuat penanda berikut. Saat tampil di situs, penanda diganti angka yang dihitung model, jadi angka soal selalu sama dengan modul.",
    item: (token: string, id: string, en: string) => `${token} = ${id} (EN ${en})`,
    used: "Teks ini memuat penanda; angkanya diisi dari model saat tampil.",
  },
  replace: (occupant: string) => `Pindahkan ${occupant} ke bank dan pakai slot ini untuk soal ini`,
  buttons: { draft: "Simpan draf", publish: "Terbitkan", save: "Simpan", demote: "Jadikan draf", archive: "Arsipkan", remove: "Hapus draf", saving: "Menyimpan…" },
  confirmMain: "Lanjutkan menyimpan?",
  confirmDelete: (id: string) => `Hapus draf ${id}? Tindakan ini tidak bisa dibatalkan.`,
  saved: { draf: "Tersimpan sebagai draf.", terbit: "Tersimpan dan terbit. Situs memakai versi ini pada kunjungan berikutnya.", arsip: "Tersimpan sebagai arsip." },
  displaced: (id: string) => `${id} dipindah ke bank.`,
  issuesHeading: "Belum bisa disimpan:",
  preview: { heading: "Pratinjau", hint: "Klik pilihan untuk melihat pembahasan seperti di situs." },
};

/** Teks halaman susunan modul (/admin/modul). */
export const MODULE_LAYOUT_TEXT = {
  heading: "Susunan modul",
  intro:
    "Atur urutan bagian dan modul, tampil atau sembunyi, dan tanda \"Segera hadir\". Nomor modul dihitung ulang dari modul yang tampil. Modul tersembunyi tetap bisa dibuka lewat tautan langsung, tetapi tidak tercantum dan tidak bernomor. Isi dan alamat modul tetap diatur di kode.",
  partHidden: "Bagian disembunyikan: semua modulnya tidak tercantum.",
  up: "Naikkan",
  down: "Turunkan",
  shown: "Tampil",
  comingSoon: "Segera hadir",
  movePart: "Pindah ke bagian",
  noNumber: "tanpa nomor",
  empty: "Belum ada modul di bagian ini.",
  missing: (names: string) => `Modul ${names} ada di kode tetapi belum diatur di basis data. Sementara ini situs menaruhnya di akhir bagian bawaannya; simpan susunan untuk menambahkannya.`,
  sourceWarning: (id: string, module: string) => `Soal terbit ${id} bersumber dari ${module}, yang tidak akan tercantum. Di situs, tautan "Pelajari lagi" pada soal ini tidak ditampilkan.`,
  warningsHeading: "Perhatikan sebelum menyimpan:",
  changed: "Ada perubahan yang belum disimpan.",
  save: "Simpan susunan",
  saving: "Menyimpan…",
  reset: "Batalkan perubahan",
  saved: "Susunan tersimpan. Situs memakai susunan ini pada kunjungan berikutnya.",
  failed: "Susunan tidak tersimpan karena basis data menolak. Coba lagi sebentar lagi.",
  notInstalled: "Fungsi penyimpan susunan (save_layout) belum dipasang. Jalankan migrasi 20261217100000_save_layout.sql di SQL Editor.",
  loadError: "Susunan modul tidak bisa dibaca dari basis data. Coba muat ulang halaman.",
};
