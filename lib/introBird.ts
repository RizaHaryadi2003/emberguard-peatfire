// Gerak rangkong pada pembuka: dari koma menjadi burung, lalu terbang.
//
// Urutan: rangkong muncul di koma pada 40% ukurannya sambil membentangkan
// sayap (klip "unfold" model 3D); koma memudar begitu burungnya terbaca.
// Rangkong lepas landas dari diam, naik miring ke kiri atas lewat segmen
// lepas landas, lalu menyambung mulus ke lintasan orbit (lib/introFlight.ts).
//
// Segmen lepas landas adalah kurva Hermite kubik dari koma ke titik kunci
// orbit ke-TAKEOFF.joinKey. Arah awalnya naik miring ke kiri atas; di titik
// sambung posisi DAN kecepatannya sama dengan orbit (kontinu C1), jadi orbit
// sesudah titik sambung tidak berubah sama sekali. Kecepatan di sepanjang
// segmen naik dari nol (s = (u/T)²).
//
// Arah hadap selama lepas landas dihitung dari arah garis singgung kurva,
// bukan dari besar kecepatannya, sehingga sejak bingkai pertama rangkong
// sudah menghadap arah geraknya walau baru mulai bergerak. Lalu
// AttitudeSmoother menghaluskan putaran (konstanta waktu 0,15 s) dan
// membatasi laju sudutnya.

import * as THREE from "three";
import { clamp } from "./bird3d";
import { DOT_R, REST_X } from "./introComma";
import { positionAt, sampleFlight, type FlightKey } from "./introFlight";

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

/** Segmen lepas landas. */
export const TAKEOFF = {
  /** Lama segmen (detik). */
  duration: 2.0,
  /** Indeks titik kunci orbit tempat segmen menyambung. */
  joinKey: 2,
  /** Sudut arah awal di atas garis datar, ke kiri (radian). */
  angle: (45 * Math.PI) / 180,
} as const;

/**
 * Titik asal rangkong relatif terhadap titik asal koma (kanan huruf terakhir,
 * di garis dasar), dalam em; y ke bawah. Diletakkan di pusat titik koma, jadi
 * badan burung menutupi titik itu selama koma memudar.
 */
export const COMMA_CENTER_EM = { x: REST_X / 100, y: -DOT_R / 100 } as const;

type Vec = { x: number; y: number; s: number };

/** Rencana segmen lepas landas: kurva Hermite dari koma ke titik sambung orbit. */
export type Takeoff = {
  p0: Vec;
  p1: Vec;
  m0: Vec;
  m1: Vec;
  /** Waktu lintasan orbit di titik sambung. */
  joinT: number;
  /** Lama segmen (detik). */
  duration: number;
  /** Kecepatan orbit di titik sambung (px/detik), dipakai untuk sikap selama lepas landas. */
  speed: number;
};

/**
 * Menyusun segmen lepas landas. Kecepatan di titik sambung = H'(1) · ds/du,
 * dengan ds/du = 2/T di u = T; maka m1 = v · T / 2 membuat kecepatan sama
 * persis dengan orbit.
 */
export function planTakeoff(orbit: FlightKey[], comma: { x: number; y: number }, duration: number = TAKEOFF.duration): Takeoff {
  const joinT = orbit[TAKEOFF.joinKey].t;
  // Kecepatan orbit di titik sambung dengan selisih sangat kecil (sampleFlight
  // memakai ±8 ms, cukup untuk sikap tetapi kurang tepat untuk menyambung).
  const h = 1e-5;
  const a = positionAt(orbit, joinT - h);
  const b = positionAt(orbit, joinT + h);
  const c = positionAt(orbit, joinT);
  const j = { ...c, vx: (b.x - a.x) / (2 * h), vy: (b.y - a.y) / (2 * h), vs: (b.s - a.s) / (2 * h) };
  const k = duration / 2;
  const reach = Math.hypot(j.x - comma.x, j.y - comma.y);
  return {
    p0: { x: comma.x, y: comma.y, s: 1 },
    p1: { x: j.x, y: j.y, s: j.s },
    // Naik miring ke kiri atas (y layar ke bawah, jadi negatif = naik).
    m0: { x: -Math.cos(TAKEOFF.angle) * reach, y: -Math.sin(TAKEOFF.angle) * reach, s: 0 },
    m1: { x: j.vx * k, y: j.vy * k, s: j.vs * k },
    joinT,
    duration,
    speed: Math.hypot(j.vx, j.vy),
  };
}

/** Titik dan garis singgung kurva Hermite pada parameter s (0..1). */
function hermite(h: Takeoff, s: number): { p: Vec; d: Vec } {
  const s2 = s * s;
  const s3 = s2 * s;
  const h00 = 2 * s3 - 3 * s2 + 1;
  const h10 = s3 - 2 * s2 + s;
  const h01 = -2 * s3 + 3 * s2;
  const h11 = s3 - s2;
  const d00 = 6 * s2 - 6 * s;
  const d10 = 3 * s2 - 4 * s + 1;
  const d01 = -6 * s2 + 6 * s;
  const d11 = 3 * s2 - 2 * s;
  const mix = (a: number, b: number, c: number, e: number, f: (v: Vec) => number) =>
    a * f(h.p0) + b * f(h.m0) + c * f(h.p1) + e * f(h.m1);
  const fx = (v: Vec) => v.x;
  const fy = (v: Vec) => v.y;
  const fs = (v: Vec) => v.s;
  return {
    p: { x: mix(h00, h10, h01, h11, fx), y: mix(h00, h10, h01, h11, fy), s: mix(h00, h10, h01, h11, fs) },
    d: { x: mix(d00, d10, d01, d11, fx), y: mix(d00, d10, d01, d11, fy), s: mix(d00, d10, d01, d11, fs) },
  };
}

/** Seluruh terbang: lepas landas, orbit, lalu sapuan. */
export type FlightPlan = {
  takeoff: Takeoff;
  orbit: FlightKey[];
  sweep: FlightKey[];
};

/** Satu cuplikan terbang. Kecepatan di sini adalah kecepatan untuk SIKAP (lihat flightSample). */
export type FlightSample = Vec & { vx: number; vy: number; vs: number; sweeping: boolean };

/** Waktu lintasan orbit/sapuan (detik) pada u detik sejak burung muncul. */
export function pathTime(takeoff: Pick<Takeoff, "joinT" | "duration">, u: number): number {
  return takeoff.joinT + u - takeoff.duration;
}

/** Lama terbang sesungguhnya (detik): lepas landas, lalu sisa lintasan sampai akhir sapuan. */
export function flightLength(plan: FlightPlan): number {
  return plan.takeoff.duration + plan.sweep[plan.sweep.length - 1].t - plan.takeoff.joinT;
}

/** Waktu mulai sapuan (waktu lintasan). */
export const sweepStart = (plan: FlightPlan) => plan.sweep[0].t;

/**
 * Posisi, skala, dan kecepatan-sikap pada u detik sejak burung muncul.
 * - Lepas landas: kecepatan = arah garis singgung × kecepatan orbit di titik
 *   sambung. Besar kecepatan sesungguhnya (nol di awal) tidak dipakai untuk
 *   sikap, jadi rangkong menghadap arah geraknya sejak bingkai pertama. Di
 *   titik sambung nilainya sama persis dengan kecepatan orbit.
 * - Sesudahnya: kecepatan lintasan sesungguhnya.
 */
export function flightSample(plan: FlightPlan, u: number): FlightSample {
  const h = plan.takeoff;
  const t = pathTime(h, u);
  const sweeping = t >= sweepStart(plan) - 0.1;
  if (u < h.duration) {
    const x = Math.max(0, u) / h.duration;
    const { p, d } = hermite(h, x * x);
    const k = h.speed / Math.max(1e-9, Math.hypot(d.x, d.y));
    return { ...p, vx: d.x * k, vy: d.y * k, vs: d.s * k, sweeping: false };
  }
  return { ...sampleFlight(sweeping ? plan.sweep : plan.orbit, t), sweeping };
}

/**
 * Pencuplik untuk attitudeAlong (yang mencuplik ±0,12 s di sekitar u): tetap
 * di satu bagian lintasan, supaya laju belok tidak tercampur lompatan antara
 * akhir orbit dan awal sapuan (keduanya di luar layar).
 */
export function attitudeSampler(plan: FlightPlan, sweeping: boolean): (u: number) => FlightSample {
  return (u) => {
    const t = pathTime(plan.takeoff, u);
    if (sweeping) return { ...sampleFlight(plan.sweep, t), sweeping: true };
    const q = flightSample(plan, u);
    return q.sweeping ? { ...sampleFlight(plan.orbit, t), sweeping: false } : q;
  };
}

/** Posisi di layar yang sesungguhnya pada u (untuk uji kecepatan lepas landas). */
export function flightPosition(plan: FlightPlan, u: number): Vec {
  const s = flightSample(plan, u);
  return { x: s.x, y: s.y, s: s.s };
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
export function flapStartPhase(takeoff: Pick<Takeoff, "joinT" | "duration">, sweepAt: number): number {
  return flapPhase(pathTime(takeoff, EMERGE.unfold), sweepAt);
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
 * Penghalus arah hadap: tiap bingkai putaran model mendekati putaran sasaran
 * secara eksponensial (konstanta waktu `tau`), dan langkahnya dibatasi
 * `maxRate` rad/detik. Diset ulang saat mulai, saat waktu mundur, atau saat
 * melompat lebih dari 0,25 s (misalnya timeline dilompati), dan saat burung
 * sengaja berpindah (mulai sapuan di luar layar).
 */
export class AttitudeSmoother {
  private readonly q = new THREE.Quaternion();
  private ready = false;
  private last = 0;

  constructor(
    readonly tau: number = 0.15,
    readonly maxRate: number = 3.0,
  ) {}

  reset() {
    this.ready = false;
  }

  /** Putaran yang dipakai pada waktu `time` (detik) menuju `target`. */
  update(target: THREE.Quaternion, time: number): THREE.Quaternion {
    const dt = time - this.last;
    this.last = time;
    if (!this.ready || dt < 0 || dt > 0.25) {
      this.ready = true;
      return this.q.copy(target);
    }
    const angle = this.q.angleTo(target);
    if (angle < 1e-9 || dt === 0) return this.q;
    const step = Math.min(angle * (1 - Math.exp(-dt / this.tau)), this.maxRate * dt);
    return this.q.rotateTowards(target, step);
  }
}

/**
 * Model yang dipakai saat burung muncul: model GLB bila sudah termuat dan
 * tidak gagal; selain itu rig prosedural lama sebagai cadangan.
 */
export function pickBirdModel(state: { glbReady: boolean; glbFailed: boolean }): "glb" | "rig" {
  return state.glbReady && !state.glbFailed ? "glb" : "rig";
}
