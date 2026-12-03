// Bentuk-bentuk yang dibentuk partikel pembuka menu Modul. Murni: masukannya
// data peta kota (data/sekitarmu-map.json, OpenStreetMap; sumber di
// data/SUMBER.md), seri muka air dari model Modul Musim Api
// (lib/model/fireSeason.ts), dan topeng huruf yang sudah digambar komponen;
// keluarannya larik angka siap dipakai sebagai atribut peneduh.
//
// Urutan bentuk (lihat lib/opening/timeline.ts): pita 3D, Kota Pontianak,
// jaringan, letupan, grafik musim api, huruf EDUKASI bercincin.
//
// Ruang dunia: satuan bebas, x ke kanan, y ke atas, kamera perspektif diam di
// z = 10,4 melihat ke titik asal (tinggi bidang pandang ±6,4 satuan).

import { HIGH_DANGER_CM, BURN_CM, MAX_DEPTH_CM, simulateYear } from "@/lib/model/fireSeason";

export type Pt = [number, number];
export type Ring = Pt[];

/** Data peta yang dibutuhkan (bagian dari data/sekitarmu-map.json). */
export type OpeningMapData = {
  districts: { name: string; d: string }[];
  rivers: string[];
};

/** Topeng huruf: 1 bila piksel termasuk huruf. */
export type TextMask = { width: number; height: number; data: ArrayLike<number> };

/** Letak kata penutup di dunia: titik tengah dan lebar kata. */
export type WordLayout = { cx: number; cy: number; width: number };

/** Pembangkit acak 0–1 (lihat lib/random.ts). */
export type Rand = () => number;

// --- Peta -------------------------------------------------------------------

/** Membaca jalur SVG mutlak berperintah M/L/Z menjadi cincin titik. */
export function parsePath(d: string): Ring[] {
  const rings: Ring[] = [];
  let cur: Ring | null = null;
  const re = /([MLZ])\s*([-\d.]+)?[ ,]?([-\d.]+)?/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(d))) {
    const cmd = m[1].toUpperCase();
    if (cmd === "Z") {
      if (cur && cur.length) rings.push(cur);
      cur = null;
      continue;
    }
    const p: Pt = [Number(m[2]), Number(m[3])];
    if (cmd === "M") {
      if (cur && cur.length) rings.push(cur);
      cur = [p];
    } else cur?.push(p);
  }
  if (cur && cur.length) rings.push(cur);
  return rings;
}

export type Box = { minX: number; minY: number; maxX: number; maxY: number };

export function bboxOf(rings: Ring[]): Box {
  const b = { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity };
  for (const r of rings)
    for (const [x, y] of r) {
      if (x < b.minX) b.minX = x;
      if (y < b.minY) b.minY = y;
      if (x > b.maxX) b.maxX = x;
      if (y > b.maxY) b.maxY = y;
    }
  return b;
}

/** Titik di dalam gabungan cincin (aturan genap-ganjil, lubang ikut terhitung). */
export function pointInRings(x: number, y: number, rings: Ring[]): boolean {
  let inside = false;
  for (const r of rings) {
    for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
      const [xi, yi] = r[i];
      const [xj, yj] = r[j];
      if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
    }
  }
  return inside;
}

/** Titik acak di dalam cincin. */
export function sampleInside(rings: Ring[], n: number, rand: Rand): Pt[] {
  const b = bboxOf(rings);
  const out: Pt[] = [];
  let tries = 0;
  while (out.length < n && tries < n * 60) {
    tries++;
    const x = b.minX + rand() * (b.maxX - b.minX);
    const y = b.minY + rand() * (b.maxY - b.minY);
    if (pointInRings(x, y, rings)) out.push([x, y]);
  }
  return out;
}

/** Titik acak di sepanjang garis (cincin tertutup atau garis terbuka), sebanding panjangnya. */
export function sampleAlong(lines: Ring[], n: number, rand: Rand, closed = true, keep?: (x: number, y: number) => boolean): Pt[] {
  const segs: [Pt, Pt][] = [];
  for (const r of lines) {
    for (let i = 0; i < r.length - 1; i++) segs.push([r[i], r[i + 1]]);
    if (closed && r.length > 2) segs.push([r[r.length - 1], r[0]]);
  }
  const cum: number[] = [];
  let total = 0;
  for (const [a, b] of segs) {
    total += Math.hypot(b[0] - a[0], b[1] - a[1]);
    cum.push(total);
  }
  const out: Pt[] = [];
  let tries = 0;
  while (out.length < n && total > 0 && tries < n * 40) {
    tries++;
    const target = rand() * total;
    let lo = 0;
    let hi = cum.length - 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (cum[mid] < target) lo = mid + 1;
      else hi = mid;
    }
    const [a, b] = segs[lo];
    const t = rand();
    const x = a[0] + (b[0] - a[0]) * t;
    const y = a[1] + (b[1] - a[1]) * t;
    if (!keep || keep(x, y)) out.push([x, y]);
  }
  return out;
}

/** Pemetaan dari koordinat peta (km, y ke bawah) ke ruang dunia (y ke atas). */
export type MapFrame = { scale: number; originX: number; originY: number; centerX: number; centerY: number };

export function makeFrame(box: Box, center: Pt, height: number): MapFrame {
  return {
    scale: height / (box.maxY - box.minY),
    originX: (box.minX + box.maxX) / 2,
    originY: (box.minY + box.maxY) / 2,
    centerX: center[0],
    centerY: center[1],
  };
}

export function toWorld(f: MapFrame, x: number, y: number): Pt {
  return [f.centerX + (x - f.originX) * f.scale, f.centerY - (y - f.originY) * f.scale];
}

/** Kecamatan bergambut menurut Parabi dkk. (2026), sumber yang dipakai Modul 01. */
export const PEAT_DISTRICTS = ["Pontianak Utara", "Pontianak Tenggara"] as const;

/**
 * Bagian luas kecamatan yang bergambut (Parabi dkk., 2026: Utara 17,320 km² =
 * 42,14%, Tenggara 5,798 km² = 35,95%). Sumber tidak memberi letak gambut di
 * dalam kecamatan, jadi titik yang menyala dipilih acak dengan peluang ini:
 * jumlahnya sebanding, letaknya ilustratif.
 */
export const PEAT_SHARE: Record<(typeof PEAT_DISTRICTS)[number], number> = {
  "Pontianak Utara": 0.4214,
  "Pontianak Tenggara": 0.3595,
};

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
  /** Abu asap. */
  smoke: hex("#b3b2ac"),
  /** Hijau hutan (diredupkan di peneduh). */
  forest: hex("#9fd3a0"),
  /** Golongan grafik, sama dengan modul Musim Api (STAGE_COLOR). */
  safe: hex("#8fd8ff"),
  danger: hex("#f0a35e"),
  burn: hex("#ff6a3d"),
} as const;

export type ClusterKey = "gambut" | "api" | "asap" | "kota" | "rumah";

/** Klaster jaringan adegan 3: letak, jari-jari, warna, dan bagian titiknya. */
export const CLUSTERS: readonly { key: ClusterKey; x: number; y: number; r: number; color: [number, number, number]; weight: number }[] = [
  { key: "gambut", x: -2.05, y: 0.5, r: 1.15, color: PALETTE.amber, weight: 0.32 },
  { key: "api", x: -0.05, y: 1.75, r: 0.66, color: PALETTE.ember, weight: 0.14 },
  { key: "asap", x: 1.85, y: 0.45, r: 1.15, color: PALETTE.smoke, weight: 0.3 },
  { key: "kota", x: -0.15, y: -1.05, r: 0.82, color: PALETTE.warm, weight: 0.19 },
  { key: "rumah", x: 3.25, y: -1.05, r: 0.4, color: PALETTE.gold, weight: 0.05 },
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
  ["gambut", "rumah"],
];

/** Letak dan ukuran tiap bentuk (satuan dunia). */
export const LAYOUT = {
  /** Pusat pita 3D dan setengah panjangnya. */
  ribbon: { cx: 0.1, cy: 0.55, half: 2.7 },
  /** Pusat dan tinggi peta kota, serta kemiringannya (radian). */
  city: { cx: 0.15, cy: 0.5, height: 4.1, pitch: -0.5, yaw: -0.18 },
  /** Kulit letupan (setengah sumbu elips). */
  burst: { x: 7.5, y: 4.6, z: 3.5 },
  chart: { x0: -3.7, x1: 4.1, base: -1.45, height: 2.85 },
  ring: { cx: 0, cy: 0.5, rx: 4.6, ry: 2.0 },
  /** Huruf penutup EDUKASI: titik tengah dan lebar kata. */
  word: { cx: 0, cy: 0.75, width: 6.4 },
} as const;

/** Bagian partikel cincin pada bentuk penutup; sisanya (sampai VISIBLE_SHARE[5]) membentuk huruf. */
export const RING_SHARE = 0.035;

/** Bagian partikel yang terlihat pada tiap bentuk (sisanya padam, ikut berpindah saja). */
export const VISIBLE_SHARE = [0.45, 0.55, 0.26, 0.5, 0.5, 0.6] as const;

/** Bagian partikel pita yang berwarna aksen; sisanya putih hangat. */
export const ACCENT_SHARE = 0.06;

// --- Grafik -----------------------------------------------------------------

export type ChartInfo = {
  /** Kedalaman muka air harian (cm), tahun El Niño dan tahun normal. */
  series: Float32Array;
  normal: Float32Array;
  /** Kedalaman setinggi puncak sumbu (cm): batas model. */
  topDepth: number;
  /** Hari pertama muka air melewati ambang bahaya (40 cm), dan kedalamannya. */
  crossDay: number;
  crossDepth: number;
  /** Letak titik itu di dunia. */
  cross: Pt;
};

/** Letak dunia dari (hari, kedalaman) pada grafik. */
export function chartPoint(day: number, depthCm: number, days: number, topDepth: number): Pt {
  const C = LAYOUT.chart;
  return [C.x0 + ((day + 0.5) / days) * (C.x1 - C.x0), C.base + (depthCm / topDepth) * C.height];
}

/** Seri grafik dan titik keterangannya: hari pertama muka air melewati 40 cm. */
export function chartSeries(): ChartInfo {
  const series = simulateYear("elnino");
  const normal = simulateYear("normal");
  const topDepth = MAX_DEPTH_CM;
  const crossDay = Math.max(0, series.findIndex((d) => d > HIGH_DANGER_CM));
  const crossDepth = series[crossDay];
  return { series, normal, topDepth, crossDay, crossDepth, cross: chartPoint(crossDay, crossDepth, series.length, topDepth) };
}

/** Golongan warna grafik menurut kedalaman (cm): 0 aman, 1 rawan, 2 terbakar. */
export function chartBand(depthCm: number): 0 | 1 | 2 {
  return depthCm >= BURN_CM ? 2 : depthCm >= HIGH_DANGER_CM ? 1 : 0;
}

// --- Bangun semua bentuk -----------------------------------------------------

export type OpeningShapes = {
  count: number;
  /** Pita 3D dalam koordinat parameter: u (−1…1 sepanjang), v (−1…1 melintang, rapat di tepi), w (−1…1 tebal). */
  ribbon: Float32Array;
  /** Kota, jaringan, letupan, grafik, dan penutup (huruf atau cincin), xyz. */
  city: Float32Array;
  net: Float32Array;
  burst: Float32Array;
  chart: Float32Array;
  finale: Float32Array;
  /** Bilangan acak per partikel: x = tunda, y = peringkat terlihat, z dan w = lain-lain. */
  seed: Float32Array;
  /** x = 1 bila titik gambut (kota), y = nomor klaster (jaringan), z = 1 bila partikel huruf. */
  flag: Float32Array;
  /** Garis jaringan: pasangan titik (xyz) dan warnanya (rgb). */
  netLines: Float32Array;
  netColors: Float32Array;
  chartInfo: ChartInfo;
  /** Pemetaan peta kota (untuk uji). */
  cityFrame: MapFrame;
};

function shuffleInPlace<T>(a: T[], rand: Rand) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
}

/** Tambah titik sampai jumlahnya tepat n (titik yang ada diulang dengan sedikit geser). */
function fill(points: Pt[], n: number, rand: Rand, jitter: number): Pt[] {
  const out = points.slice(0, n);
  for (let i = 0; out.length < n && points.length; i++) {
    const [x, y] = points[i % points.length];
    out.push([x + (rand() - 0.5) * jitter, y + (rand() - 0.5) * jitter]);
  }
  return out;
}

/** Titik di sekitar pusat klaster: rapat di tengah, merenggang ke tepi. */
function clusterPoint(c: (typeof CLUSTERS)[number], rand: Rand): [number, number, number] {
  const a = rand() * Math.PI * 2;
  const r = c.r * Math.pow(rand(), 0.7);
  return [c.x + Math.cos(a) * r, c.y + Math.sin(a) * r * 0.92, (rand() - 0.5) * 0.5];
}

/** Bangun semua bentuk untuk `n` partikel. */
export function buildOpeningShapes(map: OpeningMapData, n: number, rand: Rand, mask: TextMask, word: WordLayout): OpeningShapes {
  // --- Kota Pontianak: isi kecamatan, batas kecamatan, sungai.
  const districts = map.districts.map((d) => ({ name: d.name, rings: parsePath(d.d) }));
  const cityRings = districts.flatMap((d) => d.rings);
  const cb = bboxOf(cityRings);
  const CL = LAYOUT.city;
  const cityFrame = makeFrame(cb, [0, 0], CL.height);
  const nCityEdge = Math.round(n * 0.26);
  const nRiver = Math.round(n * 0.12);
  const nCityIn = n - nCityEdge - nRiver;
  // Sungai di data memanjang jauh ke luar kota; hanya ruas di dalam kotak kota yang dipakai.
  const inCityBox = (x: number, y: number) => x >= cb.minX && x <= cb.maxX && y >= cb.minY && y <= cb.maxY;
  const cityPts: { p: Pt; kind: "in" | "edge" }[] = [
    ...fill(sampleInside(cityRings, nCityIn, rand), nCityIn, rand, 0.05).map((p) => ({ p, kind: "in" as const })),
    ...fill(
      [...sampleAlong(cityRings, nCityEdge, rand, true), ...sampleAlong(map.rivers.flatMap(parsePath), nRiver, rand, false, inCityBox)],
      nCityEdge + nRiver,
      rand,
      0.05,
    ).map((p) => ({ p, kind: "edge" as const })),
  ];
  shuffleInPlace(cityPts, rand);
  const peatDistricts = districts.filter((d) => (PEAT_DISTRICTS as readonly string[]).includes(d.name));
  // Peta sedikit dimiringkan (tetap, supaya garis sapuan melihat letak akhir yang diam).
  const cp = Math.cos(CL.pitch);
  const sp = Math.sin(CL.pitch);
  const cyw = Math.cos(CL.yaw);
  const syw = Math.sin(CL.yaw);
  const tilt = (x: number, y: number, z: number): [number, number, number] => {
    const y1 = y * cp - z * sp;
    const z1 = y * sp + z * cp;
    return [CL.cx + x * cyw + z1 * syw, CL.cy + y1, -x * syw + z1 * cyw];
  };

  // --- Grafik: luas di bawah kurva menentukan banyak titik per hari.
  const chartInfo = chartSeries();
  const { series, topDepth } = chartInfo;
  const C = LAYOUT.chart;
  const colH = Array.from(series, (d) => Math.max(0.03, d / topDepth));
  const cum: number[] = [];
  colH.reduce((a, h, i) => ((cum[i] = a + h), a + h), 0);
  const total = cum[cum.length - 1];

  const wordPts = sampleMask(mask, n, rand);

  const ribbon = new Float32Array(n * 3);
  const city = new Float32Array(n * 3);
  const net = new Float32Array(n * 3);
  const burst = new Float32Array(n * 3);
  const chart = new Float32Array(n * 3);
  const finale = new Float32Array(n * 3);
  const seed = new Float32Array(n * 4);
  const flag = new Float32Array(n * 3);
  const clusterNodes: [number, number, number][][] = CLUSTERS.map(() => []);
  const weightSum = CLUSTERS.reduce((a, c) => a + c.weight, 0);

  for (let i = 0; i < n; i++) {
    // Pita: melintang rapat di kedua tepi (seperti lipatan yang menangkap cahaya).
    const side = rand() < 0.5 ? -1 : 1;
    const v = side * (1 - Math.pow(rand(), 1.8));
    ribbon.set([rand() * 2 - 1, v, rand() * 2 - 1], i * 3);

    const c = cityPts[i];
    const [mx, my] = toWorld(cityFrame, c.p[0], c.p[1]);
    city.set(tilt(mx, my, (rand() - 0.5) * 0.22), i * 3);
    const d = c.kind === "in" ? peatDistricts.find((q) => pointInRings(c.p[0], c.p[1], q.rings)) : undefined;
    flag[i * 3] = d && rand() < PEAT_SHARE[d.name as (typeof PEAT_DISTRICTS)[number]] ? 1 : 0;

    // Jaringan: pilih klaster menurut bobotnya.
    let pick = rand() * weightSum;
    let k = 0;
    while (k < CLUSTERS.length - 1 && pick > CLUSTERS[k].weight) pick -= CLUSTERS[k++].weight;
    const np = clusterPoint(CLUSTERS[k], rand);
    net.set(np, i * 3);
    flag[i * 3 + 1] = k;

    // Letupan: kulit elips besar, sebagian keluar layar.
    const B = LAYOUT.burst;
    const th = rand() * Math.PI * 2;
    const ph = Math.acos(rand() * 2 - 1);
    const rr = 0.55 + rand() * 0.6;
    burst.set([Math.sin(ph) * Math.cos(th) * B.x * rr, Math.cos(ph) * B.y * rr, Math.sin(ph) * Math.sin(th) * B.z * rr], i * 3);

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
    const gy = C.base + colH[lo] * C.height * Math.pow(rand(), 1.35);
    chart.set([gx, gy, (rand() - 0.5) * 0.12], i * 3);

    const s = [rand(), rand(), rand(), rand()];
    seed.set(s, i * 4);
    if (s[1] < VISIBLE_SHARE[2]) clusterNodes[k].push(np);

    // Penutup: sedikit partikel menjadi cincin, sisanya membentuk huruf.
    if (s[1] < RING_SHARE) {
      const a = rand() * Math.PI * 2;
      const R = LAYOUT.ring;
      const spread = 1 + (rand() - 0.5) * 0.28;
      finale.set([R.cx + Math.cos(a) * R.rx * spread, R.cy + Math.sin(a) * R.ry * spread, (rand() - 0.5) * 0.6], i * 3);
    } else {
      const [wx, wy] = wordPts[i] ?? [0, 0];
      finale.set([word.cx + wx * word.width, word.cy + wy * word.width, (rand() - 0.5) * 0.08], i * 3);
      flag[i * 3 + 2] = 1;
    }
  }

  // --- Garis jaringan: pusat ke pusat, pusat ke simpul klaster lain, dan jari-jari di dalam klaster.
  const lines: number[] = [];
  const colors: number[] = [];
  const hub = (key: ClusterKey) => CLUSTERS.find((c) => c.key === key)!;
  const idx = (key: ClusterKey) => CLUSTERS.findIndex((c) => c.key === key);
  const push = (a: [number, number, number], b: [number, number, number], ca: readonly number[], cb2: readonly number[]) => {
    lines.push(...a, ...b);
    colors.push(...ca, ...cb2);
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
    city,
    net,
    burst,
    chart,
    finale,
    seed,
    flag,
    netLines: new Float32Array(lines),
    netColors: new Float32Array(colors),
    chartInfo,
    cityFrame,
  };
}
