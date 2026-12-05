/**
 * ============================================================================
 *  DATA MODUL BARA DI BAWAH TANAH
 * ============================================================================
 *  Modul ini bukan cerita bergulir seperti Modul Anatomi, melainkan ruang uji:
 *  pembaca menekan tombol, menyulut, memajukan waktu, mencoba memadamkan, lalu
 *  melihat akibatnya pada penampang gambut. Empat babak berurutan, dan tiap
 *  babak baru terbuka setelah pembaca melakukan tindakan yang diminta.
 *
 *  Teks layar (Indonesia dan Inggris) ada di kamus config/i18n/<bahasa>/modul/
 *  bara.ts; berkas ini menyimpan angka simulasi, pilihan, dan aturan tuntunan.
 * ============================================================================
 */

import type { GuideRule } from "@/lib/guide";

/**
 * Dua cara api membakar saat lahan dibuka. Menurut Usup dkk. (2004, hlm. 10–11),
 * pembukaan lahan dengan api adalah penyebab utama, tetapi titik di gambut hanya
 * berkembang bila panasnya bertahan 1–2 jam. Kalau tidak, titik itu hilang sendiri.
 */
export type IgnitionSource = {
  /** Kunci teksnya di kamus (sources). */
  id: "lintas" | "kayu";
  /** Lama nyala di permukaan sebelum surut (detik animasi). */
  flameSeconds: number;
  /** Panasnya bertahan cukup lama untuk menyulut gambut. */
  holdsHeat: boolean;
};

export const IGNITION_SOURCES: readonly IgnitionSource[] = [
  {
    id: "lintas",
    flameSeconds: 1,
    holdsHeat: false,
  },
  {
    id: "kayu",
    flameSeconds: 2.6,
    holdsHeat: true,
  },
];

/** Pilihan kecepatan waktu simulasi (jam simulasi per detik nyata); labelnya di kamus (speeds). */
export const TIME_SPEEDS: readonly { hoursPerSecond: number }[] = [
  { hoursPerSecond: 0 },
  { hoursPerSecond: 2 },
  { hoursPerSecond: 8 },
  { hoursPerSecond: 24 },
];

/** Dua tampilan penampang; label dan keterangannya di kamus (view). */
export const VIEW_MODES = ["permukaan", "termal"] as const;

export type ViewMode = (typeof VIEW_MODES)[number];

/** Warna keterangan penampang; nama dan penjelasannya di kamus (legend), urutannya sama. */
export const LEGEND_COLORS: readonly string[] = ["#ff7a24", "#2a2724", "#5d5347", "#6fc7f0"];

/* ============================================================================
 *  TUNTUNAN LANGKAH DEMI LANGKAH (lihat lib/guide.ts)
 *  Teksnya ada di kamus (guide); di sini hanya letak dan syaratnya.
 * ========================================================================== */

export type BaraGuideState = {
  sourcePicked: boolean;
  ignited: boolean;
  timeOn: boolean;
  doused: boolean;
  thermalSeen: boolean;
  rewet: boolean;
  /** Tugas tiap babak sudah tuntas (actDone modul). */
  done: readonly boolean[];
};

export const BARA_GUIDE_RULES: readonly (readonly GuideRule<BaraGuideState>[])[] = [
  [
    { target: "ignition", done: (s) => s.sourcePicked },
    { target: "figure", done: (s) => s.ignited },
    { target: "stats" },
    { target: "next" },
  ],
  [
    { target: "time", done: (s) => s.timeOn },
    { target: "figure", done: (s) => s.done[1] },
    { target: "next" },
  ],
  [
    { target: "douse", done: (s) => s.doused },
    { target: "view", done: (s) => s.thermalSeen },
    { target: "figure", done: (s) => s.done[2] },
    { target: "next" },
  ],
  [
    { target: "rewet", done: (s) => s.rewet },
    { target: "figure", done: (s) => s.done[3] },
    { target: "next" },
  ],
];
