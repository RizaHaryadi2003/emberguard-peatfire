/**
 * ============================================================================
 *  DATA MODUL 04 — KANAL & PENGERINGAN
 * ============================================================================
 *  Modul ini penampang lanskap, bukan bongkahan: satu kilometer gambut yang
 *  dipotong kanal. Pembaca menggali kanalnya sendiri, memajukan tahun, lalu
 *  mencoba memperbaikinya dengan sekat — dan menemukan bahwa yang kembali
 *  hanya airnya.
 *
 *  Angka pada `fact` dikutip dari acuan di docs/md/acuan-modul/acuan-modul-kanal.md
 *  (Wösten dkk. 2008, Ritzema dkk. 2014, Hooijer dkk. 2012). Tetapan model di
 *  `lib/model/drainage.ts` belum dikalibrasi ulang; lihat bagian 7 dokumen itu.
 *
 *  Teks layar (Indonesia dan Inggris) ada di kamus config/i18n/<bahasa>/modul/
 *  kanal.ts; berkas ini hanya menyimpan angka dan aturan tuntunan.
 * ============================================================================
 */

import type { GuideRule } from "@/lib/guide";

/**
 * Pilihan tebakan babak 02: sejauh mana lahan rawan terbakar dari kanal.
 *
 * Tiga pilihan, masing-masing satu besaran — tepi, puluhan, ratusan — sebab
 * yang diuji adalah besarannya, bukan angkanya sampai meter. `m` adalah
 * jarak yang digambar sebagai garis "tebakanmu" pada grafik. Label dan
 * keterangannya ada di kamus (guesses).
 */
export const REACH_GUESSES = [
  { id: "tepi", m: 5 },
  { id: "puluhan", m: 50 },
  { id: "ratusan", m: 300 },
] as const;

/** Pilihan kecepatan waktu; namanya di kamus (speeds), urutannya sama. */
export const TIME_SPEEDS: readonly { yearsPerSecond: number }[] = [
  { yearsPerSecond: 0 },
  { yearsPerSecond: 0.5 },
  { yearsPerSecond: 2 },
  { yearsPerSecond: 6 },
];

/* ============================================================================
 *  TUNTUNAN LANGKAH DEMI LANGKAH (lihat lib/guide.ts)
 *  Letak dan syarat tiap arahan; teksnya di kamus (guide), urutannya sama.
 *  Teksnya hanya mengulang isi babak; tidak ada angka baru.
 * ========================================================================== */

export type KanalGuideState = {
  depthCm: number;
  guessed: boolean;
  /** Waktu sedang berjalan (kecepatan selain "berhenti"). */
  timeOn: boolean;
  blocked: boolean;
  /** Tugas tiap babak sudah tuntas (actDone modul). */
  done: readonly boolean[];
};

export const KANAL_GUIDE_RULES: readonly (readonly GuideRule<KanalGuideState>[])[] = [
  [
    { target: "depth", done: (s) => s.depthCm >= 30 },
    { target: "figure", done: (s) => s.done[0] },
    { target: "next" },
  ],
  [
    { target: "guess", done: (s) => s.guessed },
    { target: "reachMap" },
    { target: "next" },
  ],
  [
    { target: "time", done: (s) => s.timeOn },
    { target: "figure", done: (s) => s.done[2] },
    { target: "next" },
  ],
  [
    { target: "weir", done: (s) => s.blocked },
    { target: "figure", done: (s) => s.done[3] },
    // Arahan terakhir berisi kalimat penutup modul, menggantikan kartu penutup.
    { target: "next" },
  ],
];
