/**
 * ============================================================================
 *  DATA MODUL 12 — TANPA API
 * ============================================================================
 *  Logika pilihannya ada di lib/model/noBurn.ts; sumber tiap angka dicatat di
 *  docs/md/acuan-modul/acuan-modul-tanpa-api.md. Teks layar (Indonesia dan
 *  Inggris) ada di kamus config/i18n/<bahasa>/modul/tanpa-api.ts; berkas ini
 *  menyimpan aturan tuntunan.
 * ============================================================================
 */

import type { GuideRule } from "@/lib/guide";

/** Bagian layar yang bisa ditunjuk arahan (atribut `data-guide`). */
export type GuideTarget = "choices" | "section" | "steps" | "effort" | "responses" | "rule" | "next";

/**
 * Keadaan yang dibaca untuk memutuskan apakah satu arahan sudah dikerjakan.
 * Dibaca dari nilai terjauh yang pernah dicapai.
 */
export type GuideState = {
  /** Pembaca sudah mencoba membakar tumpukan daun (babak 01). */
  triedBurn: boolean;
  /** Bakar dan satu cara lain sudah dicoba. */
  compared: boolean;
  /** Jumlah langkah tanpa bakar yang sudah dikerjakan (babak 02). */
  stepsDone: number;
  /** Tanggapan terhadap tetangga sudah dipilih (babak 03). */
  responded: boolean;
};

export type GuideStep = GuideRule<GuideState> & { target: GuideTarget };

/** Letak dan syarat tiap arahan; teksnya di kamus (guide), urutannya sama. */
export const TANPA_API_GUIDE_RULES: readonly (readonly GuideStep[])[] = [
  [
    { target: "choices", done: (s) => s.triedBurn },
    { target: "section" },
    { target: "choices", done: (s) => s.compared },
    { target: "next" },
  ],
  [
    { target: "steps", done: (s) => s.stepsDone >= 1 },
    { target: "effort" },
    { target: "steps", done: (s) => s.stepsDone >= 4 },
    { target: "next" },
  ],
  [
    { target: "responses", done: (s) => s.responded },
    { target: "rule" },
    { target: "next" },
  ],
];
