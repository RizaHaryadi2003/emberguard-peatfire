// Isi dunia 3D Modul Suksesi Gagal: letak pohon di dalam dan di sekitar
// jalur ukur, nasib tiap pohon sesudah sejumlah kebakaran, dan tutupan
// tanah (pakis, rumput, semai). Murni (tanpa three.js) supaya bisa diuji.
//
// Jumlah pohon hidup di DALAM jalur tepat dari lib/model/succession.ts
// (Yeager dkk. 2003). Pohon di luar jalur hanya latar: kerapatannya
// ilustratif, tetapi bagian yang selamat mengikuti persentase yang sama,
// supaya hutan di sekeliling jalur tidak bercerita lain.
//
// Satuan meter. x di sepanjang jalur (0–400), z melintang (jalur −2,5…2,5;
// negatif = menjauh dari kamera), y ke atas.

import {
  FIRES,
  TRANSECT,
  remainingShare,
  transectTrees,
  type Fires,
} from "@/lib/model/succession";

/** Bilangan semu 0–1 yang tetap untuk masukan yang sama. */
export function hash(n: number): number {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

/** Model pohon hidup (Quaternius) yang dipakai bergantian. */
export const LIVE_KINDS = ["Q_CommonTree_1", "Q_CommonTree_2", "Q_CommonTree_4", "Q_CommonTree_5"] as const;
/** Model batang mati yang masih berdiri (DeadTree_2 bergumpal di dahan, tidak dipakai). */
export const SNAG_KINDS = ["Q_DeadTree_4"] as const;

export type ForestTree = {
  x: number;
  z: number;
  /** Kebakaran terbanyak yang masih bisa dilewati pohon ini. */
  survives: Fires;
  /** Ukuran relatif 0–1 (tinggi dan lebar). */
  size: number;
  /** Di dalam jalur ukur (dihitung pembaca) atau latar. */
  inTransect: boolean;
  /** Indeks model hidup/mati. */
  kind: number;
  /** Putaran pada sumbu tegak (rad). */
  rot: number;
  /** Bilangan tetap 0–1 untuk pilihan berdiri/tumbang. */
  seed: number;
};

/** Setengah lebar lorong jalan di tengah jalur (m). */
export const PATH_HALF = 1.0;

/** Pita latar di kiri-kanan jalur dan kerapatannya (ilustratif). */
export const FOREST_BAND = { inner: 3.6, outer: 17, startX: -30, endX: 440, perM2: 0.034 } as const;

/** Batas "selamat" untuk peringkat acak 0–1: pohon dengan peringkat < bagian yang tersisa. */
function survivesFor(rank: number): Fires {
  let s: Fires = 0;
  for (const f of FIRES) if (rank < remainingShare(f)) s = f;
  return s;
}

/** Semua pohon: jalur ukur (tepat menurut sumber) + hutan latar. */
export function forestTrees(): ForestTree[] {
  // Lorong tengah selebar ±1 m tetap terbuka (jalan peneliti); pohon tetap
  // di dalam lebar jalur ±2,5 m.
  const half = TRANSECT.widthM / 2;
  const inside: ForestTree[] = transectTrees().map((t, i) => ({
    x: t.x,
    z: Math.sign(t.y || 1) * (PATH_HALF + (Math.abs(t.y) / half) * (half - PATH_HALF)),
    survives: t.survives,
    size: t.size,
    inTransect: true,
    kind: Math.floor(hash(i * 2.3 + 1) * LIVE_KINDS.length),
    rot: hash(i * 4.7 + 2) * Math.PI * 2,
    seed: hash(i * 8.9 + 3),
  }));
  const { inner, outer, startX, endX, perM2 } = FOREST_BAND;
  const n = Math.round((endX - startX) * (outer - inner) * 2 * perM2);
  const around: ForestTree[] = Array.from({ length: n }, (_, k) => {
    const i = k + 1000;
    const side = hash(i * 1.9) < 0.5 ? -1 : 1;
    return {
      x: startX + ((k + hash(i * 3.7)) / n) * (endX - startX),
      z: side * (inner + hash(i * 5.3) * (outer - inner)),
      survives: survivesFor(hash(i * 6.1)),
      size: 0.3 + hash(i * 7.7) * 0.7,
      inTransect: false,
      kind: Math.floor(hash(i * 2.3) * LIVE_KINDS.length),
      rot: hash(i * 4.7) * Math.PI * 2,
      seed: hash(i * 8.9),
    };
  });
  return [...inside, ...around];
}

/** Pohon muda di bawah tajuk (diameter < 10 cm, jadi tidak dihitung peneliti). */
export type YoungTree = { x: number; z: number; size: number; kind: number; rot: number; survives: Fires };

/** Kerapatan pohon muda (ilustratif) dan lebar lorong yang dibiarkan kosong. */
export const UNDERSTORY = { perM2: 0.028, minZ: 1.4, maxZ: 16, startX: -30, endX: 440 } as const;

/**
 * Lapisan pohon muda yang mengisi ruang di bawah tajuk. Seperti pohon besar,
 * bagian yang selamat mengikuti persentase sumber; yang mati habis terbakar
 * (terlalu kecil untuk tersisa sebagai batang).
 */
export function understoryTrees(): YoungTree[] {
  const { perM2, minZ, maxZ, startX, endX } = UNDERSTORY;
  const n = Math.round((endX - startX) * (maxZ - minZ) * 2 * perM2);
  return Array.from({ length: n }, (_, k) => {
    const i = k + 5000;
    const side = hash(i * 1.3) < 0.5 ? -1 : 1;
    return {
      x: startX + ((k + hash(i * 2.1)) / n) * (endX - startX),
      z: side * (minZ + hash(i * 3.3) * (maxZ - minZ)),
      size: hash(i * 4.9),
      kind: Math.floor(hash(i * 6.7) * LIVE_KINDS.length),
      rot: hash(i * 7.3) * Math.PI * 2,
      survives: survivesFor(hash(i * 8.1)),
    };
  });
}

export type TreeLook = "alive" | "snag" | "log" | "gone";

/**
 * Rupa pohon sesudah sejumlah kebakaran. Pohon yang mati berdiri sebagai
 * batang hangus; makin sering terbakar, makin banyak yang sudah tumbang atau
 * habis menjadi arang (ilustratif; sumber hanya menghitung pohon hidup).
 */
export function treeLook(t: ForestTree, fires: Fires): TreeLook {
  if (t.survives >= fires) return "alive";
  const stand = fires === 1 ? 0.85 : fires === 2 ? 0.5 : 0.18;
  if (t.seed < stand) return "snag";
  const lie = fires === 3 ? 0.55 : 0.9;
  return t.seed < stand + (1 - stand) * lie ? "log" : "gone";
}

/** Bagian kanopi yang masih menutup langit (0–1), untuk cahaya dan kabut. */
export function canopyCover(fires: Fires): number {
  return remainingShare(fires);
}

/** Ukuran sel tutupan tanah (m). */
export const COVER_CELL = 1.25;

export type CoverItem = { x: number; z: number; kind: "fern" | "grass" | "seedling"; scale: number; rot: number };

/**
 * Tutupan tanah di jendela [x0, x1] × |z| ≤ zMax. Tiap sel punya bilangan
 * tetap, jadi tanaman tidak berpindah saat pembaca berjalan atau saat
 * tutupan bertambah (yang baru muncul, yang lama tetap di tempatnya).
 * `seedlingsPerM2` digambar diperkecil (×0,06) supaya tetap terbaca.
 */
export function coverItems(
  x0: number,
  x1: number,
  zMax: number,
  fern: number,
  fires: Fires,
  seedlingsPerM2: number,
): CoverItem[] {
  const out: CoverItem[] = [];
  const grassShare = fires >= 3 ? 0.45 : fires === 2 ? 0.25 : 0.08;
  const seedP = Math.min(0.9, seedlingsPerM2 * 0.06 * COVER_CELL * COVER_CELL);
  const i0 = Math.floor(x0 / COVER_CELL);
  const i1 = Math.ceil(x1 / COVER_CELL);
  const j1 = Math.ceil(zMax / COVER_CELL);
  for (let i = i0; i <= i1; i++) {
    for (let j = -j1; j <= j1; j++) {
      const h = hash(i * 12.9898 + j * 78.233);
      const x = (i + hash(i * 3.1 + j * 7.7)) * COVER_CELL;
      const z = (j + hash(i * 5.9 + j * 2.3) - 0.5) * COVER_CELL;
      // Jalan setapak di tengah jalur sedikit lebih terbuka.
      const onPath = Math.abs(z) < 0.6;
      const rot = hash(i * 9.1 + j * 4.4) * Math.PI * 2;
      if (h < fern * (onPath ? 0.35 : 1)) {
        const grass = hash(i * 1.7 + j * 6.3) < grassShare;
        out.push({ x, z, kind: grass ? "grass" : "fern", scale: 0.7 + hash(i * 2.9 + j) * 0.6, rot });
      } else if (hash(i * 4.2 + j * 9.7) < seedP) {
        out.push({ x, z, kind: "seedling", scale: 0.6 + hash(i * 6.6 + j) * 0.8, rot });
      }
    }
  }
  return out;
}

/** Patok jarak di sepanjang pita ukur (m). */
export const STAKES = Array.from({ length: TRANSECT.lengthM / 20 + 1 }, (_, i) => i * 20);
