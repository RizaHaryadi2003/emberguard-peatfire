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
export type GuideTarget = "slots" | "section" | "map" | "legend" | "next";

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
};

export type GuideStep = GuideRule<GuideState> & { target: GuideTarget };

/** Letak dan syarat tiap arahan; teksnya di kamus (guide), urutannya sama. */
export const MEMBASAHI_GUIDE_RULES: readonly (readonly GuideStep[])[] = [
  [
    { target: "slots", done: (s) => s.weirs >= 1 },
    { target: "section" },
    { target: "slots", done: (s) => s.overlap },
    { target: "next" },
  ],
];
