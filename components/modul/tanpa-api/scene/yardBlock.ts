import { DEPTH_SCALE } from "@/components/modul/membasahi-kembali/scene/longSection";

// Ukuran bongkahan dan lini waktu animasi Modul Tanpa Api.
//
// Bongkahannya sebidang halaman atau lahan kecil di atas gambut: permukaan di
// atas, bidang potong di depan dan di kanan. Bahan bidang potongnya memakai
// bahan tanah Modul Kanal (lapisan gambut, garis biru muka air, garis jingga
// 40 cm), sehingga pembaca mengenali gambut yang sama dengan modul lain.
//
// Semua waktu di sini adalah waktu layar (detik), bukan waktu nyata. Waktu
// nyatanya (1–2 jam panas di satu titik) ditulis sebagai label.

export { DEPTH_SCALE };

/** Satuan adegan per meter di bidang datar. PENYAJIAN. */
export const PLAN_SCALE = 3;

/** Lebar dan dalamnya bidang (m). */
export const WIDTH_M = 12;
export const DEPTH_M = 7;

/** Ukuran bongkahan (satuan adegan). Bidang potong depan ada di z = 0. */
export const BLOCK_W = WIDTH_M * PLAN_SCALE;
export const BLOCK_D = DEPTH_M * PLAN_SCALE;

/** Kedalaman yang diperlihatkan (m). Cukup untuk bara dan muka air; bukan seluruh profil. */
export const SHOWN_DEPTH_M = 1.6;
export const BASE_Y = -SHOWN_DEPTH_M * DEPTH_SCALE;

/**
 * Kedalaman muka air saat kemarau (m). PENYAJIAN: jauh di bawah batas 40 cm,
 * seperti gambut berkanal di Modul Kanal, supaya jelas bahwa gambutnya kering.
 */
export const DRY_WATER_M = 1.1;

/** Seberapa dalam bara turun di penampang (m). PENYAJIAN. */
export const EMBER_DEPTH_M = 0.6;

/** Letak tumpukan di depan bidang (x, z satuan adegan): dekat bidang potong agar baranya terlihat di dinding depan. */
export const PILE_AT = { x: 0, z: -2.4 } as const;

/** Letak tumpukan semak tetangga di babak 03. */
export const LOT_PILE_AT = { x: 7, z: -2.6 } as const;

function clamp01(v: number): number {
  return Math.min(1, Math.max(0, v));
}

function ramp(t: number, a: number, b: number): number {
  return clamp01((t - a) / (b - a));
}

/** Keadaan tumpukan yang dibakar pada detik ke-`t` sesudah dinyalakan. */
export type BurnFrame = {
  /** Besar nyala, 0–1. */
  flame: number;
  /** Tumpukan menghitam dan menyusut, 0–1. */
  char: number;
  /** Bara turun ke dalam gambut, 0–1 dari EMBER_DEPTH_M. */
  ember: number;
  /** Asap tipis dari tanah, 0–1. */
  smoke: number;
  /** Label "1–2 jam" sudah tampil. */
  heatLabel: boolean;
};

/** Lama animasi pembakaran sampai bara mencapai kedalaman penuhnya (detik). */
export const BURN_SECONDS = 6.5;

/**
 * Lini waktu pembakaran: nyala membesar dan padam, tumpukan menghitam, lalu
 * bara turun pelan. Nyala sudah padam saat bara masih turun: itu pesan
 * utamanya, api di atas yang padam belum tentu padam di bawah.
 */
export function burnFrame(t: number): BurnFrame {
  const flame = t < 0 ? 0 : Math.min(ramp(t, 0, 0.4), 1 - ramp(t, 2.4, 3.4));
  return {
    flame,
    char: ramp(t, 0.5, 3.4),
    ember: ramp(t, 2.6, BURN_SECONDS),
    smoke: 0.35 + 0.65 * ramp(t, 2.8, 4),
    heatLabel: t >= 1.2,
  };
}

/** Keadaan akhir pembakaran (tanpa gerak, untuk pembaca yang mematikan animasi). */
export const BURN_END: BurnFrame = burnFrame(BURN_SECONDS + 1);

/** Kompos: tumpukan ditimbun di lubangnya sendiri dan berubah menjadi gundukan kompos, 0–1. */
export function compostFrame(t: number): number {
  return ramp(t, 0, 1.6);
}

/**
 * Angkut: tumpukan masuk karung (0–1), lalu karung-karung dirapikan di tempat
 * tumpukan tadi, siap diangkut petugas sampah (0–1). Karungnya tetap terlihat,
 * supaya jelas bahwa daunnya pindah ke karung, bukan dibakar.
 */
export function haulFrame(t: number): { bag: number; away: number } {
  return { bag: ramp(t, 0, 1), away: ramp(t, 1.2, 2.2) };
}
