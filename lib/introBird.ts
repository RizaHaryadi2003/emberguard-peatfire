// Kemunculan dan pose rangkong pada pembuka.
//
// Titik di akhir kata menjadi rangkong (± 2 s), tanpa crossfade: titik dan
// burung sama-sama hitam pekat dan saling menumpuk, jadi selalu tampak satu
// bentuk. Burung mulai meringkuk (bingkai pertama klip "unfold") menghadap
// kamera, cukup kecil untuk tersembunyi di dalam titik, lalu tumbuh dan
// membuka sayap dengan ease-in-out sambil naik; titik ikut terangkat bersama
// burung dan baru menyusut setelah tertutup inti badannya.
//
// Lintasan terbangnya ada di lib/introPath.ts; berkas ini menyimpan aturan
// kemunculan, bobot klip, kipas dan kemudi ekor, serta pemilihan model.

import { angleDelta, clamp, type Attitude } from "./bird3d";
import { DOT_R, REST_X } from "./introDot";

/** Peralihan titik → rangkong. */
export const EMERGE = {
  /** Lama peralihan: tumbuh dan membuka sayap (klip unfold) (detik). */
  unfold: 2.2,
  /**
   * Sayap mulai membuka sesudah sekian detik, supaya puncak laju membukanya
   * tidak bertepatan dengan puncak laju tumbuh (luas siluet tetap halus).
   */
  wingDelay: 0.25,
  /** Lama berputar dari menghadap kamera ke arah terbang; sedikit melewati peralihan supaya putarannya pelan (detik). */
  turn: 2.6,
  /** Lama klip meluncur ikut berbaur sesudah peralihan, supaya pose tidak meloncat (detik). */
  glideFade: 0.4,
  /** Burung awal muat di dalam titik: jangkauannya × ini = jari-jari titik. */
  fitInside: 0.95,
  /** Titik mulai menyusut saat inti badan burung sudah menutup bagian titik sebesar ini. */
  dotCoverage: 0.8,
  /** Lama titik menyusut di balik badan (detik). */
  dotShrink: 0.25,
} as const;

/** Pusat titik (dan titik asal rangkong) relatif terhadap asal titik di garis dasar, dalam em; y ke bawah. */
export const DOT_CENTER_EM = { x: REST_X / 100, y: -DOT_R / 100 } as const;

/** Ease-in-out 0..1 (smoothstep: laju puncak 1,5 × rata-rata, jadi perubahan merata). */
export function easeInOut(k: number): number {
  const x = clamp(k, 0, 1);
  return x * x * (3 - 2 * x);
}

/** Kemajuan peralihan (0..1, ease-in-out) pada u detik sejak titik mulai menjadi burung. */
export function emergeProgress(u: number): number {
  return easeInOut(u / EMERGE.unfold);
}

/**
 * Skala awal burung (pecahan ukuran penuh) supaya seluruh siluetnya muat di
 * dalam titik.
 * @param dotRadiusPx jari-jari titik di layar
 * @param reachUnits jangkauan siluet burung dari titik asalnya (satuan model)
 * @param fullPxPerUnit px per satuan model pada ukuran penuh
 */
export function emergeStartScale(dotRadiusPx: number, reachUnits: number, fullPxPerUnit: number): number {
  return clamp((EMERGE.fitInside * dotRadiusPx) / (reachUnits * fullPxPerUnit), 0.01, 1);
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

/**
 * Bukaan kipas ekor 0..1: ekor adalah kemudi, jadi melebar saat berbelok
 * (sebanding laju belok yang sudah dihaluskan) dan hampir menutup saat lurus,
 * meski sedang meluncur.
 */
export function tailOpen(yawRate: number, glide: number): number {
  const turn = Math.min(1, Math.abs(yawRate) / 1.6);
  return Math.min(1, turn + 0.15 * glide);
}

/**
 * Kepala yang stabil (radian, sumbu badan): x = melawan separuh miring badan,
 * jadi pandangan tetap lebih mendatar; y = menoleh ke arah belokan yang akan
 * datang (laju belok sedikit di depan).
 */
export function headSteer(roll: number, headTurn: number): { x: number; y: number } {
  return { x: clamp(-0.5 * roll, -0.5, 0.5), y: clamp(headTurn * 0.12, -0.3, 0.3) };
}

/**
 * Putaran kecil pangkal ekor sebagai kemudi (radian, rumus rig lama):
 * x = mengikuti miring badan, y = melawan arah belok.
 */
export function tailSteer(roll: number, yawRate: number): { x: number; y: number } {
  return { x: clamp(roll * 0.25, -0.35, 0.35), y: clamp(-yawRate * 0.08, -0.25, 0.25) };
}

/**
 * Pengali skala selama peralihan: dari startScale ke ukuran penuh, ease-in-out
 * pada skala logaritmik (pertumbuhan relatif merata, jadi luas siluet tidak
 * melonjak saat sayap mulai keluar dari titik).
 */
export function emergeScale(u: number, startScale: number): number {
  return startScale ** (1 - emergeProgress(u));
}

/**
 * Sikap selama peralihan: dari menghadap kamera ke sikap terbang.
 *
 * Lintasan lepas landas dimulai searah pose awal (menghadap kamera), jadi
 * arah hadap selalu mengikuti lintasan; yang dipudarkan hanya selisih awal
 * antara menghadap kamera dan arah lintasan di titik. Badan tidak diputar di
 * tempat sambil diseret lintasan. Sudut diinterpolasi langsung, bukan lewat
 * quaternion, supaya tidak meloncat saat selisihnya melewati 180°.
 */
export function emergeAttitude(path: Attitude, pathYawAtStart: number, u: number): Attitude {
  const k = emergeTurn(u);
  if (k >= 1) return path;
  const offset = angleDelta(pathYawAtStart, -Math.PI / 2);
  return {
    yaw: path.yaw + offset * (1 - k),
    pitch: 0.15 + (path.pitch - 0.15) * k,
    roll: path.roll * k,
  };
}

/**
 * Saat titik mulai menyusut: inti badan burung (jari-jari coreUnits satuan
 * model) sudah menutup EMERGE.dotCoverage dari jari-jari titik.
 */
export function dotShrinkStart(startScale: number, dotRadiusPx: number, coreUnits: number, fullPxPerUnit: number): number {
  const covered = (u: number) => coreUnits * fullPxPerUnit * emergeScale(u, startScale) >= EMERGE.dotCoverage * dotRadiusPx;
  if (covered(0)) return 0;
  let lo = 0;
  let hi: number = EMERGE.unfold;
  if (!covered(hi)) return hi;
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    if (covered(mid)) hi = mid;
    else lo = mid;
  }
  return hi;
}

/** Kemajuan membuka sayap (0..1, ease-in-out), selesai tepat di akhir peralihan. */
export function emergeWings(u: number): number {
  return easeInOut((u - EMERGE.wingDelay) / (EMERGE.unfold - EMERGE.wingDelay));
}

/** Kemajuan putaran dari menghadap kamera ke arah terbang (0..1, ease-in-out). */
export function emergeTurn(u: number): number {
  return easeInOut(u / EMERGE.turn);
}

/** Skala titik (1 = utuh, 0 = habis) selama menyusut di balik badan burung. */
export function dotScale(u: number, shrinkAt: number): number {
  return 1 - easeInOut((u - shrinkAt) / EMERGE.dotShrink);
}

/**
 * Model yang dipakai saat burung muncul: model GLB bila sudah termuat dan
 * tidak gagal; selain itu rig prosedural lama sebagai cadangan.
 */
export function pickBirdModel(state: { glbReady: boolean; glbFailed: boolean }): "glb" | "rig" {
  return state.glbReady && !state.glbFailed ? "glb" : "rig";
}
