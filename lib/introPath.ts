// Lintasan terbang rangkong pada pembuka: SATU kurva 3D kontinu.
//
// Ruang dunia: x ke kanan, y ke atas, z ke arah kamera; satuan = px CSS
// pada bidang teks (z = 0). Kamera perspektif berada di (0, 0, D) dan
// menghadap −z, dengan D dipilih supaya 1 satuan di bidang teks = 1 px layar.
//
// Lintasan disusun dalam tiga lapis yang terpisah:
//   1. BENTUK: kurva Hermite kubik melewati titik-titik arah (waypoints) —
//      lepas landas dari titik di akhir kata (searah pose awal: naik sambil
//      mendekat kamera, lalu membelok ke kanan dan menjauh), SATU putaran
//      orbit besar mengelilingi kata: lintasan belakang tinggi dan jauh dari
//      kanan ke kiri, belokan kiri menukik sambil mendekat, lalu lintasan
//      depan = sapuan pelan rendah di atas kata dari kiri ke kanan, dan
//      keluar ke kanan. Arah mendatar di layar hanya berbalik sekali.
//      Ditambah derau organik halus (bukan sinus seragam) pada arah dan
//      ketinggian. Kurva lalu diparameterisasi dengan panjang busur.
//   2. KECEPATAN: profil di sepanjang busur dari energi (lambat saat tinggi,
//      cepat saat rendah) dikali pengali tiap bagian (kencang saat menukik,
//      pelan saat menyapu), mulai dari diam di titik, dihaluskan, lalu
//      diskalakan supaya tiap bagian sesuai lama sasarannya.
//   3. DINAMIKA: dihitung per 1/240 s dari posisi terhadap waktu — arah
//      hadap dari kecepatan (dihaluskan Gauss simetris, tanpa jeda, jadi paruh
//      selalu di depan); kemiringan (bank) dari percepatan lateral yang dibaca
//      sedikit di depan, jadi badan miring SEBELUM berbelok; pitch dari
//      kecepatan vertikal lewat pegas-redam; fase kepakan dan bobot meluncur
//      dari menanjak/menukik dan dari belokan yang akan datang.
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
  /** Batas atas lama terbang (detik); lama sesungguhnya bergantung ukuran layar. */
  duration: 10.5,
  /** Lama lintasan belakang orbit: dari kanan atas (θ 45°) lewat belakang ke sisi kiri (θ 180°). */
  orbitDuration: 1.9,
  /**
   * Lama sasaran tiap bagian lain (detik). Pengali kecepatan tiap bagian
   * disetel berulang sampai lama hasilnya sama dengan sasaran; bentuk
   * kecepatan di dalam bagian tetap dari energi, dan sambungannya dihaluskan.
   * Lepas landas cukup panjang supaya sayap sudah terbuka sebelum melaju.
   */
  takeoffDuration: 2.9,
  /** Belokan kiri: dari sisi kiri orbit, menukik sambil mendekat, sampai awal sapuan. */
  diveDuration: 0.7,
  sweepDuration: 3.2,
  exitDuration: 0.6,
  /**
   * Orbit di layar: jari-jari mendatar (× setengah lebar layar, paling besar
   * orbitRadiusText × setengah lebar kata), tinggi tengah dan beda tinggi
   * depan–belakang (× tinggi huruf).
   */
  orbitRadius: 0.78,
  orbitRadiusText: 1.5,
  orbitHeight: 1.95,
  orbitTilt: 1.2,
  /** Kedalaman orbit: pusat dan jari-jari (× jarak kamera). Belakang = jauh, depan = dekat. */
  orbitDepth: -0.12,
  orbitDepthRadius: 0.38,
  /** Batas jari-jari kedalaman orbit (× jari-jari mendatar orbit). */
  orbitDepthMax: 1.25,
  /** Variasi halus tinggi (× tinggi huruf) dan kedalaman (× jarak kamera) dua kali per putaran. */
  orbitWobbleY: 0.18,
  orbitWobbleZ: 0.05,
  /**
   * Arah lepas landas dari titik (dunia): naik sambil mendekat kamera, searah
   * pose awal yang menghadap kamera. Jadi badan tidak perlu diputar di tempat;
   * arah hadapnya berubah lewat belokan sungguhan ke kanan.
   */
  takeoffDir: [0, 1, 0.5] as const,
  /** Kedalaman titik antara lepas landas (× jarak kamera, positif = mendekat). */
  takeoffNear: 0.12,
  /** Titik antara lepas landas di kanan sisi orbit (× jari-jari orbit), supaya belokan pertama lebar. */
  takeoffWide: 0.3,
  /**
   * Bentuk percepatan lepas landas: laju ∝ (busur/ramp)^takeoffEase. Makin besar,
   * makin lama rangkong hampir diam (naik pelan) selagi sayap membuka.
   */
  takeoffEase: 0.35,
  /** Pengali kecepatan awal tiap bagian (disetel ulang terhadap lama sasaran). */
  speedTakeoff: 0.4,
  speedOrbit: 1,
  speedDive: 1.35,
  speedSweep: 0.3,
  speedExit: 0.8,
  /**
   * Saat menyapu kata, rangkong dimiringkan sedikit ke arah kamera supaya
   * permukaan atas sayapnya terlihat; tanpa ini kamera menatapnya tepat dari
   * samping dan sayap terbentang tampak sebagai garis tipis.
   */
  sweepBank: 22 * DEG,
  /** Bobot meluncur saat menyapu: sisanya kepakan pelan, jadi sayap tetap bergerak. */
  sweepGlide: 0.55,
  /** Kedalaman saat menyapu kata (× jarak kamera): sedikit di depan teks. */
  sweepDepth: 0.12,
  /** Pengaruh ketinggian pada kecepatan (energi): v² ∝ 1 + energy · turunnya ketinggian / rentang. */
  energy: 0.7,
  /**
   * Penyeimbang kecepatan layar: kecepatan dunia dikalikan J^(−screenBalance),
   * dengan J = px layar per px dunia di sepanjang lintasan. 0 = kecepatan dunia
   * murni (yang menjauh/mendekat kamera tampak hampir diam); 1 = kecepatan layar rata.
   */
  screenBalance: 0.7,
  /** Batas bawah J untuk penyeimbang, supaya gerak lurus menjauh kamera tidak dipercepat berlebihan. */
  screenBalanceFloor: 0.3,
  /** Penghalus profil kecepatan (simpangan baku jendela Gauss, × setengah lebar layar). */
  speedSmooth: 0.07,
  /** Gravitasi (m/s²), untuk bank pada belokan terkoordinasi. */
  gravity: 9.81,
  /** Kemiringan sayap maksimum. */
  maxBank: 58 * DEG,
  /**
   * Bank dihitung dari percepatan lateral sekian detik DI DEPAN (burung miring
   * lebih dulu, baru berbelok), lalu dihaluskan Gauss simetris (detik).
   */
  bankLead: 0.2,
  bankSmooth: 0.12,
  /** Batas laju perubahan bank (rad/s): sayap tidak menyentak. */
  maxRollRate: 2.4,
  /**
   * Arah badan = arah gerak dihaluskan Gauss simetris terhadap waktu
   * (simpangan baku, detik). Penghalus simetris tidak menimbulkan jeda,
   * jadi badan tidak tertinggal dan tidak tampak terbang ekor lebih dulu.
   */
  headingSmooth: 0.25,
  /** Pitch = gain × sudut lintasan, dibatasi, lewat pegas-redam. */
  pitchGain: 0.6,
  maxPitch: 32 * DEG,
  pitchOmega: 5,
  pitchZeta: 0.95,
  /** Di belokan miring hidung sedikit naik (menarik badan ke dalam belokan): pitch += ini × |bank|. */
  pitchBank: 0.15,
  /** Kepakan: frekuensi dasar dan tambahan saat menanjak (Hz). */
  flapBase: 2.0,
  flapClimb: 1.5,
  /** Dorongan beberapa kepakan tepat sebelum masuk belokan (Hz tambahan), dibaca turnLook detik di depan. */
  flapBoost: 1.2,
  turnLook: 0.45,
  /** Bank (radian) yang dianggap "sedang berbelok": di atasnya rangkong meluncur. */
  turnBank: 20 * DEG,
  /**
   * Saat paruh searah garis pandang kamera (menghadap atau membelakangi
   * penonton; |paruh·pandang| mulai faceFrom, penuh faceFull), bank tidak
   * menolong: dari depan atau belakang bidang sayap tetap tampak sebagai
   * garis tipis, miring berapa pun, dan bulu ujungnya tampak terpisah. Maka
   * bank belokan dikurangi (faceLevel) dan badan ditundukkan saat menghadap
   * kamera atau didongakkan saat membelakangi (facePitch), seperti burung
   * yang menukik ke arah penonton: punggung dan permukaan sayap yang terlihat.
   */
  faceFrom: 0.65,
  faceFull: 0.85,
  faceLevel: 0.75,
  facePitch: 27 * DEG,
  facePitchLead: 0.35,
  /** Bobot meluncur mengikuti sasaran dengan jeda (detik). */
  glideLag: 0.3,
  /** Derau organik: amplitudo menyamping dan tegak (px), panjang gelombang (px busur), benih. */
  noiseLat: 8,
  noiseUp: 8,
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

/** Titik arah beserta pengali kecepatan, dan indeks bagian-bagiannya. */
export type Waypoints = {
  pts: V3[];
  speed: number[];
  /** Indeks titik awal dan akhir lintasan belakang orbit, awal menyapu, dan akhir menyapu. */
  orbitFrom: number;
  orbitTo: number;
  sweepFrom: number;
  sweepTo: number;
};

/**
 * Titik-titik arah lintasan. Tiap titik ditentukan sebagai posisi di layar
 * (px dari pusat layar, y ke bawah) dan kedalaman z, lalu diangkat ke ruang
 * dunia, jadi bentuk di layar terkendali di semua ukuran layar.
 *
 * Orbit memakai sudut θ: 0° = sisi kanan, 90° = belakang (tinggi, jauh),
 * 180° = sisi kiri, 270° = depan (rendah di atas kata, dekat). Putarannya satu
 * kali saja: lepas landas membelok lebar ke sisi kanan orbit, lintasan
 * belakang 45°→180°, belokan kiri menukik dan mendekat,
 * lalu lintasan depan diganti garis sapuan (rendah di atas huruf, di depan
 * teks, pelan dari kiri ke kanan) sampai keluar di kanan.
 */
export function waypoints(L: FlightLayout, D: number): Waypoints {
  const W = L.vw / 2;
  const u = L.textW / 2;
  const h = L.textH;
  const lift = (xs: number, ys: number, z: number): V3 => {
    const k = (D - z) / D;
    return [xs * k, -ys * k, z];
  };
  const P = PATH;
  const R = Math.min(P.orbitRadius * W, P.orbitRadiusText * u);
  // Jari-jari kedalaman dibatasi terhadap jari-jari mendatar: pada layar yang
  // pendek-lebar (jarak kamera besar dibanding kata) orbit tidak menjadi elips
  // yang sangat lonjong dari atas, yang memaksa belokan tajam di kedua sisinya.
  const zR = Math.min(P.orbitDepthRadius * D, P.orbitDepthMax * R);
  /** Titik orbit pada sudut θ: posisi layar (xs, ys) dan kedalaman z. */
  const orbitAt = (deg: number) => {
    const t = deg * DEG;
    // Variasi tinggi cos 2θ: tidak mengubah kemiringan di kedua sisi orbit, jadi
    // ujung elips di layar tidak meruncing.
    return {
      xs: R * Math.cos(t),
      ys: -(P.orbitHeight + P.orbitTilt * Math.sin(t)) * h + P.orbitWobbleY * h * Math.cos(2 * t),
      z: (P.orbitDepth + P.orbitWobbleZ * Math.cos(2 * t)) * D - zR * Math.sin(t),
    };
  };
  const zs = P.sweepDepth * D;
  const fs = D / (D - zs);
  const reach = (L.birdFront + L.birdBack) * fs;
  const pts: V3[] = [];
  const speed: number[] = [];
  const push = (p: V3, v: number) => {
    pts.push(p);
    speed.push(v);
  };
  // Lepas landas: dari titik naik sambil mendekat (searah pose awal), lalu
  // membelok lebar ke kanan, menjauh, dan masuk ke orbit di θ 45°. Belokan
  // pertama ini sekaligus sisi kanan orbit, jadi jari-jarinya cukup besar.
  const o0 = orbitAt(0);
  push(lift(L.dot.x, L.dot.y, 0), P.speedTakeoff);
  push(lift(o0.xs + P.takeoffWide * R, L.dot.y + 0.55 * (o0.ys - L.dot.y), P.takeoffNear * D), P.speedTakeoff);
  // Lintasan belakang: kanan atas → belakang (tinggi, jauh) → kiri.
  const orbitFrom = pts.length;
  for (let deg = 45; deg <= 180; deg += 45) {
    const o = orbitAt(deg);
    push(lift(o.xs, o.ys, o.z), P.speedOrbit);
  }
  const orbitTo = pts.length - 1;
  // Belokan kiri: seperempat elips di layar dari sisi kiri orbit (bergerak
  // turun) ke awal sapuan (bergerak ke kanan), sambil mendekat ke kedalaman sapuan.
  const o180 = orbitAt(180);
  const entryX = -(u + 0.3 * reach);
  const yEntry = 0.2 * h;
  const rx = Math.max(R - Math.abs(entryX), 0.2 * R);
  const cx = -R + rx;
  const ry = -yEntry - o180.ys;
  for (const deg of [225, 270]) {
    const a = deg * DEG;
    const k = (deg - 180) / 90;
    // Mendekat paling cepat di awal (menyambung gerak orbit), mendatar di akhir.
    const z = o180.z + (zs - o180.z) * Math.sin((k * Math.PI) / 2);
    push(lift(cx + rx * Math.cos(a), o180.ys - ry * Math.sin(a), z), deg === 270 ? P.speedSweep : P.speedDive);
  }
  // Menyapu pelan dari kiri teks ke kanan, rendah di atas huruf.
  const sweepFrom = pts.length - 1;
  push(lift(0, -0.22 * h, zs), P.speedSweep);
  push(lift(u - 0.1 * reach, -0.26 * h, zs), P.speedSweep);
  const sweepTo = pts.length - 1;
  // Keluar ke kanan lebih cepat sampai ekor lewat tepi layar, sedikit naik.
  push(lift(W + 1.3 * reach + 30, -0.5 * h, zs), P.speedExit);
  return { pts, speed, orbitFrom, orbitTo, sweepFrom, sweepTo };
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
  /** Awal dan akhir lintasan belakang orbit (kanan → belakang → kiri). */
  orbitStart: number;
  orbitEnd: number;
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
  const wp = waypoints(L, D);
  const wps = wp.pts;
  const base = shapeCurve(wps, [...PATH.takeoffDir]);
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
    // Tanpa derau di titik, penuh di udara, dikecilkan saat menyapu kata.
    const env = smooth01((s - 150) / 350) * (1 - 0.7 * smooth01((s - wpArc[wp.sweepFrom]) / 300));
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
  const scaleArc = total / total0;
  const wpSigma = wpArc.map((a) => a * scaleArc);
  // Bentuk kecepatan dari energi dan penyeimbang layar (tanpa pengali bagian).
  const shapeV = shaped.map(
    (p, i) => Math.sqrt(1 + (PATH.energy * (yTop - p[1])) / Math.max(1, yTop - yLow)) * Math.pow(Math.max(PATH.screenBalanceFloor, jac[i]), -PATH.screenBalance),
  );
  // Bagian lintasan (indeks titik arah) dan lama sasarannya.
  const last = wps.length - 1;
  const segs = [
    { from: 0, to: wp.orbitFrom, target: PATH.takeoffDuration },
    { from: wp.orbitFrom, to: wp.orbitTo, target: PATH.orbitDuration },
    { from: wp.orbitTo, to: wp.sweepFrom, target: PATH.diveDuration },
    { from: wp.sweepFrom, to: wp.sweepTo, target: PATH.sweepDuration },
    { from: wp.sweepTo, to: last, target: PATH.exitDuration },
  ];
  const segGain = segs.map(() => 1);
  // Dari diam di titik: hampir diam selagi sayap membuka, lalu melaju sampai orbit.
  const ramp = wpSigma[wp.orbitFrom] * 1.1;
  let times: number[] = [];
  for (let iter = 0; iter < 12; iter++) {
    // Pengali = pengali awal titik arah (diinterpolasi) × gain bagian tempat σ berada.
    // Sambungan antarbagian dihaluskan oleh jendela Gauss, jadi tiap bagian
    // (terutama sapuan) berkecepatan rata sampai ujungnya.
    const mult = arc.map((s2) => {
      let i = 0;
      while (i < wpSigma.length - 2 && s2 > wpSigma[i + 1]) i++;
      const k = clamp((s2 - wpSigma[i]) / Math.max(1e-6, wpSigma[i + 1] - wpSigma[i]), 0, 1);
      const base = wp.speed[i] + (wp.speed[i + 1] - wp.speed[i]) * k * k * (3 - 2 * k);
      let seg = segs.findIndex((g) => s2 >= wpSigma[g.from] && s2 < wpSigma[g.to]);
      if (seg < 0) seg = segs.length - 1;
      return base * segGain[seg];
    });
    const smoothV = gaussianSmooth(
      shapeV.map((v, i) => v * mult[i]),
      arc,
      PATH.speedSmooth * (L.vw / 2),
    );
    const vAbs = smoothV.map((v, i) => v * Math.pow(Math.min(1, arc[i] / ramp), PATH.takeoffEase));
    times = [0];
    for (let i = 1; i < arc.length; i++) {
      const vm = Math.max(1e-6, (vAbs[i - 1] + vAbs[i]) / 2);
      times.push(times[i - 1] + (arc[i] - arc[i - 1]) / vm);
    }
    // Setel gain tiap bagian menuju lama sasarannya.
    segs.forEach((g, k) => {
      const dur = interp(arc, times, wpSigma[g.to]) - interp(arc, times, wpSigma[g.from]);
      segGain[k] *= dur / g.target;
    });
  }
  const timeAt = (sigma: number) => interp(arc, times, sigma);
  const sweepStart = timeAt(wpSigma[wp.sweepFrom]);
  const orbitStart = timeAt(wpSigma[wp.orbitFrom]);
  const orbitEnd = timeAt(wpSigma[wp.orbitTo]);
  const pathEnd = Math.min(PATH.duration, times[times.length - 1]);

  // ---- Posisi terhadap waktu, langkah tetap ----
  const dt = PATH.dt;
  const steps = Math.ceil(pathEnd / dt);
  const pos: V3[] = [];
  for (let k = 0; k <= steps; k++) {
    const sigma = interp(times, arc, Math.min(pathEnd, k * dt));
    pos.push(atArc(shaped, arc, sigma));
  }
  const vel: V3[] = pos.map((_, k) => {
    const a0 = pos[Math.max(0, k - 1)];
    const a1 = pos[Math.min(steps, k + 1)];
    const span = (Math.min(steps, k + 1) - Math.max(0, k - 1)) * dt;
    return mul(sub(a1, a0), 1 / span);
  });

  // ---- Arah hadap: dari kecepatan mendatar (dibuka agar tidak meloncat ±2π),
  // lalu dihaluskan Gauss simetris terhadap waktu: tanpa jeda, paruh di depan ----
  const heading: number[] = [];
  for (let k = 0; k <= steps; k++) {
    // Di titik kecepatan nol: pakai arah lepas landas.
    const v = len(vel[k]) < 1 ? vel[Math.min(steps, 8)] : vel[k];
    let y = Math.atan2(-v[2], v[0]);
    if (k > 0) {
      while (y - heading[k - 1] > Math.PI) y -= 2 * Math.PI;
      while (y - heading[k - 1] < -Math.PI) y += 2 * Math.PI;
    }
    heading.push(y);
  }
  const tIdx = heading.map((_, k) => k * dt);
  const yaw = gaussianSmooth(heading, tIdx, PATH.headingSmooth);
  // Laju belok: turunan beda-tengah.
  const yawRate = yaw.map((_, k) => {
    const k0 = Math.max(0, k - 1);
    const k1 = Math.min(steps, k + 1);
    return (yaw[k1] - yaw[k0]) / ((k1 - k0) * dt);
  });

  // ---- Bank: belokan terkoordinasi atan2(a_lateral, g) dari percepatan lateral
  // bankLead detik DI DEPAN (miring dulu, baru berbelok), dihaluskan Gauss
  // simetris (tanpa jeda), lalu laju perubahannya dibatasi ----
  const g = PATH.gravity * pxPerMeter;
  const lead = Math.round(PATH.bankLead / dt);
  // Laju belok arah gerak (bukan arah badan), dihaluskan; percepatan lateral
  // = −|v mendatar| · laju belok. Dihitung dari arah gerak supaya percepatan
  // searah lintasan (melaju/melambat) tidak bocor menjadi bank.
  const courseRate = gaussianSmooth(
    heading.map((_, k) => {
      const k0 = Math.max(0, k - 1);
      const k1 = Math.min(steps, k + 1);
      return (heading[k1] - heading[k0]) / ((k1 - k0) * dt);
    }),
    tIdx,
    0.05,
  );
  const aLatAt = (k: number) => {
    const i = Math.min(steps, Math.max(0, k));
    return -Math.hypot(vel[i][0], vel[i][2]) * courseRate[i];
  };
  /** |arah paruh · garis pandang kamera| (0 = tampak samping, 1 = menghadap/membelakangi kamera). */
  const facing = (k: number) => {
    const i = Math.min(steps, Math.max(0, k));
    const eye = norm([pos[i][0], pos[i][1], pos[i][2] - D]);
    return Math.abs(Math.cos(yaw[i]) * eye[0] - Math.sin(yaw[i]) * eye[2]);
  };
  const rollRaw = tIdx.map((t, k) => {
    // Saat menyapu kata, badan sedikit dimiringkan ke kamera (lihat sweepBank).
    const show = PATH.sweepBank * smooth01((t - sweepStart + 0.4) / 0.6);
    // Saat paruh searah pandang kamera, sayap didatarkan (lihat faceLevel).
    const front = smooth01((facing(k) - PATH.faceFrom) / (PATH.faceFull - PATH.faceFrom)) * smooth01((t - flapFrom) / 0.5);
    const turn = Math.atan2(aLatAt(k + lead), g) * (1 - PATH.faceLevel * front);
    return clamp(turn + show, -PATH.maxBank, PATH.maxBank);
  });
  const rollSmooth = gaussianSmooth(rollRaw, tIdx, PATH.bankSmooth);
  const roll: number[] = [];
  for (let k = 0; k <= steps; k++) {
    const want = rollSmooth[k];
    const r = k === 0 ? want : roll[k - 1] + clamp(want - roll[k - 1], -PATH.maxRollRate * dt, PATH.maxRollRate * dt);
    roll.push(clamp(r, -PATH.maxBank, PATH.maxBank));
  }

  // ---- Pitch: dari sudut lintasan (naik = hidung naik, menukik = turun),
  // ditambah sedikit hidung naik saat miring; lewat pegas-redam ----
  const pitch: number[] = [];
  const pitchLead = Math.round(PATH.facePitchLead / dt);
  // Tunduk/dongak saat paruh searah pandang: paruh menjauhi kamera (+1) atau
  // mendekat (−1). Dibaca facePitchLead detik di depan (pitch mengikuti lewat
  // pegas-redam) dan dihaluskan Gauss supaya tidak menyentak.
  const reveal = gaussianSmooth(
    tIdx.map((t, k) => {
      const i = Math.min(steps, k + pitchLead);
      const eye = norm([pos[i][0], pos[i][1], pos[i][2] - D]);
      const away = Math.sign(Math.cos(yaw[i]) * eye[0] - Math.sin(yaw[i]) * eye[2]);
      return away * PATH.facePitch * smooth01((facing(i) - PATH.faceFrom) / (PATH.faceFull - PATH.faceFrom)) * smooth01((t - flapFrom) / 0.5);
    }),
    tIdx,
    0.2,
  );
  let p = 0;
  let pv = 0;
  for (let k = 0; k <= steps; k++) {
    const v = vel[len(vel[k]) < 1 ? Math.min(steps, 8) : k];
    const pitchTarget = clamp(
      PATH.pitchGain * Math.atan2(v[1], Math.hypot(v[0], v[2])) + PATH.pitchBank * Math.abs(roll[k]) + reveal[k],
      -PATH.maxPitch,
      PATH.maxPitch,
    );
    if (k === 0) p = pitchTarget;
    else {
      pv += (PATH.pitchOmega ** 2 * (pitchTarget - p) - 2 * PATH.pitchZeta * PATH.pitchOmega * pv) * dt;
      p += pv * dt;
    }
    pitch.push(p);
  }

  // ---- Kepakan dan meluncur mengikuti manuver ----
  // Lepas landas dan menanjak: kepakan kuat dan cepat. Tepat sebelum belokan:
  // beberapa kepakan dorongan. Selama belokan miring dan menukik: meluncur
  // dengan sayap terbentang (permukaan sayap terlihat). Saat menyapu: kepakan
  // pelan berselang dengan meluncur.
  const look = Math.round(PATH.turnLook / dt);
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
    const turning = smooth01((Math.abs(roll[k]) - PATH.turnBank) / PATH.turnBank);
    const soon = smooth01((Math.abs(roll[Math.min(steps, k + look)]) - PATH.turnBank) / PATH.turnBank);
    const approaching = soon * (1 - turning);
    const sweeping = smooth01((t - sweepStart + 0.4) / 0.6);
    // Saat menyapu: berselang antara kepakan pelan dan meluncur (periode 2 s).
    const intermittent = PATH.sweepGlide + 0.3 * Math.sin((2 * Math.PI * (t - sweepStart)) / 2);
    const inAir = Math.max(descending, turning) * (1 - approaching);
    const glideTarget = clamp(inAir * (1 - sweeping) + intermittent * sweeping, 0, 1);
    gl = k === 0 ? glideTarget : gl + (glideTarget - gl) * (1 - Math.exp(-dt / PATH.glideLag));
    glide.push(gl);
    // Fase hanya berjalan sesudah unfold; makin kuat menanjak (dan menjelang
    // belokan) makin cepat. Saat meluncur kepakan melambat.
    const hz = PATH.flapBase + PATH.flapClimb * climb01 + PATH.flapBoost * approaching;
    if (t > flapFrom) ph += 2 * Math.PI * hz * (1 - 0.6 * gl) * dt;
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
    orbitStart,
    orbitEnd,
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
