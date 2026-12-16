// Kamus bersama, Bahasa Indonesia (bahasa sumber): navigasi, tombol bahasa,
// suara, dan kerangka modul yang dipakai semua halaman.
//
// Bentuk kamus ini adalah TIPE untuk semua bahasa lain (CommonDict di bawah):
// kamus bahasa lain yang kurang atau kelebihan kunci ditolak TypeScript.
// Fungsi teks menerima pemformat bahasanya sendiri lewat `f` bila memuat angka.

import { formatterFor } from "@/lib/i18n/format";

const f = formatterFor("id");

export const common = {
  brand: "Emberguard",

  meta: {
    siteTitle: "Emberguard — Media Edukasi Pencegahan Karhutla",
    /** Penanda kecil di gambar pratinjau tautan (Open Graph). */
    ogKicker: "Media edukasi pencegahan karhutla",
    /** Baris bawah gambar pratinjau tautan. */
    ogFooter: "Animasi interaktif tentang gambut dan kebakarannya · Kalimantan Barat",
    siteDescription:
      "Media edukasi interaktif tentang pencegahan kebakaran hutan dan lahan di Kalimantan Barat, Indonesia.",
    /** Akhiran judul tab tiap halaman, mis. "Modul — Emberguard". */
    titleSuffix: (title: string) => `${title} — Emberguard`,
    /** Judul tab halaman utama (tanpa akhiran). */
    pages: { modules: "Modul", guide: "Panduan", quiz: "Kuis", simulation: "Satu Musim Kemarau" },
    /** Simulasi memakai judulnya sendiri, mis. "Satu Musim Kemarau — Simulasi Emberguard". */
    simulationTitle: (title: string) => `${title} — Simulasi Emberguard`,
  },

  nav: {
    label: "Navigasi utama",
    home: (brand: string) => `${brand} — Beranda`,
    menu: "Menu",
    close: "Tutup",
    links: { home: "Beranda", modules: "Modul", guide: "Panduan", simulation: "Simulasi", quiz: "Kuis" },
  },

  language: {
    /** Label tombol bahasa untuk pembaca layar. */
    button: (current: string) => `Bahasa: ${current}. Pilih bahasa`,
    listLabel: "Pilih bahasa",
  },

  sound: {
    label: "Suara",
    turnOff: "Matikan suara",
    turnOn: "Nyalakan suara",
  },

  /** Tombol narator di kartu babak (hanya Bahasa Indonesia). */
  listen: {
    play: "Dengarkan",
    stop: "Hentikan",
    /** Paket ElevenLabs mewajibkan kredit sumber suara. */
    credit: "Narasi penjelasan babak ini · suara oleh ElevenLabs",
  },

  moduleShell: {
    /** Penanda modul, mis. "Modul 04 · Kanal & Pengeringan". */
    kicker: (number: string, title: string) => (number ? `Modul ${number} · ${title}` : title),
    nextModule: "Modul berikutnya",
    nextAct: "Babak berikutnya",
    /** Penanda babak di atas judulnya, mis. "Babak 02". */
    actNumber: (number: string) => `Babak ${number}`,
    actsLabel: "Babak modul",
    actLabel: (number: string, title: string) => `Babak ${number}: ${title}`,
    continueTo: (title: string) => `Lanjut ke ${title}`,
    /** Jenis arahan tuntunan: lanjut, penjelasan, atau aksi yang ditunggu. */
    guideKind: { next: "Lanjut", look: "Perhatikan", do: "Lakukan" },
    guideProgress: (index: number, total: number) => `Arahan ${f.number(index)} dari ${f.number(total)}`,
    restart: "Mulai dari awal",
    /** Judul kotak tugas babak; berganti setelah tugasnya selesai. */
    task: "Tugasmu",
    taskDone: "Berhasil · perhatikan",
    /** Tombol penjelasan lanjutan babak dan penutupnya. */
    more: "Selengkapnya",
    moreClose: "Tutup penjelasan",
    allModules: "Semua modul",
    soonModule: (number: string) => `Modul ${number} · segera hadir`,
    backToList: { nextTitle: "Daftar modul", label: "Kembali ke daftar modul" },
  },

  /** Ajakan di ponsel/tablet untuk membuka versi lengkap di laptop. */
  laptopNudge: "Buka di laptop untuk tampilan lengkap dan lebih besar.",

  moduleList: {
    soon: "Segera hadir",
  },
};

export type CommonDict = typeof common;
