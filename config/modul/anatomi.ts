/**
 * ============================================================================
 *  ATURAN MODUL ANATOMI GAMBUT
 * ============================================================================
 *  Teks layar (Indonesia dan Inggris) ada di kamus config/i18n/<bahasa>/modul/
 *  anatomi.ts; angka dan logika gambut di lib/model/peat.ts.
 * ============================================================================
 */

import type { GuideRule } from "@/lib/guide";

/** Jumlah tahap cerita Modul Anatomi (berpindah mengikuti gulir halaman). */
export const ANATOMI_STEP_COUNT = 4;

/* ============================================================================
 *  TUNTUNAN LANGKAH DEMI LANGKAH (lihat lib/guide.ts)
 *  Letak dan syarat tiap arahan; teksnya di kamus (guide), urutannya sama.
 * ========================================================================== */

export type AnatomiGuideState = {
  /** Tahap terjauh yang sudah terbuka (unlocked). */
  unlocked: number;
  focused: boolean;
  /** Muka air sudah digeser pembaca melewati batas 40 cm. */
  waterPastLimit: boolean;
};

export const ANATOMI_GUIDE_RULES: readonly (readonly GuideRule<AnatomiGuideState>[])[] = [
  [
    { target: "growth", done: (s) => s.unlocked >= 1 },
    { target: "next" },
  ],
  [
    { target: "figure", done: (s) => s.focused },
    { target: "layerDetail" },
    { target: "next" },
  ],
  [
    { target: "figure" },
    { target: "next" },
  ],
  [
    { target: "water", done: (s) => s.waterPastLimit },
    { target: "figure" },
    // Arahan ini membawa kalimat penutup modul (lihat kamus).
    { target: "next" },
  ],
];
