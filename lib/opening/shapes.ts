// Bentuk-bentuk yang dibentuk partikel pembuka menu Modul. Murni: masukannya
// seri muka air dari model Modul Musim Api (lib/model/fireSeason.ts);
// keluarannya larik angka siap dipakai sebagai atribut peneduh.
//
// Urutan bentuk mengikuti video acuan (lihat lib/opening/timeline.ts):
// 0 = pita 3D, 1 = jaringan hub, 2 = kubah letupan, 3 = grafik titik musim
// api (kamera lalu maju menembus titik-titiknya).
//
// Ruang dunia: satuan bebas, x ke kanan, y ke atas, kamera perspektif diam di
// z = 10,4 melihat ke titik asal (tinggi bidang pandang ±6,4 satuan).

import { BURN_CM, HIGH_DANGER_CM, MAX_DEPTH_CM, simulateYear } from "@/lib/model/fireSeason";

export type Pt = [number, number];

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
  /**
   * Grafik: tepi kiri-kanan, garis dasar, dan tinggi 100 cm. Sumbu kanan
   * sedikit lebih jauh dari tengah daripada sumbu kiri, karena di kiri sumbu
   * masih ada kolom angka cm: dengan begitu jarak tepi layar ke angka cm sama
   * dengan jarak ujung sumbu ke tepi kanan.
   */
  chart: { x0: -4.0, x1: 4.28, base: -1.55, height: 3.3 },
} as const;

/** Bagian partikel yang terlihat pada tiap bentuk (sisanya padam, ikut berpindah saja). */
export const VISIBLE_SHARE = [0.095, 0.26, 0.11, 0.55] as const;

/** Bagian goresan pita yang berwarna setelah sapuan (seperti video acuan, ±60%). */
export const COLORED_SHARE = 0.6;
/** Bagian goresan pita yang beraksen bara sebelum sapuan. */
export const ACCENT_SHARE = 0.04;

// --- Grafik -----------------------------------------------------------------

/**
 * Lebar penghalus tampilan (simpangan baku kernel Gauss, hari). Hanya
 * tampilan: angka model tidak diubah. Kernel simetris, jadi bagian kurva yang
 * naik lurus (Agustus–September) tidak bergeser dan tanggal 40 cm tetap; puncak
 * yang tertahan di batas model (100 cm) menjadi membulat.
 */
export const SMOOTH_SIGMA = 9;

/**
 * Penghalus Gauss terpusat (±3 simpangan baku). Di tepi tahun bobot yang
 * keluar tahun dibuang lalu sisanya dinormalkan. Hasilnya rata-rata berbobot,
 * jadi tidak pernah melampaui nilai terbesar data (kurva tidak lewat 100 cm).
 */
export function smoothSeries(series: ArrayLike<number>, sigma: number): Float32Array {
  const out = new Float32Array(series.length);
  const reach = Math.ceil(sigma * 3);
  const weight = Array.from({ length: reach * 2 + 1 }, (_, i) => Math.exp(-((i - reach) ** 2) / (2 * sigma * sigma)));
  for (let d = 0; d < series.length; d++) {
    let a = 0;
    let w = 0;
    for (let k = -reach; k <= reach; k++) {
      const j = d + k;
      if (j >= 0 && j < series.length) {
        a += series[j] * weight[k + reach];
        w += weight[k + reach];
      }
    }
    out[d] = a / w;
  }
  return out;
}

/** Hari pecahan saat seri pertama kali melewati `level` (sisipan linear antarhari); −1 bila tidak pernah. */
export function crossingDay(series: ArrayLike<number>, level: number): number {
  for (let d = 1; d < series.length; d++) {
    if (series[d] > level && series[d - 1] <= level) return d - 1 + (level - series[d - 1]) / (series[d] - series[d - 1]);
  }
  return -1;
}

/** Nilai seri pada hari pecahan (sisipan linear). */
export function seriesAt(series: ArrayLike<number>, day: number): number {
  const d0 = Math.max(0, Math.min(series.length - 1, Math.floor(day)));
  const d1 = Math.min(series.length - 1, d0 + 1);
  return series[d0] + (series[d1] - series[d0]) * Math.max(0, Math.min(1, day - d0));
}

export type ChartInfo = {
  /** Kedalaman muka air harian (cm) yang sudah dihaluskan untuk tampilan: tahun El Niño dan tahun normal. */
  series: Float32Array;
  normal: Float32Array;
  /** Kedalaman setinggi puncak sumbu (cm): batas model. */
  topDepth: number;
  /** Hari pertama data MENTAH melewati ambang bahaya (40 cm): sumber tanggal di keterangan. */
  crossDay: number;
  /** Letak penanda di dunia: hari pecahan data mentah melewati 40 cm, tepat di atas kurva tampilan. */
  cross: Pt;
  /** Titik tuju kamera saat maju menembus grafik: di tengah titik-titik terpadat. */
  zoom: Pt;
};

/** Letak dunia dari (hari, kedalaman) pada grafik. */
export function chartPoint(day: number, depthCm: number, days: number, topDepth: number): Pt {
  const C = LAYOUT.chart;
  return [C.x0 + ((day + 0.5) / days) * (C.x1 - C.x0), C.base + (depthCm / topDepth) * C.height];
}

/**
 * Seri grafik (harian, dihaluskan untuk tampilan) dan penanda keterangannya.
 * Tanggal penanda diambil dari data mentah model (hari pertama di atas 40 cm);
 * titiknya diletakkan pada kurva tampilan di hari itu.
 */
export function chartSeries(): ChartInfo {
  const raw = simulateYear("elnino");
  const series = smoothSeries(raw, SMOOTH_SIGMA);
  const normal = smoothSeries(simulateYear("normal"), SMOOTH_SIGMA);
  const topDepth = MAX_DEPTH_CM;
  const crossDay = Math.max(1, raw.findIndex((d) => d > HIGH_DANGER_CM));
  const rawCross = crossingDay(raw, HIGH_DANGER_CM);
  const at = rawCross < 0 ? crossDay : rawCross;
  let peak = 0;
  series.forEach((d, i) => {
    if (d > series[peak]) peak = i;
  });
  return {
    series,
    normal,
    topDepth,
    crossDay,
    cross: chartPoint(at, seriesAt(series, at), series.length, topDepth),
    zoom: chartPoint(peak - 12, series[peak] * 0.55, series.length, topDepth),
  };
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
  /** Jaringan, kubah letupan, dan grafik, xyz. */
  net: Float32Array;
  dome: Float32Array;
  chart: Float32Array;
  /** Bilangan acak per partikel: x = tunda, y = peringkat terlihat, z dan w = lain-lain. */
  seed: Float32Array;
  /** x = tinggi relatif titik grafik di kolomnya (0 dasar, 1 kurva), y = nomor klaster. */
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
export function buildOpeningShapes(n: number, rand: Rand): OpeningShapes {
  // --- Grafik: hari dipilih sebanding luas di bawah kurva.
  const chartInfo = chartSeries();
  const { series, topDepth } = chartInfo;
  const C = LAYOUT.chart;
  const colH = Array.from(series, (d) => Math.max(0.012, d / topDepth));
  const cum: number[] = [];
  colH.reduce((a, h, i) => ((cum[i] = a + h), a + h), 0);
  const total = cum[cum.length - 1];

  const ribbon = new Float32Array(n * 3);
  const net = new Float32Array(n * 3);
  const dome = new Float32Array(n * 3);
  const chart = new Float32Array(n * 3);
  const seed = new Float32Array(n * 4);
  const flag = new Float32Array(n * 2);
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
    flag[i * 2 + 1] = k;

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
    flag[i * 2] = rel;

    const s = [rand(), rand(), rand(), rand()];
    seed.set(s, i * 4);
    if (s[1] < VISIBLE_SHARE[1]) clusterNodes[k].push(np);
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
    seed,
    flag,
    netLines: new Float32Array(lines),
    netColors: new Float32Array(colors),
    chartInfo,
  };
}
