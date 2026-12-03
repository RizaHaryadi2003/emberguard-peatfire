// Bentuk-bentuk yang dibentuk partikel pembuka menu Modul. Murni: masukannya
// data peta (data/sekitarmu-map.json, OpenStreetMap + Natural Earth; sumber di
// data/SUMBER.md) dan topeng huruf yang sudah digambar komponen; keluarannya
// larik angka siap dipakai sebagai atribut peneduh.
//
// Ruang dunia: satuan bebas, x ke kanan, y ke atas, kamera di z = 10 melihat
// ke titik asal (tinggi bidang pandang ±6 satuan).

import { DIVE_ZOOM } from "./timeline";

export type Pt = [number, number];
export type Ring = Pt[];

/** Data peta yang dibutuhkan (bagian dari data/sekitarmu-map.json). */
export type OpeningMapData = {
  kalbar: string;
  countries: { code: string; d: string }[];
  districts: { name: string; d: string; label: number[] }[];
  rivers: string[];
};

/** Topeng huruf: 1 bila piksel termasuk huruf. */
export type TextMask = { width: number; height: number; data: ArrayLike<number> };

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

/** Letak dan ukuran tiap bentuk di layar (satuan dunia). */
export const LAYOUT = {
  kalbarCenter: [1.3, 0.22] as Pt,
  kalbarHeight: 4.3,
  cityCenter: [1.35, 0.3] as Pt,
  calmCenter: [1.2, 0.3] as Pt,
  calmRadius: 1.55,
  wordCenter: [0, 0.05] as Pt,
  wordWidth: 6.6,
  scatter: { x: 7.5, y: 4.8, z: 3 },
} as const;

export type OpeningShapes = {
  count: number;
  /** Lima bentuk (xyz per partikel): sebaran, Kalbar, kota, gumpalan, kata. */
  scatter: Float32Array;
  kalbar: Float32Array;
  city: Float32Array;
  calm: Float32Array;
  word: Float32Array;
  /** Bilangan acak per partikel: x = tunda, y = fase asap, z = lateral/selam, w = lain-lain. */
  seed: Float32Array;
  /** x = urutan menyala titik gambut (0 = bukan gambut), y = 1 bila tetap menjadi peta kota saat asap. */
  flag: Float32Array;
  /** Titik pusat penyelaman pada bentuk Kalbar, dan tempat mendaratnya di bentuk kota. */
  zoomFrom: Pt;
  zoomTo: Pt;
  /** Lintasan asap: pangkal di gambut Utara, pangkal di gambut Tenggara, titik kendali, ujung (di atas pusat kota). */
  plume: [number, number, number][];
  calmCenter: Pt;
  /** Pemetaan kedua peta (untuk uji dan label). */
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

/**
 * Bangun semua bentuk untuk `n` partikel. Bentuk kota memakai skala
 * Kalbar × DIVE_ZOOM, sehingga pembesaran bentuk Kalbar saat menyelam
 * mendarat tepat di peta kota (seperti kamera yang menukik ke Pontianak).
 */
export function buildOpeningShapes(map: OpeningMapData, mask: TextMask, n: number, rand: Rand): OpeningShapes {
  const kalbarRings = parsePath(map.kalbar);
  const kb = bboxOf(kalbarRings);
  const idn = map.countries.find((c) => c.code === "IDN");
  // Hanya pulau Indonesia yang bersentuhan dengan Kalbar (Kalimantan): jauh lebih cepat.
  const land = idn ? parsePath(idn.d).filter((r) => overlaps(bboxOf([r]), kb)) : kalbarRings;

  const districts = map.districts.map((d) => ({ name: d.name, rings: parsePath(d.d), label: d.label as unknown as Pt }));
  const cityRings = districts.flatMap((d) => d.rings);
  const cb = bboxOf(cityRings);
  // (bingkai kota dibuat sesudah bingkai Kalbar di bawah)
  const cityMid: Pt = [(cb.minX + cb.maxX) / 2, (cb.minY + cb.maxY) / 2];

  // --- Kalimantan Barat: isi daratan + garis tepi (batas darat dan pantai).
  const nKalbarEdge = Math.round(n * 0.34);
  const kInside = sampleInside(kalbarRings, n - nKalbarEdge, rand, land);
  const kEdge = [
    ...sampleAlong(kalbarRings, Math.round(nKalbarEdge * 0.55), rand, true, (x, y) => pointInRings(x, y, land)),
    ...sampleAlong(land, Math.round(nKalbarEdge * 0.45), rand, true, (x, y) => pointInRings(x, y, kalbarRings)),
  ];
  const kalbarPts = fill([...kInside, ...kEdge], n, rand, 1.2);
  shuffleInPlace(kalbarPts, rand);
  // Bingkai dari daratan saja: batas provinsi di data ikut memuat laut wilayah.
  const kalbarFrame = makeFrame(bboxOf([kalbarPts]), LAYOUT.kalbarCenter, LAYOUT.kalbarHeight);
  const cityFrame = makeFrame(cb, LAYOUT.cityCenter, 0, kalbarFrame.scale * DIVE_ZOOM);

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

  const peatRings = districts.filter((d) => (PEAT_DISTRICTS as readonly string[]).includes(d.name)).flatMap((d) => d.rings);

  // --- Kata: topeng huruf → lebar kata di layar.
  const wordPts = fill(sampleMask(mask, n, rand), n, rand, 0.002);

  const scatter = new Float32Array(n * 3);
  const kalbar = new Float32Array(n * 3);
  const city = new Float32Array(n * 3);
  const calm = new Float32Array(n * 3);
  const word = new Float32Array(n * 3);
  const seed = new Float32Array(n * 4);
  const flag = new Float32Array(n * 2);
  // Urutan titik bola diacak: bila hanya sebagian garis digambar (laptop
  // lambat), bola tetap utuh, tidak terpotong bagian bawahnya.
  const calmOrder = Array.from({ length: n }, (_, i) => i);
  shuffleInPlace(calmOrder, rand);
  // Titik tengah gambut per kecamatan: asap naik dari keduanya.
  const peatSum: Record<string, [number, number, number]> = {};

  for (let i = 0; i < n; i++) {
    const S = LAYOUT.scatter;
    scatter.set([(rand() * 2 - 1) * S.x, (rand() * 2 - 1) * S.y, (rand() * 2 - 1) * S.z], i * 3);

    const [kx, ky] = toWorld(kalbarFrame, kalbarPts[i][0], kalbarPts[i][1]);
    kalbar.set([kx, ky, (rand() - 0.5) * 0.24], i * 3);

    const c = cityPts[i];
    const [cx, cy] = toWorld(cityFrame, c.p[0], c.p[1]);
    city.set([cx, cy, (rand() - 0.5) * 0.2], i * 3);
    const inPeatDistrict = c.kind === "in" && pointInRings(c.p[0], c.p[1], peatRings);
    const d = inPeatDistrict
      ? districts.find((q) => (PEAT_DISTRICTS as readonly string[]).includes(q.name) && pointInRings(c.p[0], c.p[1], q.rings))
      : undefined;
    const isPeat = !!d && rand() < PEAT_SHARE[d.name as (typeof PEAT_DISTRICTS)[number]];
    if (isPeat) {
      if (d) {
        const acc = (peatSum[d.name] ??= [0, 0, 0]);
        acc[0] += cx;
        acc[1] += cy;
        acc[2]++;
      }
    }
    // Urutan menyala acak (0,02–1), 0 = bukan gambut.
    flag[i * 2] = isPeat ? 0.02 + rand() * 0.98 : 0;
    // Sebagian garis batas tetap menjadi peta kota saat asap lewat di atasnya.
    flag[i * 2 + 1] = c.kind === "edge" && rand() < 0.5 ? 1 : 0;

    // Gumpalan tenang: kulit bola tebal (titik Fibonacci supaya merata).
    const k = calmOrder[i] + 0.5;
    const phi = Math.acos(1 - (2 * k) / n);
    const theta = Math.PI * (1 + Math.sqrt(5)) * k;
    const r = LAYOUT.calmRadius * (0.82 + 0.18 * Math.cbrt(rand()));
    calm.set(
      [
        LAYOUT.calmCenter[0] + r * Math.sin(phi) * Math.cos(theta),
        LAYOUT.calmCenter[1] + r * Math.cos(phi),
        r * Math.sin(phi) * Math.sin(theta),
      ],
      i * 3,
    );

    const [wx, wy] = wordPts[i] ?? [0, 0];
    word.set([LAYOUT.wordCenter[0] + wx * LAYOUT.wordWidth, LAYOUT.wordCenter[1] + wy * LAYOUT.wordWidth, (rand() - 0.5) * 0.12], i * 3);

    seed.set([rand(), rand(), rand(), rand()], i * 4);
  }

  const mid = toWorld(cityFrame, cityMid[0], cityMid[1]);
  const peatMid = (name: string): Pt => {
    const a = peatSum[name];
    return a && a[2] ? [a[0] / a[2], a[1] / a[2]] : mid;
  };
  const [ux, uy] = peatMid(PEAT_DISTRICTS[0]);
  const [tx, ty] = peatMid(PEAT_DISTRICTS[1]);
  const kota = districts.find((d) => d.name === "Pontianak Kota")?.label ?? cityMid;
  const [kotaX, kotaY] = toWorld(cityFrame, kota[0], kota[1]);
  const plume: [number, number, number][] = [
    [ux, uy - 0.1, 0.1],
    [tx, ty - 0.1, 0.1],
    [(ux + tx) / 2 - 0.3, Math.max(uy, ty) + 0.9, 0.4],
    [kotaX - 1.1, kotaY + 2.2, 0.8],
  ];

  return {
    count: n,
    scatter,
    kalbar,
    city,
    calm,
    word,
    seed,
    flag,
    zoomFrom: toWorld(kalbarFrame, cityMid[0], cityMid[1]),
    zoomTo: [...LAYOUT.cityCenter] as Pt,
    plume,
    calmCenter: [...LAYOUT.calmCenter] as Pt,
    kalbarFrame,
    cityFrame,
  };
}

/**
 * Posisi bentuk Kalbar saat diperbesar `zoom` kali menuju kota (sama dengan
 * rumus di peneduh). Pada zoom = DIVE_ZOOM, titik di Pontianak tepat berada di
 * tempatnya pada bentuk kota.
 */
export function zoomedKalbar(p: Pt, zoom: number, from: Pt, to: Pt): Pt {
  const k = (zoom - 1) / (DIVE_ZOOM - 1);
  return [from[0] + (p[0] - from[0]) * zoom + (to[0] - from[0]) * k, from[1] + (p[1] - from[1]) * zoom + (to[1] - from[1]) * k];
}
