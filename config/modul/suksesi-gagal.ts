/**
 * ============================================================================
 *  DATA MODUL 10 — SUKSESI GAGAL
 * ============================================================================
 *  Setiap angka berasal dari docs/md/acuan-modul/acuan-modul-suksesi-gagal.md:
 *    Yeager dkk. (2003)   — pohon per transek menurut jumlah kebakaran,
 *                           semai dan pancang, bank biji (babak 01–03)
 *    Hoscilo dkk. (2010)  — lahan yang terbakar berulang, pakis mudah terbakar
 *    Page dkk. (2008)     — pakis, rumput, dan teki; hampir mustahil kembali
 *    Faradiba dkk. (2022) — Rasau Jaya, Kubu Raya (pembuka)
 *  Angka hitungan dibaca langsung dari lib/model/succession.ts.
 *
 *  Teks layar (Indonesia dan Inggris) ada di kamus config/i18n/<bahasa>/modul/
 *  suksesi-gagal.ts; berkas ini menyimpan aturan tuntunan.
 * ============================================================================
 */

import { guideLevel as sharedGuideLevel, type GuideRule } from "@/lib/guide";
import { TRANSECT } from "@/lib/model/succession";

/* ============================================================================
 *  TUNTUNAN LANGKAH DEMI LANGKAH
 * ========================================================================== */

export type GuideTarget = "walk" | "figure" | "count" | "fires" | "chart" | "why" | "wait" | "dry" | "seedlings" | "next";

export type GuideState = {
  /** Jarak terjauh yang sudah ditempuh di babak 01 (m). */
  maxWalked: number;
  /** Banyaknya pilihan jumlah kebakaran yang sudah dicoba (babak 02). */
  firesTried: number;
  /** Tahun terlama yang sudah ditunggu (babak 03). */
  maxYears: number;
  /** Kemarau yang sudah datang di babak 03. */
  droughts: number;
};

export type GuideStep = GuideRule<GuideState> & { target: GuideTarget };

/** Letak dan syarat tiap arahan; teksnya di kamus (guide), urutannya sama. */
export const SUKSESI_GUIDE_RULES: readonly (readonly GuideStep[])[] = [
  [
    { target: "walk", done: (s) => s.maxWalked >= 40 },
    { target: "figure" },
    { target: "walk", done: (s) => s.maxWalked >= TRANSECT.lengthM },
    { target: "count" },
    { target: "next" },
  ],
  [
    { target: "fires", done: (s) => s.firesTried >= 2 },
    { target: "chart", done: (s) => s.firesTried >= 3 },
    { target: "fires", done: (s) => s.firesTried >= 4 },
    { target: "why" },
    { target: "next" },
  ],
  [
    { target: "wait", done: (s) => s.maxYears >= 3 },
    { target: "seedlings" },
    { target: "dry", done: (s) => s.droughts >= 1 },
    { target: "figure" },
    { target: "next" },
  ],
];

/** Arahan ke berapa tiap kartu kolom kanan mulai tampil, per babak. */
export const FLOOR_FROM = [
  { count: 0, why: 3 },
  { chart: 0, why: 1 },
  { seedlings: 1, why: 3 },
] as const;

export function guideLevel(act: number, s: GuideState, acked: number): number {
  return sharedGuideLevel(SUKSESI_GUIDE_RULES[act], s, acked);
}
