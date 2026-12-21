// Varian tampilan rangkong pada pembuka, dipilih lewat parameter URL ?look=
// untuk dibandingkan sebelum diputuskan (bawaan: flat).
//   - flat   : siluet hitam pekat tanpa cahaya (tampilan semula);
//   - shade  : bahan berpencahayaan sangat gelap (#0d0d0d) dengan cahaya
//              kunci, cahaya isi, dan sedikit cahaya tepi, supaya gradasi abu
//              tipis terlihat di sayap dan badan;
//   - shadow : bayangan lembut di halaman, digeser sedikit, makin buram dan
//              pudar saat rangkong makin tinggi di atas halaman;
//   - shade+shadow : keduanya.

import { clamp } from "./bird3d";

export type IntroLook = { name: "flat" | "shade" | "shadow" | "shade+shadow"; shade: boolean; shadow: boolean };

/** Membaca ?look= dari query string. "+" di URL terbaca sebagai spasi, jadi keduanya diterima. */
export function parseLook(search: string): IntroLook {
  const raw = (new URLSearchParams(search).get("look") ?? "").toLowerCase();
  const parts = new Set(raw.split(/[\s+,]+/).filter(Boolean));
  const shade = parts.has("shade");
  const shadow = parts.has("shadow");
  const name = shade && shadow ? "shade+shadow" : shade ? "shade" : shadow ? "shadow" : "flat";
  return { name, shade, shadow };
}

/** Warna dasar bahan berpencahayaan (sangat gelap). */
export const SHADE_COLOR = 0x0d0d0d;

/**
 * Cahaya varian shade, dalam ruang kamera (kamera menghadap −z):
 * arah = posisi lampu relatif terhadap burung.
 */
export const SHADE_LIGHTS = {
  ambient: 0.25,
  /** Cahaya kunci dari kiri atas depan. */
  key: { intensity: 3.2, from: [-1.2, 2.0, 2.5] as const },
  /** Cahaya isi lemah dari kanan bawah. */
  fill: { intensity: 0.9, from: [1.5, -1.0, 1.2] as const },
  /** Cahaya tepi dari belakang atas: garis terang tipis di tepi sayap dan punggung. */
  rim: { intensity: 2.6, from: [0.4, 1.2, -2.5] as const },
} as const;

/**
 * Bayangan lembut di halaman untuk satu bingkai.
 *
 * Skala lintasan dipakai sebagai ketinggian di atas halaman: rangkong yang
 * makin besar berarti makin dekat ke penonton, jadi makin jauh dari halaman
 * (lintasan belakang orbit ±0,7; lepas landas dan sapuan ±1,1). Makin tinggi:
 * bayangan makin bergeser, sedikit membesar, makin buram, dan makin pudar.
 *
 * Buram dibuat murah: siluet digambar ke kanvas kecil (lebar = sisi kanvas
 * rangkong ÷ blurDiv) lalu diperbesar peramban dengan penghalusan, tanpa
 * filter blur.
 */
export function shadowStyle(scale: number): { elevation: number; dx: number; dy: number; grow: number; opacity: number; blurDiv: number } {
  const elevation = clamp((scale - 0.2) / 2.8, 0, 1);
  return {
    elevation,
    dx: 8 + 40 * elevation,
    dy: 14 + 70 * elevation,
    grow: 1 + 0.12 * elevation,
    opacity: 0.18 - 0.06 * elevation,
    blurDiv: 6 + 12 * elevation,
  };
}
