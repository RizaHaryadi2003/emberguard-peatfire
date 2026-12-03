// Bentuk-bentuk yang dibentuk partikel pembuka menu Modul. Murni: masukannya
// data peta (data/sekitarmu-map.json, OpenStreetMap + Natural Earth; sumber di
// data/SUMBER.md) dan seri muka air tahun El Niño dari model Modul Musim Api
// (lib/model/fireSeason.ts); keluarannya larik angka siap dipakai sebagai
// atribut peneduh.
//
// Ruang dunia: satuan bebas, x ke kanan, y ke atas, kamera diam di z = 10,4
// melihat ke titik asal (tinggi bidang pandang ±6,4 satuan).

import { BURN_CM, HIGH_DANGER_CM, simulateYear } from "@/lib/model/fireSeason";

export type Pt = [number, number];
export type Ring = Pt[];

/** Data peta yang dibutuhkan (bagian dari data/sekitarmu-map.json). */
export type OpeningMapData = {
  kalbar: string;
  countries: { code: string; d: string }[];
  districts: { name: string; d: string; label: number[] }[];
  rivers: string[];
};

/** Pembangkit acak 0–1 (lihat lib/random.ts). */
export type Rand = () => number;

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

const overlaps = (a: Box, b: Box) => a.minX <= b.maxX && b.minX <= a.maxX && a.minY <= b.maxY && b.minY <= a.maxY;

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

/** Titik acak di dalam cincin (dan di dalam `clip` bila ada). */
export function sampleInside(rings: Ring[], n: number, rand: Rand, clip?: Ring[]): Pt[] {
  const b = bboxOf(rings);
  const out: Pt[] = [];
  let tries = 0;
  while (out.length < n && tries < n * 60) {
    tries++;
    const x = b.minX + rand() * (b.maxX - b.minX);
    const y = b.minY + rand() * (b.maxY - b.minY);
    if (pointInRings(x, y, rings) && (!clip || pointInRings(x, y, clip))) out.push([x, y]);
  }
  return out;
}

/** Ruas-ruas garis dari cincin (tertutup) atau polyline (terbuka). */
function segmentsOf(lines: Ring[], closed: boolean): [Pt, Pt][] {
  const segs: [Pt, Pt][] = [];
  for (const r of lines) {
    for (let i = 0; i < r.length - 1; i++) segs.push([r[i], r[i + 1]]);
    if (closed && r.length > 2) segs.push([r[r.length - 1], r[0]]);
  }
  return segs;
}

/**
 * Titik acak di sepanjang garis, sebanding panjangnya. Bila `keep` diberikan,
 * hanya titik yang lolos saringan itu yang diambil (misal: batas provinsi
 * yang ada di darat saja, bukan garis laut wilayah).
 */
export function sampleAlong(lines: Ring[], n: number, rand: Rand, closed = true, keep?: (x: number, y: number) => boolean): Pt[] {
  const segs = segmentsOf(lines, closed);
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

export function makeFrame(box: Box, center: Pt, height: number, scale?: number): MapFrame {
  const s = scale ?? height / (box.maxY - box.minY);
  return { scale: s, originX: (box.minX + box.maxX) / 2, originY: (box.minY + box.maxY) / 2, centerX: center[0], centerY: center[1] };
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

/** Kamera diam yang sama dengan komponen partikel. */
export const CAMERA = { z: 10.4, fov: 34 } as const;
/** Tinggi bidang pandang pada z = 0 (satuan dunia). */
export const VIEW_HEIGHT = 2 * CAMERA.z * Math.tan((CAMERA.fov * Math.PI) / 360);

/** Letak titik dunia (z = 0) di layar, 0–1 dari kiri atas, untuk label HTML. */
export function screenOf(x: number, y: number, aspect: number): Pt {
  return [0.5 + x / (VIEW_HEIGHT * aspect), 0.5 - y / VIEW_HEIGHT];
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
  mapCenter: [0.2, 0.5] as Pt,
  kalbarHeight: 3.9,
  cityHeight: 3.9,
  chart: { x0: -3.9, x1: 3.9, base: -1.4, height: 2.8 },
  ring: { cx: 0, cy: 0.45, rx: 4.5, ry: 1.95 },
  scatter: { x: 6.5, y: 4, z: 3 },
} as const;

/** Bagian partikel yang terlihat pada tiap bentuk (sisanya padam, ikut berpindah saja). */
export const VISIBLE_SHARE = [1, 0.7, 0.7, 0.24, 0.5, 0.035] as const;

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
  /** Enam bentuk (xyz per partikel): sebaran, Kalbar, kota, jaringan, grafik, cincin. */
  scatter: Float32Array;
  kalbar: Float32Array;
  city: Float32Array;
  net: Float32Array;
  chart: Float32Array;
  ring: Float32Array;
  /** Bilangan acak per partikel: x = tunda, y = peringkat terlihat, z dan w = lain-lain. */
  seed: Float32Array;
  /** x = 1 bila titik gambut (kota), y = nomor klaster (jaringan). */
  flag: Float32Array;
  /** Garis jaringan: pasangan titik (xyz) dan warnanya (rgb). */
  netLines: Float32Array;
  netColors: Float32Array;
  chartInfo: ChartInfo;
  /** Pemetaan kedua peta (untuk uji). */
  kalbarFrame: MapFrame;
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
export function buildOpeningShapes(map: OpeningMapData, n: number, rand: Rand): OpeningShapes {
  const kalbarRings = parsePath(map.kalbar);
  const kb = bboxOf(kalbarRings);
  const idn = map.countries.find((c) => c.code === "IDN");
  // Hanya pulau Indonesia yang bersentuhan dengan Kalbar (Kalimantan): jauh lebih cepat.
  const land = idn ? parsePath(idn.d).filter((r) => overlaps(bboxOf([r]), kb)) : kalbarRings;

  const districts = map.districts.map((d) => ({ name: d.name, rings: parsePath(d.d) }));
  const cityRings = districts.flatMap((d) => d.rings);
  const cb = bboxOf(cityRings);

  // --- Kalimantan Barat: isi daratan + garis tepi (batas darat dan pantai).
  const nKalbarEdge = Math.round(n * 0.3);
  const kInside = sampleInside(kalbarRings, n - nKalbarEdge, rand, land);
  const kEdge = [
    ...sampleAlong(kalbarRings, Math.round(nKalbarEdge * 0.55), rand, true, (x, y) => pointInRings(x, y, land)),
    ...sampleAlong(land, Math.round(nKalbarEdge * 0.45), rand, true, (x, y) => pointInRings(x, y, kalbarRings)),
  ];
  const kalbarPts = fill([...kInside, ...kEdge], n, rand, 1.2);
  shuffleInPlace(kalbarPts, rand);
  // Bingkai dari daratan saja: batas provinsi di data ikut memuat laut wilayah.
  const kalbarFrame = makeFrame(bboxOf([kalbarPts]), LAYOUT.mapCenter, LAYOUT.kalbarHeight);
  const cityFrame = makeFrame(cb, LAYOUT.mapCenter, LAYOUT.cityHeight);

  // --- Kota Pontianak: isi kecamatan, batas kecamatan, sungai.
  const nCityEdge = Math.round(n * 0.26);
  const nRiver = Math.round(n * 0.12);
  const nCityIn = n - nCityEdge - nRiver;
  const cityIn = sampleInside(cityRings, nCityIn, rand);
  const cityEdge = sampleAlong(cityRings, nCityEdge, rand, true);
  // Sungai di data memanjang jauh ke luar kota; hanya ruas di dalam kotak kota yang dipakai.
  const inCityBox = (x: number, y: number) => x >= cb.minX && x <= cb.maxX && y >= cb.minY && y <= cb.maxY;
  const riverPts = sampleAlong(map.rivers.flatMap(parsePath), nRiver, rand, false, inCityBox);
  const cityPts: { p: Pt; kind: "in" | "edge" }[] = [
    ...fill(cityIn, nCityIn, rand, 0.05).map((p) => ({ p, kind: "in" as const })),
    ...fill([...cityEdge, ...riverPts], nCityEdge + nRiver, rand, 0.05).map((p) => ({ p, kind: "edge" as const })),
  ];
  shuffleInPlace(cityPts, rand);
  const peatDistricts = districts.filter((d) => (PEAT_DISTRICTS as readonly string[]).includes(d.name));

  // --- Grafik: luas di bawah kurva menentukan banyak titik per hari.
  const chartInfo = chartSeries();
  const { series, topDepth } = chartInfo;
  const C = LAYOUT.chart;
  const colH = Array.from(series, (d) => Math.max(0.035, d / topDepth));
  const cum: number[] = [];
  colH.reduce((a, h, i) => ((cum[i] = a + h), a + h), 0);
  const total = cum[cum.length - 1];

  const scatter = new Float32Array(n * 3);
  const kalbar = new Float32Array(n * 3);
  const city = new Float32Array(n * 3);
  const net = new Float32Array(n * 3);
  const chart = new Float32Array(n * 3);
  const ring = new Float32Array(n * 3);
  const seed = new Float32Array(n * 4);
  const flag = new Float32Array(n * 2);
  const clusterNodes: [number, number, number][][] = CLUSTERS.map(() => []);
  const weightSum = CLUSTERS.reduce((a, c) => a + c.weight, 0);

  for (let i = 0; i < n; i++) {
    const S = LAYOUT.scatter;
    scatter.set([(rand() * 2 - 1) * S.x, (rand() * 2 - 1) * S.y, (rand() * 2 - 1) * S.z], i * 3);

    const [kx, ky] = toWorld(kalbarFrame, kalbarPts[i][0], kalbarPts[i][1]);
    kalbar.set([kx, ky, (rand() - 0.5) * 0.28], i * 3);

    const c = cityPts[i];
    const [cx, cy] = toWorld(cityFrame, c.p[0], c.p[1]);
    city.set([cx, cy, (rand() - 0.5) * 0.28], i * 3);
    const d = c.kind === "in" ? peatDistricts.find((q) => pointInRings(c.p[0], c.p[1], q.rings)) : undefined;
    flag[i * 2] = d && rand() < PEAT_SHARE[d.name as (typeof PEAT_DISTRICTS)[number]] ? 1 : 0;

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

    // Cincin judul: elips tebal yang nanti berputar pelan.
    const a = rand() * Math.PI * 2;
    const R = LAYOUT.ring;
    const spread = 1 + (rand() - 0.5) * 0.28;
    ring.set([R.cx + Math.cos(a) * R.rx * spread, R.cy + Math.sin(a) * R.ry * spread, (rand() - 0.5) * 0.6], i * 3);

    const s = [rand(), rand(), rand(), rand()];
    seed.set(s, i * 4);
    if (s[1] < VISIBLE_SHARE[3]) clusterNodes[k].push(np);
  }

  // --- Garis jaringan: pusat ke pusat, pusat ke simpul klaster lain, dan jari-jari di dalam klaster.
  const lines: number[] = [];
  const colors: number[] = [];
  const hub = (key: ClusterKey) => CLUSTERS.find((c) => c.key === key)!;
  const idx = (key: ClusterKey) => CLUSTERS.findIndex((c) => c.key === key);
  const push = (a: [number, number, number], b: [number, number, number], ca: readonly number[], cbb: readonly number[]) => {
    lines.push(...a, ...b);
    colors.push(...ca, ...cbb);
  };
  for (const [ka, kb2] of LINKS) {
    const A = hub(ka);
    const B = hub(kb2);
    push([A.x, A.y, 0], [B.x, B.y, 0], A.color, B.color);
    const nodes = clusterNodes[idx(kb2)];
    for (let j = 0; j < 9 && nodes.length; j++) push([A.x, A.y, 0], nodes[Math.floor(rand() * nodes.length)], A.color, B.color);
  }
  CLUSTERS.forEach((c, k) => {
    const nodes = clusterNodes[k];
    for (let j = 0; j < 14 && nodes.length; j++) push([c.x, c.y, 0], nodes[Math.floor(rand() * nodes.length)], c.color, c.color);
  });

  return {
    count: n,
    scatter,
    kalbar,
    city,
    net,
    chart,
    ring,
    seed,
    flag,
    netLines: new Float32Array(lines),
    netColors: new Float32Array(colors),
    chartInfo,
    kalbarFrame,
    cityFrame,
  };
}
