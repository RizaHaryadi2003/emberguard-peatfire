// Bentuk-bentuk yang dibentuk partikel pembuka menu Modul. Murni: masukannya
// seri muka air tahun El Niño dari model Modul Musim Api
// (lib/model/fireSeason.ts) dan topeng huruf judul yang sudah digambar
// komponen; keluarannya larik angka siap dipakai sebagai atribut peneduh.
//
// Bentuk dan urutannya mengikuti video acuan pengguna (lihat
// docs/md/acuan-modul/acuan-modul-opening.md): pita 3D abstrak yang meliuk,
// jaringan klaster, grafik titik, lalu judul dari partikel bercincin.
//
// Ruang dunia: satuan bebas, x ke kanan, y ke atas, kamera diam di z = 10,4
// melihat ke titik asal (tinggi bidang pandang ±6,4 satuan).

import { BURN_CM, HIGH_DANGER_CM, simulateYear } from "@/lib/model/fireSeason";

export type Pt = [number, number];

/** Topeng huruf: 1 bila piksel termasuk huruf. */
export type TextMask = { width: number; height: number; data: ArrayLike<number> };

/** Letak judul di dunia: titik tengah dan lebar kata. */
export type WordLayout = { cx: number; cy: number; width: number };

/** Pembangkit acak 0–1 (lihat lib/random.ts). */
export type Rand = () => number;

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

export type ClusterKey = "gambut" | "api" | "asap" | "kota" | "rumah";

/** Klaster jaringan adegan 3: letak, jari-jari, warna, dan bagian titiknya. */
export const CLUSTERS: readonly { key: ClusterKey; x: number; y: number; r: number; color: [number, number, number]; weight: number }[] = [
  { key: "gambut", x: -1.95, y: 0.45, r: 1.15, color: [0.25, 0.83, 0.92], weight: 0.33 },
  { key: "api", x: 0, y: 1.85, r: 0.62, color: [1.0, 0.8, 0.38], weight: 0.14 },
  { key: "asap", x: 1.85, y: 0.5, r: 1.15, color: [0.98, 0.48, 0.56], weight: 0.3 },
  { key: "kota", x: -0.1, y: -1.15, r: 0.8, color: [0.42, 0.6, 1.0], weight: 0.18 },
  { key: "rumah", x: 3.3, y: -1.15, r: 0.36, color: [1.0, 0.42, 0.72], weight: 0.05 },
];

/** Pasangan klaster yang dihubungkan garis (api → gambut → asap → kota → rumah). */
const LINKS: [ClusterKey, ClusterKey][] = [
  ["api", "gambut"],
  ["api", "asap"],
  ["api", "kota"],
  ["gambut", "asap"],
  ["gambut", "kota"],
  ["asap", "kota"],
  ["asap", "rumah"],
  ["kota", "rumah"],
  ["api", "rumah"],
  ["gambut", "rumah"],
];

/** Letak dan ukuran tiap bentuk (satuan dunia). */
export const LAYOUT = {
  /** Pusat pita 3D dan ukurannya (setengah panjang, tebal penampang). */
  ribbon: { cx: 0.15, cy: 0.55, half: 2.6, a: 0.95, b: 0.5 },
  chart: { x0: -3.9, x1: 3.9, base: -1.4, height: 2.8 },
  ring: { cx: 0, cy: 0.45, rx: 4.5, ry: 1.95 },
  scatter: { x: 6.5, y: 4, z: 3 },
} as const;

/** Bagian partikel cincin pada bentuk penutup; sisanya (sampai FINALE_SHARE) membentuk kata. */
export const RING_SHARE = 0.035;
export const FINALE_SHARE = 0.55;

/** Bagian partikel yang terlihat pada tiap bentuk (sisanya padam, ikut berpindah saja). */
export const VISIBLE_SHARE = [1, 0.3, 0.3, 0.24, 0.5, FINALE_SHARE] as const;

export type ChartInfo = {
  /** Kedalaman muka air harian (cm), tahun El Niño. */
  series: Float32Array;
  /** Hari dan kedalaman terdalam. */
  peakDay: number;
  peakDepth: number;
  /** Kedalaman yang setinggi puncak grafik (cm). */
  topDepth: number;
  /** Letak puncak di dunia. */
  peak: Pt;
};

export type OpeningShapes = {
  count: number;
  /** Sebaran awal (xyz). */
  scatter: Float32Array;
  /** Pita 3D dalam koordinat parameter: u (−1…1 sepanjang pita), sudut penampang, jari-jari relatif. */
  ribbon: Float32Array;
  /** Jaringan, grafik, dan penutup (kata atau cincin), xyz. */
  net: Float32Array;
  chart: Float32Array;
  finale: Float32Array;
  /** Bilangan acak per partikel: x = tunda, y = peringkat terlihat, z dan w = lain-lain. */
  seed: Float32Array;
  /** x = 1 bila partikel kata judul, y = nomor klaster (jaringan). */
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

/** Grafik titik: seri muka air, puncaknya dan kedalaman setinggi grafik. */
export function chartSeries(): ChartInfo {
  const series = simulateYear("elnino");
  let peakDay = 0;
  for (let d = 1; d < series.length; d++) if (series[d] > series[peakDay]) peakDay = d;
  const peakDepth = series[peakDay];
  const topDepth = Math.max(peakDepth, BURN_CM + 10);
  const C = LAYOUT.chart;
  return {
    series,
    peakDay,
    peakDepth,
    topDepth,
    peak: [C.x0 + ((peakDay + 0.5) / series.length) * (C.x1 - C.x0), C.base + (peakDepth / topDepth) * C.height],
  };
}

/** Golongan warna grafik menurut kedalaman (cm): 0 aman, 1 bahaya, 2 mudah terbakar. */
export function chartBand(depthCm: number): 0 | 1 | 2 {
  return depthCm >= BURN_CM ? 2 : depthCm >= HIGH_DANGER_CM ? 1 : 0;
}

/** Bangun semua bentuk untuk `n` partikel. */
export function buildOpeningShapes(n: number, rand: Rand, mask: TextMask, word: WordLayout): OpeningShapes {
  // --- Grafik: luas di bawah kurva menentukan banyak titik per hari.
  const chartInfo = chartSeries();
  const { series, topDepth } = chartInfo;
  const C = LAYOUT.chart;
  const colH = Array.from(series, (d) => Math.max(0.035, d / topDepth));
  const cum: number[] = [];
  colH.reduce((a, h, i) => ((cum[i] = a + h), a + h), 0);
  const total = cum[cum.length - 1];

  const wordPts = sampleMask(mask, n, rand);

  const scatter = new Float32Array(n * 3);
  const ribbon = new Float32Array(n * 3);
  const net = new Float32Array(n * 3);
  const chart = new Float32Array(n * 3);
  const finale = new Float32Array(n * 3);
  const seed = new Float32Array(n * 4);
  const flag = new Float32Array(n * 2);
  const clusterNodes: [number, number, number][][] = CLUSTERS.map(() => []);
  const weightSum = CLUSTERS.reduce((a, c) => a + c.weight, 0);

  for (let i = 0; i < n; i++) {
    const S = LAYOUT.scatter;
    scatter.set([(rand() * 2 - 1) * S.x, (rand() * 2 - 1) * S.y, (rand() * 2 - 1) * S.z], i * 3);

    // Pita: sebagian besar di kulit penampang supaya bentuknya terbaca sebagai benda.
    const u = rand() * 2 - 1;
    const r = rand() < 0.75 ? 0.85 + rand() * 0.15 : Math.sqrt(rand());
    ribbon.set([u, rand() * Math.PI * 2, r], i * 3);

    // Jaringan: pilih klaster menurut bobotnya.
    let pick = rand() * weightSum;
    let k = 0;
    while (k < CLUSTERS.length - 1 && pick > CLUSTERS[k].weight) pick -= CLUSTERS[k++].weight;
    const np = clusterPoint(CLUSTERS[k], rand);
    net.set(np, i * 3);
    flag[i * 2 + 1] = k;

    // Grafik: hari dipilih sebanding tinggi kolom, titik rapat di dasar.
    const target = rand() * total;
    let lo = 0;
    let hi = cum.length - 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (cum[mid] < target) lo = mid + 1;
      else hi = mid;
    }
    const gx = C.x0 + ((lo + rand()) / series.length) * (C.x1 - C.x0);
    const gy = C.base + colH[lo] * C.height * Math.pow(rand(), 1.5);
    chart.set([gx, gy, (rand() - 0.5) * 0.12], i * 3);

    const s = [rand(), rand(), rand(), rand()];
    seed.set(s, i * 4);
    if (s[1] < VISIBLE_SHARE[3]) clusterNodes[k].push(np);

    // Penutup: sedikit partikel menjadi cincin, sisanya membentuk kata judul.
    if (s[1] < RING_SHARE) {
      const a = rand() * Math.PI * 2;
      const R = LAYOUT.ring;
      const spread = 1 + (rand() - 0.5) * 0.28;
      finale.set([R.cx + Math.cos(a) * R.rx * spread, R.cy + Math.sin(a) * R.ry * spread, (rand() - 0.5) * 0.6], i * 3);
    } else {
      const [wx, wy] = wordPts[i] ?? [0, 0];
      finale.set([word.cx + wx * word.width, word.cy + wy * word.width, (rand() - 0.5) * 0.08], i * 3);
      flag[i * 2] = 1;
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
    for (let j = 0; j < 9 && nodes.length; j++) push([A.x, A.y, 0], nodes[Math.floor(rand() * nodes.length)], A.color, B.color);
  }
  CLUSTERS.forEach((c, k) => {
    const nodes = clusterNodes[k];
    for (let j = 0; j < 14 && nodes.length; j++) push([c.x, c.y, 0], nodes[Math.floor(rand() * nodes.length)], c.color, c.color);
  });

  return {
    count: n,
    scatter,
    ribbon,
    net,
    chart,
    finale,
    seed,
    flag,
    netLines: new Float32Array(lines),
    netColors: new Float32Array(colors),
    chartInfo,
  };
}
