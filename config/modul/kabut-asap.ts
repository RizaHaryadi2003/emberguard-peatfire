/**
 * ============================================================================
 *  DATA MODUL 09 — KABUT ASAP
 * ============================================================================
 *  Setiap angka berasal dari docs/md/acuan-modul/acuan-modul-kabut-asap.md:
 *    US EPA                 — ukuran rambut dan partikel (babak 01)
 *    Permen LHK P.14/2020   — ISPU, kategori, dan anjurannya (babak 02)
 *    Pontianak Post, RRI, CNN Indonesia (Agustus 2026) — hari sungguhan, ISPA
 *    Kodros dkk. (2021)     — masker terhadap asap kebakaran (babak 03)
 *    Hu dkk. (2018)         — asap gambut tetap dekat permukaan
 *  Angka hitungan dibaca langsung dari lib/model/haze.ts.
 *
 *  Teks layar (Indonesia dan Inggris) ada di kamus config/i18n/<bahasa>/modul/
 *  kabut-asap.ts; berkas ini menyimpan pilihan dan aturan tuntunan.
 * ============================================================================
 */

import { guideLevel as sharedGuideLevel, type GuideRule } from "@/lib/guide";
import type { Mask } from "@/lib/model/haze";

/** Perbesaran tempat sebaris butir PM2.5 selebar rambut mulai terbaca. */
export const REVEAL_ZOOM = 800;

/** Perbesaran terbesar mikroskop. */
export const MAX_ZOOM = 1500;

/** Masker yang bisa dipilih, berurutan seperti di layar. */
export const MASK_OPTIONS: readonly Mask[] = ["kain", "sintetis", "medis", "n95"];

/** Benda di mikroskop yang bisa diklik; penjelasannya di kamus (scope). */
export type ScopePart = "hair" | "pm10" | "pm25";

/* ============================================================================
 *  TUNTUNAN LANGKAH DEMI LANGKAH
 * ========================================================================== */

export type GuideTarget = "zoom" | "scope" | "sizes" | "why" | "ispu" | "days" | "advice" | "window" | "mask" | "breathe" | "results" | "next";

export type GuideState = {
  maxZoom: number;
  inspected: boolean;
  maxIspu: number;
  daysSeen: number;
  /** Masker yang sudah dicoba dengan menarik napas. */
  masksTried: number;
};

export type GuideStep = GuideRule<GuideState> & { target: GuideTarget };

/** Letak dan syarat tiap arahan; teksnya di kamus (guide), urutannya sama. */
export const KABUT_GUIDE_RULES: readonly (readonly GuideStep[])[] = [
  [
    { target: "zoom", done: (s) => s.maxZoom >= 150 },
    { target: "zoom", done: (s) => s.maxZoom >= REVEAL_ZOOM },
    { target: "scope" },
    { target: "scope", done: (s) => s.inspected },
    { target: "why" },
    { target: "next" },
  ],
  [
    { target: "window" },
    { target: "ispu", done: (s) => s.maxIspu >= 150 },
    { target: "ispu", done: (s) => s.maxIspu >= 301 },
    { target: "advice" },
    { target: "days", done: (s) => s.daysSeen >= 2 },
    { target: "next" },
  ],
  [
    { target: "breathe", done: (s) => s.masksTried >= 1 },
    { target: "mask", done: (s) => s.masksTried >= 3 },
    { target: "mask", done: (s) => s.masksTried >= 4 },
    { target: "results" },
    { target: "next" },
  ],
];

/** Arahan ke berapa tiap kartu kolom kanan mulai tampil, per babak. */
export const FLOOR_FROM = [
  { sizes: 1, why: 4 },
  { ispu: 0, advice: 3, days: 4 },
  { results: 1, why: 1 },
] as const;

export function guideLevel(act: number, s: GuideState, acked: number): number {
  return sharedGuideLevel(KABUT_GUIDE_RULES[act], s, acked);
}
