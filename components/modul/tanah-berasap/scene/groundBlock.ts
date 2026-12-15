import { DRY_WATER_M } from "@/lib/model/smokingGround";
import { DOUSE_DEPTH } from "@/lib/model/smolder";

// Ukuran, letak, dan lini waktu animasi Modul Saat Tanah Berasap.
//
// Gambarnya diorama Modul Bara (bongkahan gambut 4,4 m yang dipotong), dalam
// meter. Bara di bidang potongnya adalah model Bara itu sendiri
// (lib/model/smokingGround.ts), dijalankan sampai jam yang sama dengan angka
// di layar, jadi lebar yang terlihat dan yang tertulis selalu sama.
//
// Semua waktu di sini adalah waktu layar (detik), bukan waktu nyata. Waktu
// nyatanya ("3 hari kemudian") ditulis sebagai label.

export { DRY_WATER_M };

/** Tebal lapisan yang dibasahi seember air (m): sama dengan model Bara. */
export const WET_M = DOUSE_DEPTH;

/**
 * Celah tempat asap keluar (m, koordinat bongkahan; bidang potong di z = 0).
 * Tepat di atas titik sulut model (tengah bongkahan), dekat bidang potong agar
 * bara di bawahnya terlihat di dinding depan.
 */
export const SPOT = { x: 0, z: -0.3 } as const;

/** Lebar lubang runtuh saat tanah di atas rongga diinjak (simpangan baku, m). PENYAJIAN. */
export const PIT_SIGMA = 0.22;

/** Dalamnya tanah yang runtuh ke rongga bara (m). PENYAJIAN, sedikit di bawah atap rongga. */
export const PIT_DEPTH = 0.32;

/**
 * Letak orang dan petugas di atas bongkahan (m).
 *
 * Orang mula-mula berdiri dekat titik asap dan cukup jauh di belakang bibir
 * bidang potong, supaya kakinya terlihat menapak di permukaan tanah, bukan
 * berdiri di tepi bongkahan dengan kaki tertutup tumbuhan.
 */
export const YOU_FROM = { x: -0.78, z: -0.42 } as const;
export const YOU_NEAR = { x: -0.4, z: -0.4 } as const;
export const YOU_AWAY = { x: -1.75, z: -0.55 } as const;
/** Tanah tanpa semak dan rumput di sekitar tempat orang berdiri, supaya kakinya terlihat. */
export const STAND_CLEAR = [
  { x: YOU_FROM.x, z: YOU_FROM.z, r: 0.38 },
  // Semak di depannya (ke arah kamera) juga disingkirkan.
  { x: YOU_FROM.x + 0.1, z: YOU_FROM.z + 0.5, r: 0.3 },
] as const;
/** Telapak sedikit terbenam di serasah permukaan (m), supaya tidak tampak melayang. */
export const FOOT_SINK = 0.025;
export const OFFICER_FROM = { x: 1.95, z: -0.55 } as const;
// Sejauh jangkauan tangan dari pipa penyuntik, supaya tangannya tepat di pegangan.
export const OFFICER_TO = { x: 0.5, z: -0.6 } as const;

/** Kecepatan waktu model saat dipercepat (jam per detik layar). PENYAJIAN. */
export const HOURS_PER_SECOND = 40;

function clamp01(v: number): number {
  return Math.min(1, Math.max(0, v));
}

export function ramp(t: number, a: number, b: number): number {
  return clamp01((t - a) / (b - a));
}

/** Halus di kedua ujung (0–1). */
export function smooth(k: number): number {
  return k * k * (3 - 2 * k);
}

/** Babak 01: penampang dibuka dari titik asap ke luar, 0–1. */
export function revealFrame(t: number): number {
  return ramp(t, 0.2, 2);
}

/** Babak 02 "injak": orang mendekat, tanah runtuh, lalu orang mundur. */
export function stepFrame(t: number): { walk: number; fall: number; back: number } {
  return { walk: ramp(t, 0, 1.2), fall: ramp(t, 1.2, 1.8), back: ramp(t, 1.8, 2.8) };
}

/** Detik dimulainya "beberapa hari kemudian" sesudah menyiram. */
export const LATER_AT = 3.4;
/** Lama waktu dipercepat sampai bara naik lagi (detik). */
export const LATER_SECONDS = 2.4;

/** Babak 02 "siram": mendekat, menuang, asap hilang, pulang, lalu waktu dipercepat. */
export function douseFrame(t: number): { walk: number; pour: number; douse: boolean; home: number; later: number } {
  return {
    walk: ramp(t, 0, 1),
    pour: Math.min(ramp(t, 1, 1.35), 1 - ramp(t, 2.3, 2.6)),
    douse: t >= 1.5,
    home: ramp(t, 2.7, 3.8),
    later: ramp(t, LATER_AT, LATER_AT + LATER_SECONDS),
  };
}

/** Babak 02 "menjauh": orang mundur, petugas datang, pipa masuk, air disuntikkan. */
export function injectFrame(t: number): { away: number; arrive: number; lance: number; inject: boolean } {
  return { away: ramp(t, 0, 1.2), arrive: ramp(t, 0.4, 2.2), lance: ramp(t, 2.3, 3.1), inject: t >= 3.1 };
}
