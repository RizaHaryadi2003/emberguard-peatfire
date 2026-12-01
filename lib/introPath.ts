// Lintasan terbang rangkong pada pembuka: SATU kurva 3D kontinu.
//
// Ruang dunia: x ke kanan, y ke atas, z ke arah kamera; satuan = px CSS
// pada bidang teks (z = 0). Kamera perspektif berada di (0, 0, D) dan
// menghadap −z, dengan D dipilih supaya 1 satuan di bidang teks = 1 px layar.
//
// Lintasan disusun dalam tiga lapis yang terpisah:
//   1. BENTUK: kurva Hermite kubik melewati titik-titik arah (waypoints) —
//      lepas landas dari koma, satu lengkung besar menjauh dan berbelok,
//      meluncur turun mendekati kamera, menyapu kata, lalu keluar ke kanan.
//      Ditambah derau organik halus (bukan sinus seragam) pada arah dan
//      ketinggian. Kurva lalu diparameterisasi dengan panjang busur.
//   2. KECEPATAN: profil di sepanjang busur dari energi (lambat saat tinggi,
//      cepat saat rendah), mulai dari diam di koma, dihaluskan, lalu
//      diskalakan supaya lama terbang = PATH.duration.
//   3. DINAMIKA: dihitung per 1/240 s dari posisi terhadap waktu — arah
//      hadap dari kecepatan, kemiringan (bank) dari percepatan lateral dan
//      pitch dari kecepatan vertikal, keduanya lewat pegas-redam; fase
//      kepakan dan bobot meluncur dari laju menanjak/menurun.
// Semua dihitung sekali per ukuran layar, jadi hasilnya sama di setiap
// pemutaran dan tidak bergantung laju bingkai.

import { clamp } from "./bird3d";
import type { FlightLayout } from "./introFlight";
import { seeded } from "./random";

export type V3 = [number, number, number];

const DEG = Math.PI / 180;

/** Parameter lintasan (satuan px dunia, detik, radian). */
export const PATH = {
  /** Sudut pandang vertikal kamera perspektif. */
  fovDeg: 32,
  /** Lama terbang dari koma sampai keluar layar. */
  duration: 7.3,
  /** Arah lepas landas: sudut naik di layar (ke kiri atas) dan sedikit menjauh. */
  takeoffAngle: 45 * DEG,
  takeoffAway: 0.3,
  /** Jarak busur untuk mencapai kecepatan jelajah dari diam (percepatan tetap). */
  rampDistance: 420,
  /** Pengaruh ketinggian pada kecepatan (energi): v² ∝ 1 + energy · turunnya ketinggian / rentang. */
  energy: 0.7,
  /**
   * Penyeimbang kecepatan layar: kecepatan dunia dikalikan J^(−screenBalance),
   * dengan J = px layar per px dunia di sepanjang lintasan. 0 = kecepatan dunia
   * murni (yang menjauh/mendekat kamera tampak hampir diam); 1 = kecepatan layar rata.
   */
  screenBalance: 0.75,
  /** Penghalus profil kecepatan (simpangan baku jendela Gauss, px busur). */
  speedSmooth: 140,
  /** Gravitasi (m/s²), untuk bank pada belokan terkoordinasi. */
  gravity: 9.81,
  /** Kemiringan sayap maksimum. */
  maxBank: 55 * DEG,
  bankOmega: 6.5,
  bankZeta: 0.85,
  /** Batas laju perubahan bank (rad/s): sayap tidak menyentak saat keluar dari tikungan. */
  maxRollRate: 1.9,
  /**
   * Arah badan mengikuti arah gerak lewat pegas-redam kritis dengan batas laju
   * belok, jadi pada tikungan tajam badan sedikit menyerong, tidak kaku menempel garis.
   */
  headingOmega: 6,
  maxYawRate: 2.3,
  /** Pitch = gain × sudut lintasan, dibatasi, lewat pegas-redam. */
  pitchGain: 0.6,
  maxPitch: 32 * DEG,
  pitchOmega: 6,
  pitchZeta: 0.95,
  /** Kepakan: frekuensi dasar dan tambahan saat menanjak (Hz). */
  flapBase: 2.0,
  flapClimb: 1.5,
  /** Bobot meluncur mengikuti sasaran dengan jeda (detik). */
  glideLag: 0.3,
  /** Derau organik: amplitudo menyamping dan tegak (px), panjang gelombang (px busur), benih. */
  noiseLat: 16,
  noiseUp: 9,
  noiseWave: 1000,
  noiseSeed: 7,
  /** Langkah tabel waktu. */
  dt: 1 / 240,
} as const;

/** Jarak kamera ke bidang teks agar 1 satuan dunia di z = 0 sama dengan 1 px layar. */
export function cameraDistance(vh: number, fovDeg: number = PATH.fovDeg): number {
  return vh / 2 / Math.tan((fovDeg * DEG) / 2);
}

/** Proyeksi titik dunia ke layar (px CSS, y ke bawah) dan faktor skala perspektif. */
export function project(vw: number, vh: number, D: number, p: V3): { x: number; y: number; f: number } {
  const f = D / (D - p[2]);
  return { x: vw / 2 + p[0] * f, y: vh / 2 - p[1] * f, f };
}

const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mul = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
const len = (a: V3) => Math.hypot(a[0], a[1], a[2]);
const norm = (a: V3): V3 => mul(a, 1 / Math.max(1e-9, len(a)));

/**
 * Titik-titik arah lintasan. Tiap titik ditentukan sebagai posisi di layar
 * (px dari pusat layar, y ke bawah) dan kedalaman z, lalu diangkat ke ruang
 * dunia, jadi bentuk lengkung di layar terkendali di semua ukuran layar:
 * naik dari koma ke kiri atas sambil menjauh, satu busur besar turun di sisi
 * kiri sambil mendekat, menyapu kata dari kiri ke kanan dari dekat, lalu
 * keluar di kanan. Indeks SWEEP_FROM menandai awal sapuan (penghapusan huruf).
 */
export const SWEEP_FROM = 7;
export function waypoints(L: FlightLayout, D: number): V3[] {
  const W = L.vw / 2;
  const H = L.vh / 2;
  const u = L.textW / 2;
  const h = L.textH;
  const lift = (xs: number, ys: number, z: number): V3 => {
    const k = (D - z) / D;
    return [xs * k, -ys * k, z];
  };
  const near = 0.52 * D;
  const fNear = D / (D - near);
  const reach = (L.birdFront + L.birdBack) * fNear;
  return [
    lift(L.comma.x, L.comma.y, 0),
    // Menanjak dengan busur lebar ke kiri atas, mulai menjauh.
    lift(L.comma.x - 0.4 * u, L.comma.y - 1.1 * h, -0.15 * D),
    // Di atas teks, tinggi dan jauh.
    lift(-0.1 * u, -0.52 * H, -0.45 * D),
    // Puncak kiri atas: lengkung besar membulat mulai berbelok turun. Kedalaman
    // berubah perlahan supaya belokan di ruang dunia tersebar di busur panjang.
    lift(-0.55 * W, -0.54 * H, -0.54 * D),
    lift(-0.76 * W, -0.34 * H, -0.46 * D),
    // Sisi kiri: turun sambil mendekat.
    lift(-0.82 * W, -0.04 * H, -0.32 * D),
    lift(-0.74 * W, 0.12 * H, -0.15 * D),
    // Meluncur mendekati kamera dan mulai menyapu dari kiri teks.
    lift(-Math.max(0.5 * W, u + 0.5 * reach), 0.1 * h, 0.17 * D),
    // Menyapu kata dari dekat.
    lift(0, 0.03 * h, 0.44 * D),
    lift(0.55 * W, -0.04 * h, near),
    // Keluar ke kanan sampai ekor lewat tepi layar.
    lift(W + 1.6 * reach + 40, -0.12 * h, near),
  ];
}

/** Derau nilai 1D halus (interpolasi kuintik, kontinu sampai turunan kedua), −1..1. */
function valueNoise(seed: number, count: number): (x: number) => number {
  const rnd = seeded(seed);
  const vals = Array.from({ length: count + 2 }, () => rnd() * 2 - 1);
  return (x) => {
    const i = Math.floor(x);
    const f = x - i;
    const k = f * f * f * (f * (f * 6 - 15) + 10);
    const a = vals[clamp(i, 0, count + 1)];
    const b = vals[clamp(i + 1, 0, count + 1)];
    return a + (b - a) * k;
  };
}

/** Kurva Hermite berantai melewati titik-titik arah; arah garis singgung bersambung (G1). */
function shapeCurve(pts: V3[], startDir: V3, samplesPerSeg = 400): V3[] {
  const n = pts.length;
  const tang: V3[] = pts.map((p, i) => {
    if (i === 0) return norm(startDir);
    if (i === n - 1) return norm(sub(p, pts[i - 1]));
    return norm(add(norm(sub(p, pts[i - 1])), norm(sub(pts[i + 1], p))));
  });
  const out: V3[] = [pts[0]];
  for (let i = 0; i < n - 1; i++) {
    const p0 = pts[i];
    const p1 = pts[i + 1];
    const L = len(sub(p1, p0));
    const m0 = mul(tang[i], L);
    const m1 = mul(tang[i + 1], L);
    for (let k = 1; k <= samplesPerSeg; k++) {
      const s = k / samplesPerSeg;
      const s2 = s * s;
      const s3 = s2 * s;
      const h00 = 2 * s3 - 3 * s2 + 1;
      const h10 = s3 - 2 * s2 + s;
      const h01 = -2 * s3 + 3 * s2;
      const h11 = s3 - s2;
      out.push(add(add(mul(p0, h00), mul(m0, h10)), add(mul(p1, h01), mul(m1, h11))));
    }
  }
  return out;
}

/** Panjang busur kumulatif sebuah garis patah. */
function arcLengths(pts: V3[]): number[] {
  const s = [0];
  for (let i = 1; i < pts.length; i++) s.push(s[i - 1] + len(sub(pts[i], pts[i - 1])));
  return s;
}

/** Nilai pada busur σ dari garis patah (pencarian biner + interpolasi linear). */
function atArc(pts: V3[], arc: number[], sigma: number): V3 {
  const n = arc.length;
  if (sigma <= 0) return pts[0];
  if (sigma >= arc[n - 1]) return pts[n - 1];
  let lo = 0;
  let hi = n - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (arc[mid] <= sigma) lo = mid;
    else hi = mid;
  }
  const k = (sigma - arc[lo]) / (arc[hi] - arc[lo]);
  return add(pts[lo], mul(sub(pts[hi], pts[lo]), k));
}

/** Tabel terbang per PATH.dt detik. */
export type FlightTrack = {
  vw: number;
  vh: number;
  D: number;
  duration: number;
  /** Waktu mulai sapuan (huruf boleh dihapus sesudahnya). */
  sweepStart: number;
  /** Per langkah waktu: posisi dunia, kecepatan dunia, sikap (radian), laju belok, fase kepakan, bobot meluncur. */
  pos: V3[];
  vel: V3[];
  yaw: number[];
  pitch: number[];
  roll: number[];
  yawRate: number[];
  phase: number[];
  glide: number[];
};

export type TrackSample = {
  pos: V3;
  vel: V3;
  yaw: number;
  pitch: number;
  roll: number;
  yawRate: number;
  phase: number;
  glide: number;
  sweeping: boolean;
};

/**
 * Menyusun tabel terbang untuk satu tata letak.
 * @param pxPerMeter px dunia per meter ukuran burung (untuk gravitasi pada bank)
 * @param flapFrom detik saat kepakan dimulai (fase 0 = bingkai pertama klip flap)
 */
export function buildFlight(L: FlightLayout, pxPerMeter: number, flapFrom: number): FlightTrack {
  const D = cameraDistance(L.vh);
  const wps = waypoints(L, D);
  const a = PATH.takeoffAngle;
  const base = shapeCurve(wps, [-Math.cos(a), Math.sin(a), -PATH.takeoffAway]);
  const baseArc = arcLengths(base);
  const total0 = baseArc[baseArc.length - 1];

  // Batas busur tiap titik arah (titik arah ke-i ada di sampel i × 400).
  const wpArc = wps.map((_, i) => baseArc[Math.min(baseArc.length - 1, i * 400)]);

  // ---- Derau organik: menyamping (mengubah arah) dan tegak, halus dan tidak periodik ----
  const nLat = valueNoise(PATH.noiseSeed, Math.ceil(total0 / PATH.noiseWave) + 2);
  const nLat2 = valueNoise(PATH.noiseSeed + 11, Math.ceil((total0 * 1.7) / PATH.noiseWave) + 2);
  const nUp = valueNoise(PATH.noiseSeed + 29, Math.ceil((total0 * 1.4) / PATH.noiseWave) + 2);
  const smooth01 = (x: number) => {
    const k = clamp(x, 0, 1);
    return k * k * (3 - 2 * k);
  };
  const shaped: V3[] = base.map((p, i) => {
    const s = baseArc[i];
    // Tanpa derau di koma, penuh di udara, dikecilkan saat menyapu kata.
    const env = smooth01((s - 150) / 350) * (1 - 0.7 * smooth01((s - wpArc[SWEEP_FROM]) / 300));
    const prev = base[Math.max(0, i - 1)];
    const next = base[Math.min(base.length - 1, i + 1)];
    const d = sub(next, prev);
    const side = norm([-d[2], 0, d[0]]);
    const x = s / PATH.noiseWave;
    const lat = (nLat(x) + 0.35 * nLat2(x * 1.7)) * PATH.noiseLat * env;
    const up = nUp(x * 1.4) * PATH.noiseUp * env;
    return add(add(p, mul(side, lat)), [0, up, 0]);
  });
  const arc = arcLengths(shaped);
  const total = arc[arc.length - 1];

  // ---- Profil kecepatan dari energi, dihaluskan, mulai dari diam ----
  const ys = shaped.map((p) => p[1]);
  const yTop = Math.max(...ys);
  const yLow = Math.min(...ys);
  const screenOf = (p: V3) => project(L.vw, L.vh, D, p);
  const jac = shaped.map((p, i) => {
    const q = shaped[Math.min(shaped.length - 1, i + 1)];
    const o = shaped[Math.max(0, i - 1)];
    const a2 = screenOf(o);
    const b2 = screenOf(q);
    return Math.hypot(b2.x - a2.x, b2.y - a2.y) / Math.max(1e-6, len(sub(q, o)));
  });
  const rawV = shaped.map(
    (p, i) => Math.sqrt(1 + (PATH.energy * (yTop - p[1])) / Math.max(1, yTop - yLow)) * Math.pow(Math.max(0.05, jac[i]), -PATH.screenBalance),
  );
  const smoothV = gaussianSmooth(rawV, arc, PATH.speedSmooth);
  const vRel = smoothV.map((v, i) => v * Math.sqrt(Math.min(1, arc[i] / PATH.rampDistance)));

  // Waktu relatif lalu skala agar total = PATH.duration.
  const tRel = [0];
  for (let i = 1; i < arc.length; i++) {
    const vm = Math.max(1e-6, (vRel[i - 1] + vRel[i]) / 2);
    tRel.push(tRel[i - 1] + (arc[i] - arc[i - 1]) / vm);
  }
  const lambda = tRel[tRel.length - 1] / PATH.duration;
  const times = tRel.map((t) => t / lambda);
  const sweepSigma = atArcScalar(arc, wpArc[SWEEP_FROM] * (total / total0));
  const sweepStart = interp(arc, times, sweepSigma);

  // ---- Posisi terhadap waktu, langkah tetap ----
  const dt = PATH.dt;
  const steps = Math.ceil(PATH.duration / dt);
  const pos: V3[] = [];
  for (let k = 0; k <= steps; k++) {
    const sigma = interp(times, arc, Math.min(PATH.duration, k * dt));
    pos.push(atArc(shaped, arc, sigma));
  }
  const vel: V3[] = pos.map((_, k) => {
    const a0 = pos[Math.max(0, k - 1)];
    const a1 = pos[Math.min(steps, k + 1)];
    const span = (Math.min(steps, k + 1) - Math.max(0, k - 1)) * dt;
    return mul(sub(a1, a0), 1 / span);
  });
  const acc: V3[] = vel.map((_, k) => {
    const a0 = vel[Math.max(0, k - 1)];
    const a1 = vel[Math.min(steps, k + 1)];
    const span = (Math.min(steps, k + 1) - Math.max(0, k - 1)) * dt;
    return mul(sub(a1, a0), 1 / span);
  });

  // ---- Arah hadap: sasaran dari kecepatan mendatar (dibuka agar tidak meloncat ±2π),
  // lalu badan mengikutinya lewat pegas-redam kritis berbatas laju belok ----
  const heading: number[] = [];
  for (let k = 0; k <= steps; k++) {
    // Di koma kecepatan nol: pakai arah lepas landas.
    const v = len(vel[k]) < 1 ? vel[Math.min(steps, 8)] : vel[k];
    let y = Math.atan2(-v[2], v[0]);
    if (k > 0) {
      while (y - heading[k - 1] > Math.PI) y -= 2 * Math.PI;
      while (y - heading[k - 1] < -Math.PI) y += 2 * Math.PI;
    }
    heading.push(y);
  }
  const yaw: number[] = [];
  const yawRate: number[] = [];
  let hy = heading[0];
  let hv = 0;
  for (let k = 0; k <= steps; k++) {
    if (k > 0) {
      const w = PATH.headingOmega;
      hv += (w * w * (heading[k] - hy) - 2 * w * hv) * dt;
      hv = clamp(hv, -PATH.maxYawRate, PATH.maxYawRate);
      hy += hv * dt;
    }
    yaw.push(hy);
    yawRate.push(hv);
  }

  // ---- Bank (percepatan lateral) dan pitch (kecepatan vertikal), lewat pegas-redam ----
  const g = PATH.gravity * pxPerMeter;
  const roll: number[] = [];
  const pitch: number[] = [];
  let r = 0;
  let rv = 0;
  let p = 0;
  let pv = 0;
  for (let k = 0; k <= steps; k++) {
    const y = yaw[k];
    // Arah sayap kanan di dunia untuk arah hadap ini (lihat rotation() di bird3d.ts).
    const right: V3 = [Math.sin(y), 0, Math.cos(y)];
    const aLat = acc[k][0] * right[0] + acc[k][2] * right[2];
    const rollTarget = clamp(Math.atan2(aLat, g), -PATH.maxBank, PATH.maxBank);
    const v = vel[len(vel[k]) < 1 ? Math.min(steps, 8) : k];
    const pitchTarget = clamp(PATH.pitchGain * Math.atan2(v[1], Math.hypot(v[0], v[2])), -PATH.maxPitch, PATH.maxPitch);
    if (k === 0) {
      r = rollTarget;
      p = pitchTarget;
    } else {
      rv += (PATH.bankOmega ** 2 * (rollTarget - r) - 2 * PATH.bankZeta * PATH.bankOmega * rv) * dt;
      rv = clamp(rv, -PATH.maxRollRate, PATH.maxRollRate);
      r += rv * dt;
      pv += (PATH.pitchOmega ** 2 * (pitchTarget - p) - 2 * PATH.pitchZeta * PATH.pitchOmega * pv) * dt;
      p += pv * dt;
    }
    roll.push(clamp(r, -PATH.maxBank, PATH.maxBank));
    pitch.push(p);
  }

  // ---- Kepakan dan meluncur dari laju menanjak/menurun ----
  const phase: number[] = [];
  const glide: number[] = [];
  let ph = 0;
  let gl = 0;
  for (let k = 0; k <= steps; k++) {
    const t = k * dt;
    const v = vel[k];
    const climb = v[1] / Math.max(1, len(v));
    const climb01 = clamp(climb / 0.4, 0, 1);
    const descending = smooth01((-climb - 0.03) / 0.15);
    const sweeping = smooth01((t - sweepStart + 0.4) / 0.6);
    const glideTarget = Math.max(descending, sweeping);
    gl = k === 0 ? glideTarget : gl + (glideTarget - gl) * (1 - Math.exp(-dt / PATH.glideLag));
    glide.push(gl);
    // Fase hanya berjalan sesudah unfold; makin kuat menanjak makin cepat. Saat
    // meluncur kepakan melambat (bobot klip flap juga turun ke nol).
    if (t > flapFrom) ph += 2 * Math.PI * (PATH.flapBase + PATH.flapClimb * climb01) * (1 - 0.6 * gl) * dt;
    phase.push(t > flapFrom ? ph : 2 * Math.PI * PATH.flapBase * (t - flapFrom));
  }

  // Akhir terbang: saat ujung ekor (di belakang badan, searah gerak) lewat
  // tepi kanan layar. Sesudah itu tidak ada yang terlihat lagi.
  let end = steps;
  for (let k = Math.floor(steps / 2); k <= steps; k++) {
    const d = norm(len(vel[k]) < 1 ? [1, 0, 0] : vel[k]);
    const tail = sub(pos[k], mul(d, L.birdBack));
    if (project(L.vw, L.vh, D, tail).x > L.vw + 4) {
      end = k;
      break;
    }
  }
  const cut = <T,>(a: T[]) => a.slice(0, end + 1);
  return {
    vw: L.vw,
    vh: L.vh,
    D,
    duration: end * dt,
    sweepStart,
    pos: cut(pos),
    vel: cut(vel),
    yaw: cut(yaw),
    pitch: cut(pitch),
    roll: cut(roll),
    yawRate: cut(yawRate),
    phase: cut(phase),
    glide: cut(glide),
  };
}

/** Penghalus Gauss pada nilai di sepanjang busur (jendela dalam px busur). */
function gaussianSmooth(vals: number[], arc: number[], sd: number): number[] {
  const out = new Array<number>(vals.length);
  let lo = 0;
  let hi = 0;
  for (let i = 0; i < vals.length; i++) {
    while (arc[i] - arc[lo] > 3 * sd) lo++;
    while (hi < vals.length - 1 && arc[hi + 1] - arc[i] <= 3 * sd) hi++;
    let sum = 0;
    let w = 0;
    for (let j = lo; j <= hi; j++) {
      const d = (arc[j] - arc[i]) / sd;
      const k = Math.exp(-0.5 * d * d);
      sum += vals[j] * k;
      w += k;
    }
    out[i] = sum / w;
  }
  return out;
}

/** Interpolasi linear y(x) pada tabel x yang naik. */
function interp(xs: number[], ys: number[], x: number): number {
  const n = xs.length;
  if (x <= xs[0]) return ys[0];
  if (x >= xs[n - 1]) return ys[n - 1];
  let lo = 0;
  let hi = n - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (xs[mid] <= x) lo = mid;
    else hi = mid;
  }
  const k = (x - xs[lo]) / (xs[hi] - xs[lo]);
  return ys[lo] + (ys[hi] - ys[lo]) * k;
}

const atArcScalar = (arc: number[], sigma: number) => clamp(sigma, 0, arc[arc.length - 1]);

/** Keadaan terbang pada waktu t (detik sejak burung muncul), diinterpolasi dari tabel. */
export function sampleTrack(tr: FlightTrack, t: number): TrackSample {
  const x = clamp(t, 0, tr.duration) / PATH.dt;
  const i = Math.min(tr.pos.length - 2, Math.floor(x));
  const k = x - i;
  const lerp = (a: number, b: number) => a + (b - a) * k;
  const lerp3 = (a: V3, b: V3): V3 => [lerp(a[0], b[0]), lerp(a[1], b[1]), lerp(a[2], b[2])];
  return {
    pos: lerp3(tr.pos[i], tr.pos[i + 1]),
    vel: lerp3(tr.vel[i], tr.vel[i + 1]),
    yaw: lerp(tr.yaw[i], tr.yaw[i + 1]),
    pitch: lerp(tr.pitch[i], tr.pitch[i + 1]),
    roll: lerp(tr.roll[i], tr.roll[i + 1]),
    yawRate: lerp(tr.yawRate[i], tr.yawRate[i + 1]),
    phase: lerp(tr.phase[i], tr.phase[i + 1]),
    glide: lerp(tr.glide[i], tr.glide[i + 1]),
    sweeping: t >= tr.sweepStart,
  };
}
