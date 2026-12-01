// Kemunculan dan pose rangkong pada pembuka.
//
// Rangkong muncul di koma pada 40% ukurannya sambil membentangkan sayap
// (klip "unfold" model 3D); koma memudar begitu burungnya terbaca. Lintasan
// terbangnya ada di lib/introPath.ts; berkas ini menyimpan aturan bobot klip,
// kipas dan kemudi ekor, serta pemilihan model (GLB atau rig cadangan).

import { clamp } from "./bird3d";
import { DOT_R, REST_X } from "./introComma";

/** Kemunculan rangkong di koma. */
export const EMERGE = {
  /** Lama klip unfold: sayap terbentang dari posisi terlipat (detik). */
  unfold: 1.25,
  /** Lama klip meluncur ikut berbaur sesudah unfold, supaya pose tidak meloncat (detik). */
  glideFade: 0.4,
  /** Skala awal terhadap ukuran penuh: cukup besar untuk langsung terbaca sebagai burung. */
  startScale: 0.4,
  /** Koma baru mulai memudar saat skala burung sudah sebesar ini. */
  commaFadeScale: 0.3,
  /** Lama koma memudar (detik). */
  commaFade: 0.35,
} as const;

/**
 * Titik asal rangkong relatif terhadap titik asal koma (kanan huruf terakhir,
 * di garis dasar), dalam em; y ke bawah. Diletakkan di pusat titik koma, jadi
 * badan burung menutupi titik itu selama koma memudar.
 */
export const COMMA_CENTER_EM = { x: REST_X / 100, y: -DOT_R / 100 } as const;

/** Posisi di dalam klip berulang (detik, 0 ≤ hasil < duration). */
export function cycleTime(t: number, duration: number): number {
  const r = t % duration;
  return r < 0 ? r + duration : r;
}

/** Fase kepakan (radian) → posisi di klip flap: satu putaran 2π = satu klip penuh. */
export function flapClipTime(phase: number, duration: number): number {
  return cycleTime((phase / (2 * Math.PI)) * duration, duration);
}

/** Meluncur baru ikut berbaur perlahan sesudah unfold selesai (`sinceUnfold` detik). */
export function glideBlend(glide: number, sinceUnfold: number, fade: number = EMERGE.glideFade): number {
  const k = clamp(sinceUnfold / fade, 0, 1);
  return glide * k * k * (3 - 2 * k);
}

export type ClipWeights = { unfold: number; flap: number; glide: number };

/**
 * Bobot klip model 3D. Selama unfold berjalan (progress < 1) hanya unfold
 * yang berbobot; sesudahnya flap dan glide berbagi bobot. Jumlahnya selalu 1,
 * sehingga three.js tidak mencampur pose dengan pose diam model.
 */
export function clipWeights(unfoldProgress: number, glide: number): ClipWeights {
  if (unfoldProgress < 1) return { unfold: 1, flap: 0, glide: 0 };
  const g = clamp(glide, 0, 1);
  return { unfold: 0, flap: 1 - g, glide: g };
}

/** Bukaan kipas ekor 0..1: melebar saat berbelok atau meluncur (rumus rig lama). */
export function tailOpen(yawRate: number, glide: number): number {
  const turn = Math.min(1, Math.abs(yawRate) / 1.6);
  return Math.min(1, turn + 0.6 * glide);
}

/**
 * Putaran kecil pangkal ekor sebagai kemudi (radian, rumus rig lama):
 * x = mengikuti miring badan, y = melawan arah belok.
 */
export function tailSteer(roll: number, yawRate: number): { x: number; y: number } {
  return { x: clamp(roll * 0.25, -0.35, 0.35), y: clamp(-yawRate * 0.08, -0.25, 0.25) };
}

/**
 * Pengali skala selama unfold: dari EMERGE.startScale ke ukuran penuh dengan
 * ease-out (cepat membesar di awal supaya segera terbaca, lalu melambat).
 */
export function emergeScale(u: number, startScale: number = EMERGE.startScale, duration: number = EMERGE.unfold): number {
  const k = clamp(u / duration, 0, 1);
  return startScale + (1 - startScale) * (1 - (1 - k) ** 3);
}

/** Saat (detik sejak burung muncul) skala burung mencapai EMERGE.commaFadeScale: koma mulai memudar. */
export function commaFadeStart(startScale: number = EMERGE.startScale): number {
  if (startScale >= EMERGE.commaFadeScale) return 0;
  let lo = 0;
  let hi: number = EMERGE.unfold;
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    if (emergeScale(mid, startScale) >= EMERGE.commaFadeScale) hi = mid;
    else lo = mid;
  }
  return hi;
}

/**
 * Model yang dipakai saat burung muncul: model GLB bila sudah termuat dan
 * tidak gagal; selain itu rig prosedural lama sebagai cadangan.
 */
export function pickBirdModel(state: { glbReady: boolean; glbFailed: boolean }): "glb" | "rig" {
  return state.glbReady && !state.glbFailed ? "glb" : "rig";
}
