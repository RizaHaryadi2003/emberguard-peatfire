/**
 * ============================================================================
 *  DATA MODUL 11 — MEMBASAHI KEMBALI
 * ============================================================================
 *  Angka dan modelnya ada di lib/model/rewet.ts; sumber tiap angka dicatat di
 *  docs/md/acuan-modul/acuan-modul-membasahi-kembali.md. Teks layar (Indonesia
 *  dan Inggris) ada di kamus config/i18n/<bahasa>/modul/membasahi-kembali.ts;
 *  berkas ini menyimpan aturan tuntunan.
 * ============================================================================
 */

import type { GuideRule } from "@/lib/guide";

/** Bagian layar yang bisa ditunjuk arahan (atribut `data-guide`). */
export type GuideTarget = "slots" | "section" | "map" | "legend" | "time" | "care" | "wells" | "pump" | "drought" | "next";

/**
 * Keadaan yang dibaca untuk memutuskan apakah satu arahan sudah dikerjakan.
 * Dibaca dari nilai terjauh yang pernah dicapai, supaya langkah mundur tidak
 * menarik arahan kembali.
 */
export type GuideState = {
  /** Jumlah sekat yang terpasang. */
  weirs: number;
  /** Ada dua sekat yang daerah basahnya bertumpuk. */
  overlap: boolean;
  /** Pembaca sudah melihat sekat yang dibiarkan sampai jebol (babak 02). */
  failedSeen: boolean;
  /** Sekat sedang dirawat tiap tahun. */
  maintained: boolean;
  /** Tempat sumur bor sudah dipilih (babak 03). */
  wellChosen: boolean;
  /** Air sumur sudah dipompa dan memadamkan paling sedikit satu bara. */
  pumped: boolean;
  /** Kemarau babak 04 sudah selesai dijalankan. */
  droughtDone: boolean;
};

export type GuideStep = GuideRule<GuideState> & { target: GuideTarget };

/** Letak dan syarat tiap arahan; teksnya di kamus (guide), urutannya sama. */
export const MEMBASAHI_GUIDE_RULES: readonly (readonly GuideStep[])[] = [
  [
    // Tiga arahan saja: arahan kedua hanya bisa selesai dengan sekat kedua,
    // jadi tidak ada arahan yang terlewat bila pembaca memasang sekat dengan cepat.
    { target: "slots", done: (s) => s.weirs >= 1 },
    { target: "slots", done: (s) => s.overlap },
    { target: "next" },
  ],
  [
    { target: "time", done: (s) => s.failedSeen },
    { target: "map" },
    { target: "care", done: (s) => s.failedSeen && s.maintained },
    { target: "next" },
  ],
  [
    { target: "wells", done: (s) => s.wellChosen },
    { target: "pump", done: (s) => s.pumped },
    { target: "map" },
    { target: "next" },
  ],
  [
    { target: "drought", done: (s) => s.droughtDone },
    { target: "map" },
    { target: "next" },
  ],
];
