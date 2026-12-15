/**
 * ============================================================================
 *  DATA MODUL 13 — SAAT TANAH BERASAP
 * ============================================================================
 *  Logika pilihannya ada di lib/model/smokingGround.ts; sumber tiap angka
 *  dicatat di docs/md/acuan-modul/acuan-modul-tanah-berasap.md. Teks layar
 *  (Indonesia dan Inggris) ada di kamus
 *  config/i18n/<bahasa>/modul/tanah-berasap.ts; berkas ini menyimpan aturan
 *  tuntunan.
 * ============================================================================
 */

import type { GuideRule } from "@/lib/guide";

/** Bagian layar yang bisa ditunjuk arahan (atribut `data-guide`). */
export type GuideTarget = "choices" | "section" | "report" | "next";

/**
 * Keadaan yang dibaca untuk memutuskan apakah satu arahan sudah dikerjakan.
 * Dibaca dari nilai terjauh yang pernah dicapai.
 */
export type GuideState = {
  /** Tafsiran yang tepat sudah dipilih (babak 01). */
  signRight: boolean;
  /** Tindakan yang tepat sudah dipilih (babak 02). */
  nearRight: boolean;
  /** Melapor sekarang sudah dicoba (babak 03). */
  reportedNow: boolean;
  /** Melapor sekarang sudah dibandingkan dengan pilihan yang lebih lambat. */
  compared: boolean;
};

export type GuideStep = GuideRule<GuideState> & { target: GuideTarget };

/** Letak dan syarat tiap arahan; teksnya di kamus (guide), urutannya sama. */
export const TANAH_BERASAP_GUIDE_RULES: readonly (readonly GuideStep[])[] = [
  [
    { target: "choices", done: (s) => s.signRight },
    { target: "section" },
    { target: "next" },
  ],
  [
    { target: "choices", done: (s) => s.nearRight },
    { target: "section" },
    { target: "next" },
  ],
  [
    { target: "choices", done: (s) => s.reportedNow },
    { target: "choices", done: (s) => s.compared },
    { target: "report" },
    { target: "next" },
  ],
];
