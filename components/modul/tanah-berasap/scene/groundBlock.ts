import { BASE_Y, BLOCK_D, BLOCK_W, DEPTH_SCALE, DRY_WATER_M, PLAN_SCALE } from "@/components/modul/tanpa-api/scene/yardBlock";

// Ukuran bongkahan dan lini waktu animasi Modul Saat Tanah Berasap.
//
// Bongkahannya sama dengan Modul Tanpa Api (lahan 12 × 7 m di atas gambut
// kering, penampang 1,6 m), supaya pembaca mengenali tanah yang sama. Lebar
// dan kedalaman bara diambil dari lib/model/smokingGround.ts (model Bara),
// lalu diubah ke satuan adegan di sini.
//
// Semua waktu di sini adalah waktu layar (detik), bukan waktu nyata. Waktu
// nyatanya ("3 hari kemudian") ditulis sebagai label.

export { BASE_Y, BLOCK_D, BLOCK_W, DEPTH_SCALE, DRY_WATER_M, PLAN_SCALE };

/** Titik asap di permukaan (satuan adegan): dekat bidang potong agar baranya terlihat di dinding depan. */
export const SPOT = { x: 3, z: -1.6 } as const;

/** Lebar bara (m) → satuan adegan mendatar. */
export function widthUnits(m: number): number {
  return m * PLAN_SCALE;
}

/** Kedalaman (m) → satuan adegan tegak. */
export function depthUnits(m: number): number {
  return m * DEPTH_SCALE;
}

/** Jari-jari tanah yang runtuh (satuan adegan). PENYAJIAN: tanpa angka di layar. */
export const COLLAPSE_R = 1.6;

/** Tebal lapisan yang dibasahi seember air (m): sama dengan DOUSE_DEPTH model Bara. */
export const WET_M = 0.25;

function clamp01(v: number): number {
  return Math.min(1, Math.max(0, v));
}

export function ramp(t: number, a: number, b: number): number {
  return clamp01((t - a) / (b - a));
}

/** Babak 01: penampang dibuka, bara tampak, 0–1. */
export function revealFrame(t: number): number {
  return ramp(t, 0.2, 1.8);
}

/** Babak 02 "injak": orang mendekat, tanah runtuh, lalu orang mundur. */
export function stepFrame(t: number): { walk: number; fall: number; back: number } {
  return { walk: ramp(t, 0, 1), fall: ramp(t, 1, 1.7), back: ramp(t, 1.7, 2.5) };
}

/** Babak 02 "siram": air dituang, asap hilang, lalu beberapa hari kemudian asap kembali. */
export function douseFrame(t: number): { pour: number; wet: number; gone: number; later: boolean; dry: number; back: number } {
  return {
    pour: t > 0.3 && t < 1.5 ? 1 : 0,
    wet: ramp(t, 0.3, 1.3),
    gone: ramp(t, 0.6, 1.5),
    later: t >= 3.2,
    dry: ramp(t, 3.2, 4.2),
    back: ramp(t, 3.6, 4.8),
  };
}

/** Babak 02 "menjauh": orang mundur, petugas datang, air disuntikkan, bara meredup. */
export function injectFrame(t: number): { away: number; arrive: number; lance: number; soak: number } {
  return { away: ramp(t, 0, 1.2), arrive: ramp(t, 0.4, 2.2), lance: ramp(t, 2.2, 3), soak: ramp(t, 2.8, 4.6) };
}

/** Sisa bara sesudah disuntik air (0–1): beberapa titik panas tersisa, bukan nol. */
export const LEFTOVER_EMBER = 0.18;

/** Lama perubahan lebar bara di babak 03 (detik). */
export const WIDEN_SECONDS = 1.2;
