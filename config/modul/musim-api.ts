/**
 * ============================================================================
 *  DATA MODUL 05 — MUSIM API
 * ============================================================================
 *  Setiap angka berasal dari docs/md/acuan-modul/acuan-modul-musim-api.md:
 *    Aldrian & Susanto (2003)  — Kalimantan barat laut: dua puncak hujan,
 *                                pengaruh El Niño Juni–November
 *    Yulianti & Hayasaka (2013) — kalender hujan dan api Pontianak
 *    Putra dkk. (2021)         — laju turun muka air saat kemarau
 *    Taufik dkk. (2022)        — ambang 40 cm dan 60 cm, Kubu Raya
 *    Taufik dkk. (2017)        — area terbakar ±10× pada tahun kekeringan
 *    BMKG Kalbar (2026)        — El Niño sangat kuat, September 117/304 mm
 *  Angka yang dihitung model (kedalaman, jumlah hari) dibaca langsung dari
 *  lib/model/fireSeason.ts supaya teks dan gambar tidak pernah berselisih.
 *
 *  Teks layar (Indonesia dan Inggris) ada di kamus config/i18n/<bahasa>/modul/
 *  musim-api.ts; berkas ini menyimpan angka, pemilih kalimat, dan aturan
 *  tuntunan.
 * ============================================================================
 */

import {
  BURN_CM,
  HIGH_DANGER_CM,
  MONTH_START_DAY,
  dryDaysToReach,
  simulateYear,
  type FireStage,
  type YearKind,
} from "@/lib/model/fireSeason";
import { PEAT_THICKNESS } from "@/lib/model/peat";
import { guideLevel as sharedGuideLevel, type GuideRule } from "@/lib/guide";

/**
 * Hari terakhir kemarau Agustus di tahun biasa (20 Agustus): babak 02
 * memperpanjang kemarau mulai dari sini.
 */
export const AUGUST_DRY_END_DAY = MONTH_START_DAY[7] + 19;

/** Kedalaman muka air tahun biasa pada akhir kemarau Agustus (cm). */
export const AUGUST_START_CM = Math.round(simulateYear("normal")[AUGUST_DRY_END_DAY]);

/** Hari tambahan tanpa hujan sampai tiap ambang, dihitung dari model (dipakai kamus). */
export const DAYS_TO_DANGER = dryDaysToReach(AUGUST_START_CM, HIGH_DANGER_CM);
export const DAYS_TO_BURN = dryDaysToReach(AUGUST_START_CM, BURN_CM);

/** Batas atas penggeser "Hari tanpa hujan". */
export const MAX_DRY_DAYS = 60;

/** Warna golongan bahaya, sama dengan garis ambang di diorama. */
export const STAGE_COLOR: Record<FireStage, string> = {
  aman: "#8fd8ff",
  bahaya: "#f0a35e",
  terbakar: "#ff6a3d",
};

/** Kalimat "Mengapa begitu" yang berlaku hari itu; teksnya di kamus (explain). */
export type ExplainKey = "burn" | "danger" | "dryStart" | "dryRun" | "dry" | "refill" | "full";

/**
 * Pilih kalimat yang menjelaskan apa yang sedang terjadi di dalam gambut hari
 * itu. Dipilih menurut keadaan, bukan menurut babak, supaya setiap geseran
 * pembaca langsung diberi alasannya.
 */
export function explainKey(opts: { depthCm: number; rainMmDay: number; dryRun: boolean; dryDays: number }): ExplainKey {
  const { depthCm, rainMmDay, dryRun, dryDays } = opts;
  if (depthCm >= BURN_CM) return "burn";
  if (depthCm >= HIGH_DANGER_CM) return "danger";
  if (dryRun) return dryDays === 0 ? "dryStart" : "dryRun";
  if (rainMmDay < 5) return "dry";
  if (depthCm > 0.5) return "refill";
  return "full";
}

/** Bagian diorama yang bisa diklik pembaca. */
export type InspectPart = "kering" | "basah" | "ambang40" | "ambang60" | "mineral";

/** Jarak (cm) dari garis ambang yang masih dihitung mengeklik garis itu. */
export const LINE_PICK_CM = 5;

/**
 * Golongkan titik yang diklik menurut kedalamannya dari permukaan gambut.
 *
 * Tidak perlu mengenali tiap jala: yang penting bagi pembaca adalah letak
 * titik itu terhadap muka air hari ini dan terhadap kedua garis ambang.
 * Garis didahulukan karena tipis dan sulit dikenai.
 */
export function classifyDepth(pointCm: number, waterCm: number): InspectPart {
  if (Math.abs(pointCm - HIGH_DANGER_CM) <= LINE_PICK_CM) return "ambang40";
  if (Math.abs(pointCm - BURN_CM) <= LINE_PICK_CM) return "ambang60";
  if (pointCm >= PEAT_THICKNESS * 100) return "mineral";
  return pointCm < waterCm ? "kering" : "basah";
}

/* ============================================================================
 *  TUNTUNAN LANGKAH DEMI LANGKAH
 * ============================================================================
 *  Tiap babak punya urutan arahan. Satu arahan menunjuk satu bagian layar
 *  (target) dan menunggu sampai pembaca melakukan sesuatu (`done`), atau
 *  sampai waktu bacanya habis. Begitu satu arahan selesai, bagian layar
 *  berikutnya muncul dan arahan pindah menunjuknya. Dengan begitu tiap kotak
 *  muncul sebagai akibat dari aksi pembaca, bukan karena waktu.
 * ========================================================================== */

/** Bagian layar yang bisa ditunjuk arahan (atribut `data-guide`). */
export type GuideTarget = "calendar" | "dryDays" | "yearToggle" | "today" | "chart" | "why" | "block" | "next";

/** Keadaan yang dibaca untuk memutuskan apakah satu arahan sudah dikerjakan. */
export type GuideState = {
  maxDay: number;
  maxDryDays: number;
  maxDepthCm: number;
  kind: YearKind;
  elninoMaxDay: number;
  inspected: boolean;
};

export type GuideStep = GuideRule<GuideState> & { target: GuideTarget };

const AUG_1 = MONTH_START_DAY[7];
const SEP_1 = MONTH_START_DAY[8];
const NOV_1 = MONTH_START_DAY[10];
const DEC_1 = MONTH_START_DAY[11];

/** Letak dan syarat tiap arahan; teksnya di kamus (guide), urutannya sama. */
export const MUSIM_GUIDE_RULES: readonly (readonly GuideStep[])[] = [
  [
    { target: "calendar", done: (s) => s.maxDay >= 20 },
    { target: "today", done: (s) => s.maxDay >= 60 },
    { target: "chart", done: (s) => s.maxDay >= AUG_1 + 15 },
    { target: "why", done: (s) => s.maxDay >= DEC_1 },
    { target: "block", done: (s) => s.inspected },
    { target: "next" },
  ],
  [
    { target: "dryDays", done: (s) => s.maxDryDays >= 3 },
    { target: "today", done: (s) => s.maxDepthCm >= HIGH_DANGER_CM },
    { target: "block", done: (s) => s.maxDepthCm >= BURN_CM },
    { target: "chart" },
    { target: "why", done: (s) => s.inspected },
    { target: "next" },
  ],
  [
    { target: "yearToggle", done: (s) => s.kind === "elnino" },
    { target: "chart" },
    { target: "calendar", done: (s) => s.elninoMaxDay >= SEP_1 },
    { target: "today", done: (s) => s.elninoMaxDay >= NOV_1 },
    { target: "why", done: (s) => s.elninoMaxDay >= DEC_1 },
    { target: "next" },
  ],
];

/**
 * Arahan yang sedang aktif: yang pertama belum selesai dan belum lewat
 * waktu bacanya (`acked` = jumlah arahan yang sudah lewat).
 * Syarat selesai dibaca dari nilai terjauh yang pernah dicapai, jadi
 * menggeser mundur tidak menarik arahan kembali.
 */
export function guideLevel(act: number, s: GuideState, acked: number): number {
  return sharedGuideLevel(MUSIM_GUIDE_RULES[act], s, acked);
}

/** Arahan ke berapa tiap lantai kolom kanan mulai tampil, per babak. */
export const FLOOR_FROM: readonly Record<"today" | "chart" | "why" | "invite", number>[] = [
  { today: 1, chart: 2, why: 3, invite: 4 },
  { today: 1, chart: 3, why: 4, invite: 4 },
  { today: 3, chart: 1, why: 4, invite: 5 },
];
