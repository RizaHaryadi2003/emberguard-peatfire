// Gerak rangkong pada pembuka: dari koma menjadi burung, lalu terbang.
//
// Urutan: koma memudar sementara rangkong kecil seukuran koma muncul di
// tempatnya, membentangkan sayap (klip "unfold" model 3D) sambil membesar,
// lalu mulai mengepak dan mengikuti lintasan orbit (lib/introFlight.ts).
//
// Lintasan orbit dimulai dari posisi koma, tetapi kurvanya sudah punya
// kecepatan sejak titik pertama. Supaya burung berangkat dari diam, waktu
// lintasan diperlambat di awal (easeInTime): kecepatannya naik halus dari nol
// ke kecepatan penuh selama EMERGE.ramp detik. Akibatnya pembuka bertambah
// panjang tepat EMERGE.ramp / 2 detik.

import { clamp } from "./bird3d";
import { DOT_R, REST_X } from "./introComma";

/** Waktu kemunculan rangkong (detik). */
export const EMERGE = {
  /** Lama klip unfold: sayap terbentang dari posisi terlipat. */
  unfold: 1.25,
  /** Lama percepatan dari diam ke kecepatan lintasan penuh. */
  ramp: 2.0,
  /** Lama klip meluncur ikut berbaur sesudah unfold, supaya pose tidak meloncat. */
  glideFade: 0.4,
  /**
   * Kecepatan semu mendekati penonton (px/detik) selama kemunculan, memudar
   * pada waktu lintasan turnFade[0]..turnFade[1]. Lihat emergeSampler.
   */
  turnBias: 300,
  turnFade: [0.6, 1.2],
} as const;

/**
 * Ukuran koma dalam em: dari puncak titik (y = −2·DOT_R) sampai ujung ekor
 * (y = 23,5 pada jalur SVG koma di IntroSplash.tsx), satuan 100 = 1 em.
 */
export const COMMA_EM = (23.5 + 2 * DOT_R) / 100;

/** Pusat koma relatif terhadap titik asalnya (kanan huruf terakhir, di garis dasar), dalam em; y ke bawah. */
export const COMMA_CENTER_EM = { x: REST_X / 100, y: (23.5 - 2 * DOT_R) / 2 / 100 } as const;

/**
 * Waktu lintasan dari waktu sejak burung muncul (`u`, detik). Kecepatan
 * lintasan naik dengan kurva smoothstep dari 0 (u = 0) ke 1 (u = ramp), jadi
 * percepatannya juga mulai dan berakhir di nol. Sesudah ramp, waktu lintasan
 * tertinggal tetap ramp / 2 dari `u`.
 */
export function easeInTime(u: number, ramp: number = EMERGE.ramp): number {
  if (u <= 0) return 0;
  if (ramp <= 0) return u;
  if (u >= ramp) return u - ramp / 2;
  const x = u / ramp;
  // Integral smoothstep 3x² − 2x³.
  return ramp * (x * x * x - (x * x * x * x) / 2);
}

type Sample = { vx: number; vy: number; vs: number };

/**
 * Pembungkus pencuplik lintasan untuk attitudeAlong selama kemunculan.
 *
 * Dari koma, lintasan naik hampir tegak lalu berbalik ke kiri. Arah hadap
 * dihitung dari kecepatan mendatar, jadi tanpa pembungkus ini rangkong
 * berbalik 180° dalam satu-dua bingkai di puncak tanjakan. Dengan sedikit
 * gerak semu mendekati penonton, rangkong muncul menghadap penonton lalu
 * berbalik halus ke kiri (laju putar ±3 rad/detik). Posisi di layar tidak
 * berubah; hanya sikap badan yang dihitung dari kecepatan ini.
 */
export function emergeSampler<T extends Sample>(sample: (t: number) => T, depthK: number): (t: number) => T {
  const [a, b] = EMERGE.turnFade;
  return (t) => {
    const q = sample(t);
    const k = clamp((t - a) / (b - a), 0, 1);
    const bias = EMERGE.turnBias * (1 - k * k * (3 - 2 * k));
    return bias === 0 ? q : { ...q, vs: q.vs + bias / depthK };
  };
}

/** Lama terbang sesungguhnya (detik) untuk lintasan sepanjang `pathEnd` detik. */
export function flightLength(pathEnd: number, ramp: number = EMERGE.ramp): number {
  return pathEnd + ramp / 2;
}

/**
 * Fase kepakan (radian) pada waktu lintasan t: ±2,4 kepakan/detik saat
 * mengitari, melambat ke ±1,9 saat menyapu.
 */
export function flapPhase(t: number, sweepAt: number): number {
  const f0 = 2.4;
  const f1 = 1.9;
  const a = sweepAt - 0.3;
  const b = sweepAt + 0.2;
  if (t <= a) return 2 * Math.PI * f0 * t;
  if (t <= b) {
    const k = (t - a) / (b - a);
    return 2 * Math.PI * (f0 * a + (t - a) * (f0 + (f1 - f0) * k * 0.5));
  }
  return 2 * Math.PI * (f0 * a + (b - a) * (f0 + f1) * 0.5 + f1 * (t - b));
}

/**
 * Fase kepakan saat unfold selesai. Fase yang diberikan ke model dikurangi
 * nilai tetap ini, jadi klip flap mulai dari bingkai pertamanya, yaitu bingkai
 * terakhir unfold.
 */
export function flapStartPhase(sweepAt: number): number {
  return flapPhase(easeInTime(EMERGE.unfold), sweepAt);
}

/** Posisi di dalam klip berulang (detik, 0 ≤ hasil < duration). */
export function cycleTime(t: number, duration: number): number {
  const r = t % duration;
  return r < 0 ? r + duration : r;
}

/** Fase kepakan (radian) → posisi di klip flap: satu putaran 2π = satu klip penuh. */
export function flapClipTime(phase: number, duration: number): number {
  return cycleTime((phase / (2 * Math.PI)) * duration, duration);
}

/** 0 = mengepak penuh, 1 = meluncur; dari dalamnya miring badan (sama seperti wingAngle). */
export function glideAmount(roll: number): number {
  return clamp(Math.abs(roll) / 0.9, 0, 1);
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

/** Skala awal rangkong agar panjangnya kira-kira setinggi koma. */
export function emergeStartScale(fontPx: number, birdLengthPx: number): number {
  return clamp((COMMA_EM * fontPx) / birdLengthPx, 0.05, 1);
}

/** Pengali skala selama unfold: dari ukuran koma ke ukuran penuh, mulai dan berhenti halus. */
export function emergeScale(u: number, startScale: number, duration: number = EMERGE.unfold): number {
  const k = clamp(u / duration, 0, 1);
  return startScale + (1 - startScale) * k * k * (3 - 2 * k);
}

/**
 * Model yang dipakai saat burung muncul: model GLB bila sudah termuat dan
 * tidak gagal; selain itu rig prosedural lama sebagai cadangan.
 */
export function pickBirdModel(state: { glbReady: boolean; glbFailed: boolean }): "glb" | "rig" {
  return state.glbReady && !state.glbFailed ? "glb" : "rig";
}
