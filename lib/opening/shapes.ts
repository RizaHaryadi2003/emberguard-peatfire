// Bentuk-bentuk yang dibentuk partikel pembuka menu Modul. Murni: masukannya
// seri muka air dari model Modul Musim Api (lib/model/fireSeason.ts) dan
// topeng huruf yang sudah digambar komponen; keluarannya larik angka siap
// dipakai sebagai atribut peneduh.
//
// Urutan bentuk mengikuti video acuan (lihat lib/opening/timeline.ts):
// 0 = pita 3D, 1 = jaringan hub, 2 = kubah letupan, 3 = grafik titik musim
// api, 4 = huruf EDUKASI bercincin.
//
// Ruang dunia: satuan bebas, x ke kanan, y ke atas, kamera perspektif diam di
// z = 10,4 melihat ke titik asal (tinggi bidang pandang ±6,4 satuan).

import { BURN_CM, HIGH_DANGER_CM, MAX_DEPTH_CM, simulateYear } from "@/lib/model/fireSeason";

export type Pt = [number, number];

/** Topeng huruf: 1 bila piksel termasuk huruf. */
export type TextMask = { width: number; height: number; data: ArrayLike<number> };

/** Letak kata penutup di dunia: titik tengah dan lebar kata. */
export type WordLayout = { cx: number; cy: number; width: number };

/** Pembangkit acak 0–1 (lihat lib/random.ts). */
export type Rand = () => number;

// --- Kamera dan layar -------------------------------------------------------

/** Kamera diam yang sama dengan komponen partikel. */
export const CAMERA = { z: 10.4, fov: 34 } as const;
/** Tinggi bidang pandang pada z = 0 (satuan dunia). */
export const VIEW_HEIGHT = 2 * CAMERA.z * Math.tan((CAMERA.fov * Math.PI) / 360);

/** Letak titik dunia (z = 0) di layar, 0–1 dari kiri atas, untuk label HTML. */
export function screenOf(x: number, y: number, aspect: number): Pt {
  return [0.5 + x / (VIEW_HEIGHT * aspect), 0.5 - y / VIEW_HEIGHT];
}

/** Kebalikan screenOf: letak layar (0–1) ke dunia pada z = 0. */
export function worldOf(sx: number, sy: number, aspect: number): Pt {
  return [(sx - 0.5) * VIEW_HEIGHT * aspect, (0.5 - sy) * VIEW_HEIGHT];
}

/** Titik acak pada piksel huruf, dinormalkan ke −0,5…0,5 (lebar) dengan y ke atas. */
export function sampleMask(mask: TextMask, n: number, rand: Rand): Pt[] {
  const { width: w, height: h, data } = mask;
  const filled: number[] = [];
  for (let i = 0; i < w * h; i++) if (data[i]) filled.push(i);
  if (!filled.length) return [];
  const out: Pt[] = [];
  for (let k = 0; k < n; k++) {
    const i = filled[Math.floor(rand() * filled.length)];
    const px = (i % w) + rand();
    const py = Math.floor(i / w) + rand();
    out.push([px / w - 0.5, (0.5 - py / h) * (h / w)]);
  }
  return out;
}

// --- Palet (warna web: app/globals.css dan modul Musim Api) ------------------

const hex = (h: string): [number, number, number] => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255) as [number, number, number];

export const PALETTE = {
  /** Putih hangat, warna utama partikel. */
  warm: hex("#f2efe9"),
  /** Oranye bara. */
  ember: hex("#e8702a"),
  /** Amber. */
  amber: hex("#f0a35e"),
  /** Emas pucat. */
  gold: hex("#ffd27a"),
  /** Biru pucat. */
  pale: hex("#8fd8ff"),
  /** Abu asap. */
  smoke: hex("#b3b2ac"),
  /** Golongan grafik, sama dengan modul Musim Api (STAGE_COLOR). */
  safe: hex("#8fd8ff"),
  danger: hex("#f0a35e"),
  burn: hex("#ff6a3d"),
} as const;

export type ClusterKey = "gambut" | "api" | "asap" | "kota" | "rumah";

/** Klaster jaringan: letak, jari-jari, warna, dan bagian titiknya. */
export const CLUSTERS: readonly { key: ClusterKey; x: number; y: number; r: number; color: [number, number, number]; weight: number }[] = [
  { key: "gambut", x: -2.05, y: 0.5, r: 1.15, color: PALETTE.amber, weight: 0.32 },
  { key: "api", x: -0.05, y: 1.75, r: 0.66, color: PALETTE.ember, weight: 0.14 },
  { key: "asap", x: 1.85, y: 0.45, r: 1.15, color: PALETTE.smoke, weight: 0.3 },
  { key: "kota", x: -0.15, y: -1.05, r: 0.82, color: PALETTE.warm, weight: 0.19 },
  { key: "rumah", x: 3.25, y: -1.05, r: 0.4, color: PALETTE.gold, weight: 0.05 },
];

/** Pasangan klaster yang dihubungkan garis. */
const LINKS: [ClusterKey, ClusterKey][] = [
  ["api", "gambut"],
  ["api", "asap"],
  ["api", "kota"],
  ["gambut", "asap"],
  ["gambut", "kota"],
  ["asap", "kota"],
  ["asap", "rumah"],
  ["kota", "rumah"],
  ["gambut", "rumah"],
];

/** Letak dan ukuran tiap bentuk (satuan dunia). */
export const LAYOUT = {
  /** Pusat pita 3D dan setengah panjangnya. */
  ribbon: { cx: 0.35, cy: 0.75, half: 2.35 },
  /** Kubah letupan: pusat dasar (di garis dasar grafik) dan setengah sumbunya. */
  dome: { cx: 0.2, cy: -1.55, rx: 3.8, ry: 3.1, rz: 1.8 },
  /** Grafik: tepi kiri-kanan, garis dasar, dan tinggi 100 cm. */
  chart: { x0: -4.0, x1: 4.35, base: -1.55, height: 3.3 },
  ring: { cx: 0, cy: 0.55, rx: 4.6, ry: 2.0 },
} as const;

/** Bagian partikel cincin pada bentuk penutup; sisanya (sampai VISIBLE_SHARE[4]) membentuk huruf. */
export const RING_SHARE = 0.03;

/** Bagian partikel yang terlihat pada tiap bentuk (sisanya padam, ikut berpindah saja). */
export const VISIBLE_SHARE = [0.095, 0.26, 0.11, 0.55, 0.55] as const;

/** Bagian goresan pita yang berwarna setelah sapuan (seperti video acuan, ±60%). */
export const COLORED_SHARE = 0.6;
/** Bagian goresan pita yang beraksen bara sebelum sapuan. */
export const ACCENT_SHARE = 0.04;

// --- Grafik -----------------------------------------------------------------

/** Lebar jendela penghalus (hari ke tiap sisi): rata-rata bergerak 15 hari. */
export const SMOOTH_DAYS = 7;

/** Rata-rata bergerak terpusat (di tepi tahun jendela dipotong). */
export function smoothSeries(series: ArrayLike<number>, half: number): Float32Array {
  const out = new Float32Array(series.length);
  for (let d = 0; d < series.length; d++) {
    let a = 0;
    let n = 0;
    for (let k = -half; k <= half; k++) {
      const j = d + k;
      if (j >= 0 && j < series.length) {
        a += series[j];
        n++;
      }
    }
    out[d] = a / n;
  }
  return out;
}

export type ChartInfo = {
  /** Kedalaman muka air harian (cm) yang sudah dihaluskan: tahun El Niño dan tahun normal. */
  series: Float32Array;
  normal: Float32Array;
  /** Kedalaman setinggi puncak sumbu (cm): batas model. */
  topDepth: number;
  /** Hari pertama kurva melewati ambang bahaya (40 cm), dan letaknya di dunia. */
  crossDay: number;
  cross: Pt;
};

/** Letak dunia dari (hari, kedalaman) pada grafik. */
export function chartPoint(day: number, depthCm: number, days: number, topDepth: number): Pt {
  const C = LAYOUT.chart;
  return [C.x0 + ((day + 0.5) / days) * (C.x1 - C.x0), C.base + (depthCm / topDepth) * C.height];
}

/** Seri grafik (harian, dihaluskan) dan titik keterangannya: hari pertama melewati 40 cm. */
export function chartSeries(): ChartInfo {
  const series = smoothSeries(simulateYear("elnino"), SMOOTH_DAYS);
  const normal = smoothSeries(simulateYear("normal"), SMOOTH_DAYS);
  const topDepth = MAX_DEPTH_CM;
  const crossDay = Math.max(1, series.findIndex((d) => d > HIGH_DANGER_CM));
  // Titik tepat di kurva saat melewati 40 cm (sisipan linear antarhari).
  const a = series[crossDay - 1];
  const b = series[crossDay];
  const frac = (HIGH_DANGER_CM - a) / (b - a);
  return { series, normal, topDepth, crossDay, cross: chartPoint(crossDay - 1 + frac, HIGH_DANGER_CM, series.length, topDepth) };
}

/** Golongan warna grafik menurut kedalaman (cm): 0 aman, 1 rawan, 2 terbakar. */
export function chartBand(depthCm: number): 0 | 1 | 2 {
  return depthCm >= BURN_CM ? 2 : depthCm >= HIGH_DANGER_CM ? 1 : 0;
}

// --- Bangun semua bentuk -----------------------------------------------------

export type OpeningShapes = {
  count: number;
  /** Pita 3D dalam koordinat parameter: u (−1…1 sepanjang), θ (−1…1 keliling penampang), r (jari-jari relatif). */
  ribbon: Float32Array;
  /** Jaringan, kubah letupan, grafik, dan penutup (huruf atau cincin), xyz. */
  net: Float32Array;
  dome: Float32Array;
  chart: Float32Array;
  finale: Float32Array;
  /** Bilangan acak per partikel: x = tunda, y = peringkat terlihat, z dan w = lain-lain. */
  seed: Float32Array;
  /** x = tinggi relatif titik grafik di kolomnya (0 dasar, 1 kurva), y = nomor klaster, z = 1 bila partikel huruf. */
  flag: Float32Array;
  /** Garis jaringan: pasangan titik (xyz) dan warnanya (rgb). */
  netLines: Float32Array;
  netColors: Float32Array;
  chartInfo: ChartInfo;
};

/** Titik di sekitar pusat klaster: rapat di tengah, merenggang ke tepi. */
function clusterPoint(c: (typeof CLUSTERS)[number], rand: Rand): [number, number, number] {
  const a = rand() * Math.PI * 2;
  const r = c.r * Math.pow(rand(), 0.7);
  return [c.x + Math.cos(a) * r, c.y + Math.sin(a) * r * 0.92, (rand() - 0.5) * 0.5];
}

/** Bangun semua bentuk untuk `n` partikel. */
export function buildOpeningShapes(n: number, rand: Rand, mask: TextMask, word: WordLayout): OpeningShapes {
  // --- Grafik: hari dipilih sebanding luas di bawah kurva.
  const chartInfo = chartSeries();
  const { series, topDepth } = chartInfo;
  const C = LAYOUT.chart;
  const colH = Array.from(series, (d) => Math.max(0.012, d / topDepth));
  const cum: number[] = [];
  colH.reduce((a, h, i) => ((cum[i] = a + h), a + h), 0);
  const total = cum[cum.length - 1];

  const wordPts = sampleMask(mask, n, rand);

  const ribbon = new Float32Array(n * 3);
  const net = new Float32Array(n * 3);
  const dome = new Float32Array(n * 3);
  const chart = new Float32Array(n * 3);
  const finale = new Float32Array(n * 3);
  const seed = new Float32Array(n * 4);
  const flag = new Float32Array(n * 3);
  const clusterNodes: [number, number, number][][] = CLUSTERS.map(() => []);
  const weightSum = CLUSTERS.reduce((a, c) => a + c.weight, 0);

  for (let i = 0; i < n; i++) {
    // Pita: tabung gemuk; sebagian besar goresan di kulitnya supaya terbaca sebagai benda 3D.
    const r = rand() < 0.82 ? 0.9 + rand() * 0.1 : Math.sqrt(rand()) * 0.9;
    ribbon.set([rand() * 2 - 1, rand() * 2 - 1, r], i * 3);

    // Jaringan: pilih klaster menurut bobotnya.
    let pick = rand() * weightSum;
    let k = 0;
    while (k < CLUSTERS.length - 1 && pick > CLUSTERS[k].weight) pick -= CLUSTERS[k++].weight;
    const np = clusterPoint(CLUSTERS[k], rand);
    net.set(np, i * 3);
    flag[i * 3 + 1] = k;

    // Kubah letupan: setengah elipsoid di atas garis dasar grafik, rapat di kulitnya.
    const D = LAYOUT.dome;
    const th = rand() * Math.PI * 2;
    const ph = Math.acos(rand());
    const rr = 0.6 + rand() * 0.45;
    dome.set([D.cx + Math.sin(ph) * Math.cos(th) * D.rx * rr, D.cy + Math.cos(ph) * D.ry * rr, Math.sin(ph) * Math.sin(th) * D.rz * rr], i * 3);

    // Grafik: kolom harian, titik paling rapat di sepanjang kurva dan menipis ke bawah.
    const target = rand() * total;
    let lo = 0;
    let hi = cum.length - 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (cum[mid] < target) lo = mid + 1;
      else hi = mid;
    }
    const rel = Math.pow(rand(), 0.45);
    const gx = C.x0 + ((lo + rand()) / series.length) * (C.x1 - C.x0);
    const gy = C.base + colH[lo] * C.height * rel;
    chart.set([gx, gy, (rand() - 0.5) * 0.06], i * 3);
    flag[i * 3] = rel;

    const s = [rand(), rand(), rand(), rand()];
    seed.set(s, i * 4);
    if (s[1] < VISIBLE_SHARE[1]) clusterNodes[k].push(np);

    // Penutup: sedikit partikel menjadi cincin, sisanya membentuk huruf.
    if (s[1] < RING_SHARE) {
      const a = rand() * Math.PI * 2;
      const R = LAYOUT.ring;
      const spread = 1 + (rand() - 0.5) * 0.28;
      finale.set([R.cx + Math.cos(a) * R.rx * spread, R.cy + Math.sin(a) * R.ry * spread, (rand() - 0.5) * 0.6], i * 3);
    } else {
      const [wx, wy] = wordPts[i] ?? [0, 0];
      finale.set([word.cx + wx * word.width, word.cy + wy * word.width, (rand() - 0.5) * 0.06], i * 3);
      flag[i * 3 + 2] = 1;
    }
  }

  // --- Garis jaringan: pusat ke pusat, pusat ke simpul klaster lain, dan jari-jari di dalam klaster.
  const lines: number[] = [];
  const colors: number[] = [];
  const hub = (key: ClusterKey) => CLUSTERS.find((c) => c.key === key)!;
  const idx = (key: ClusterKey) => CLUSTERS.findIndex((c) => c.key === key);
  const push = (a: [number, number, number], b: [number, number, number], ca: readonly number[], cb: readonly number[]) => {
    lines.push(...a, ...b);
    colors.push(...ca, ...cb);
  };
  for (const [ka, kb] of LINKS) {
    const A = hub(ka);
    const B = hub(kb);
    push([A.x, A.y, 0], [B.x, B.y, 0], A.color, B.color);
    const nodes = clusterNodes[idx(kb)];
    for (let j = 0; j < 7 && nodes.length; j++) push([A.x, A.y, 0], nodes[Math.floor(rand() * nodes.length)], A.color, B.color);
  }
  CLUSTERS.forEach((c, k) => {
    const nodes = clusterNodes[k];
    for (let j = 0; j < 10 && nodes.length; j++) push([c.x, c.y, 0], nodes[Math.floor(rand() * nodes.length)], c.color, c.color);
  });

  return {
    count: n,
    ribbon,
    net,
    dome,
    chart,
    finale,
    seed,
    flag,
    netLines: new Float32Array(lines),
    netColors: new Float32Array(colors),
    chartInfo,
  };
}
