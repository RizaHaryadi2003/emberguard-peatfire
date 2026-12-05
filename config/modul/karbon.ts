/**
 * ============================================================================
 *  DATA MODUL KARBON — GUDANG KARBON
 * ============================================================================
 *  Modul ini membaca bidang potong gambut yang sudah dikenal pembaca sejak
 *  Modul Anatomi sebagai gudang karbon (± 55 kg karbon tiap meter kubik). Tiga
 *  babaknya: sedalam apa api gambut menghabiskannya, mengapa kedalaman sama
 *  pentingnya dengan luas, dan berapa lama yang hilang ditabung kembali.
 *
 *  Babak "Arsip di bawah kaki" (mencari gambut seumur Borobudur) dicabut pada
 *  11 November 2026 karena mengulang pelajaran Modul Anatomi Tahap 1. Acuan tiap
 *  angka ada di docs/md/acuan-modul/acuan-modul-karbon.md.
 *
 *  Teks layar (Indonesia dan Inggris) ada di kamus config/i18n/<bahasa>/modul/
 *  karbon.ts; berkas ini menyimpan pilihan, penanda, dan aturan tuntunan.
 * ============================================================================
 */

import type { GuideRule } from "@/lib/guide";
import { NARROW_AREA_HA } from "@/lib/model/carbon";

/**
 * Pilihan kecepatan waktu pemulihan.
 *
 * Yang paling cepat pun menghabiskan lima abad dalam tujuh detik, dan itu
 * disengaja. Babak terakhir justru tentang betapa lambatnya penimbunan kembali;
 * kecepatan yang menyelesaikannya dalam sekejap akan membantah kalimat yang
 * sedang dibacanya. Labelnya di kamus (speeds), urutannya sama.
 */
export const TIME_SPEEDS: readonly { yearsPerSecond: number }[] = [
  { yearsPerSecond: 0 },
  { yearsPerSecond: 8 },
  { yearsPerSecond: 28 },
  { yearsPerSecond: 70 },
];

/**
 * Kedalaman terbakar yang pernah diukur, ditandai pada pengatur bakar supaya
 * pembaca dapat membandingkan bakarannya dengan kebakaran sungguhan:
 * rata-rata 0,33 m pada 2006 (LiDAR, Ballhorn dkk., 2009) dan lebih dari
 * 0,5 m pada 1997 (43 lokasi, Page dkk., 2002), keduanya di Kalimantan Tengah.
 */
export const BURN_REFERENCES: readonly { depthM: number; label: string }[] = [
  { depthM: 0.33, label: "2006" },
  { depthM: 0.5, label: "1997" },
];

/* ============================================================================
 *  TUNTUNAN LANGKAH DEMI LANGKAH (lihat lib/guide.ts)
 *  Teksnya ada di kamus (guide); di sini hanya letak dan syaratnya.
 * ========================================================================== */

export type KarbonGuideState = {
  burnCm: number;
  areaHa: number;
  timeOn: boolean;
  /** Tugas tiap babak sudah tuntas (actDone modul). */
  done: readonly boolean[];
};

export const KARBON_GUIDE_RULES: readonly (readonly GuideRule<KarbonGuideState>[])[] = [
  [
    { target: "burn", done: (s) => s.burnCm >= 15 },
    { target: "stats", done: (s) => s.done[0] },
    { target: "next" },
  ],
  [
    { target: "area", done: (s) => s.areaHa <= NARROW_AREA_HA || s.done[1] },
    { target: "burn", done: (s) => s.done[1] },
    { target: "stats" },
    { target: "next" },
  ],
  [
    { target: "time", done: (s) => s.timeOn },
    { target: "stats", done: (s) => s.done[2] },
    { target: "next" },
  ],
];
