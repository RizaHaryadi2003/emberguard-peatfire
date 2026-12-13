// Model Modul 11 — Membasahi Kembali: sekat kanal dan sumur bor, dilihat
// dari atas pada sepotong kanal sepanjang dua kilometer.
//
// Sumber tiap angka dicatat di docs/md/acuan-modul/acuan-modul-membasahi-kembali.md.
// Angka yang hanya penyajian (tidak bersumber) ditandai PENYAJIAN dan tidak
// pernah ditulis sebagai angka di layar.
//
// Muka air tanah tanpa sekat dibaca dari lib/model/drainage.ts (kalibrasi
// Modul Kanal), sehingga lahan yang "rawan" di sini sama artinya dengan di
// Modul Kanal: muka air lebih dalam dari batas 40 cm.

import { WATER_LIMIT_M, waterDepthAt } from "./drainage";

// ---------------------------------------------------------------------------
//  PETA
// ---------------------------------------------------------------------------

/** Panjang kanal yang digambar (m). PENYAJIAN: cukup untuk lima sekat. */
export const MAP_LENGTH_M = 2000;

/** Jarak terjauh dari kanal yang digambar, ke tiap sisi (m). PENYAJIAN. */
export const MAP_HALF_WIDTH_M = 600;

/**
 * Kedalaman kanal (m). PENYAJIAN, di dalam rentang penggeser Modul Kanal
 * (0–3 m). Pada kedalaman ini lahan rawan menurut drainage.ts menjangkau
 * ±700 m, lebih jauh dari jangkauan satu sekat, sehingga batas jangkauan
 * sekat terlihat di peta.
 */
export const CANAL_DEPTH_M = 2;

// ---------------------------------------------------------------------------
//  SEKAT KANAL
// ---------------------------------------------------------------------------

/**
 * Jangkauan satu sekat (m). Sekat kanal menaikkan muka air sampai sekitar
 * 400 m di kiri dan kanan kanal (Ritzema dkk., 2014, Kalampangan; lewat
 * acuan-modul-kanal.md), dan sekat hanya memengaruhi lahan beberapa ratus
 * meter dari letaknya (Salmayenti dkk., 2026). Bentuk lingkaran di peta adalah
 * penyederhanaan.
 */
export const WEIR_REACH_M = 400;

/**
 * Tempat sekat yang bisa dipasang pembaca, jarak sepanjang kanal (m).
 * PENYAJIAN: berjarak sama, cukup rapat sehingga dua sekat bertetangga
 * daerah basahnya saling bertumpuk, dan dua sekat yang berjauhan tidak.
 */
export const WEIR_SLOTS_M = [200, 600, 1000, 1400, 1800] as const;

/**
 * Umur sekat yang masih efektif tanpa perawatan (tahun). Hanya sekat berumur
 * sekitar satu tahun yang benar-benar menjaga gambut tetap basah
 * (Salmayenti dkk., 2026).
 */
export const WEIR_EFFECTIVE_YEARS = 1;

/**
 * Umur sekat yang tidak dirawat saat ia berhenti menahan air sama sekali
 * (tahun). PENYAJIAN: laju retak tidak bersumber dan tidak ditulis di layar
 * (keputusan A, 13 Desember 2026).
 */
export const WEIR_FAILED_YEARS = 3;

/** Batas atas penggeser waktu babak 02 (tahun). */
export const MAX_YEARS = WEIR_FAILED_YEARS;

/**
 * Keadaan sekat, 1 = utuh, 0 = jebol. Sekat yang dirawat tetap utuh; yang
 * dibiarkan utuh selama tahun pertamanya lalu retak sedikit demi sedikit.
 */
export function weirCondition(years: number, maintained: boolean): number {
  if (maintained || years <= WEIR_EFFECTIVE_YEARS) return 1;
  const t = (years - WEIR_EFFECTIVE_YEARS) / (WEIR_FAILED_YEARS - WEIR_EFFECTIVE_YEARS);
  return Math.max(0, 1 - t);
}

/** Muka air tanah tanpa sekat pada jarak `fromCanalM` dari kanal (m di bawah permukaan). */
export function drainedDepth(fromCanalM: number): number {
  return waterDepthAt(Math.abs(fromCanalM), CANAL_DEPTH_M);
}

/**
 * Muka air tanah di titik (x, y) peta (m di bawah permukaan).
 *
 * x diukur sepanjang kanal, y tegak lurus kanal. Di dalam jangkauan sekat,
 * sekat utuh mengembalikan muka air ke keadaan alami; sekat yang retak hanya
 * sebagian, mulai hilang dari tepi kanal. Bila beberapa sekat menjangkau
 * titik yang sama, yang terkuatlah yang berlaku.
 */
export function waterDepthAtPoint(x: number, y: number, weirs: readonly number[], condition: number): number {
  let restore = 0;
  for (const w of weirs) {
    if (Math.hypot(x - w, y) <= WEIR_REACH_M) restore = Math.max(restore, condition);
  }
  // Sekat yang bocor bekerja seperti kanal yang lebih dangkal: sekat utuh
  // menahan air sampai permukaan, sekat jebol tidak menahan apa pun. Jadi
  // lahan di dekat sekat bersikap seperti kanal sedalam (1 − keadaan) ×
  // kedalaman kanal, sama dengan cara Modul Kanal (lib/model/drainage.ts)
  // menghitung muka air. Akibatnya tepi kanal kering lebih dulu.
  return waterDepthAt(Math.abs(y), CANAL_DEPTH_M * (1 - restore));
}

/** Titik itu rawan terbakar: muka airnya lebih dalam dari batas 40 cm (PP 57/2016). */
export function atRisk(depthM: number): boolean {
  return depthM > WATER_LIMIT_M;
}

/** Kisi peta untuk menghitung bagian lahan yang basah. */
export const GRID_X = 80;
export const GRID_Y = 24;

/** Bagian peta (0–1) yang muka airnya tidak lebih dalam dari 40 cm. */
export function wetShare(weirs: readonly number[], condition: number): number {
  let wet = 0;
  for (let i = 0; i < GRID_X; i++) {
    const x = ((i + 0.5) / GRID_X) * MAP_LENGTH_M;
    for (let j = 0; j < GRID_Y; j++) {
      const y = ((j + 0.5) / GRID_Y) * 2 * MAP_HALF_WIDTH_M - MAP_HALF_WIDTH_M;
      if (!atRisk(waterDepthAtPoint(x, y, weirs, condition))) wet++;
    }
  }
  return wet / (GRID_X * GRID_Y);
}

/**
 * Ada dua sekat yang daerah basahnya saling bertumpuk. Sekat yang daerah
 * basahnya bertumpuk paling efektif mencegah kebakaran (Castro dkk., 2026),
 * dan sekat bekerja paling baik bila dibangun berkelompok (Salmayenti dkk.,
 * 2026).
 */
export function weirsOverlap(weirs: readonly number[]): boolean {
  for (let i = 0; i < weirs.length; i++) {
    for (let j = i + 1; j < weirs.length; j++) {
      if (Math.abs(weirs[i] - weirs[j]) < 2 * WEIR_REACH_M) return true;
    }
  }
  return false;
}

// ---------------------------------------------------------------------------
//  SUMUR BOR
// ---------------------------------------------------------------------------

/**
 * Jangkauan air dari satu sumur bor (m). PENYAJIAN: debit dan jangkauan
 * sumur bor belum terverifikasi (acuan §5), jadi tidak ditulis di layar.
 * Yang bersumber hanya bahwa sumur bor bekerja aktif: airnya dipompa untuk
 * membasahi lahan atau memadamkan api (Salmayenti dkk., 2026), dan dipakai
 * memadamkan kebakaran gambut di Sambas (NU Online, 2021).
 */
export const WELL_REACH_M = 220;

/** Titik bara di lahan yang jauh dari sekat (m). PENYAJIAN. */
export const EMBERS = [
  { x: 330, y: 480 },
  { x: 700, y: -500 },
  { x: 1650, y: 470 },
] as const;

/** Tempat sumur bor yang bisa dipilih (m). PENYAJIAN: tidak ada satu pun yang menjangkau semua bara. */
export const WELL_SLOTS = [
  { x: 480, y: 380 },
  { x: 850, y: -420 },
  { x: 1550, y: 330 },
] as const;

/** Bara ke-`i` terjangkau air sumur di `well`. */
export function wellReaches(well: { x: number; y: number }, ember: { x: number; y: number }): boolean {
  return Math.hypot(well.x - ember.x, well.y - ember.y) <= WELL_REACH_M;
}

/** Indeks bara yang padam bila sumur di `well` dipompa. */
export function embersQuenched(well: { x: number; y: number }): number[] {
  return EMBERS.flatMap((e, i) => (wellReaches(well, e) ? [i] : []));
}

// ---------------------------------------------------------------------------
//  LAHAN DIPULIHKAN DAN TIDAK
// ---------------------------------------------------------------------------

/**
 * Penurunan titik panas di lahan yang dipulihkan, dibanding lahan serupa yang
 * tidak: sampai 22% (Salmayenti dkk., 2026; 2015–2019, ±4.000 km²).
 * Angka 38% sengaja tidak dipakai (keputusan B, 13 Desember 2026).
 */
export const HOTSPOT_CUT = 0.22;

/**
 * Kepadatan titik panas di lahan pulihan masih sampai sepuluh kali hutan
 * gambut alami (Salmayenti dkk., 2026). Hanya untuk teks "Selengkapnya".
 */
export const RESTORED_VS_PRISTINE = 10;

/** Jumlah titik panas di peta lahan yang tidak dipulihkan. PENYAJIAN. */
export const HOTSPOTS_UNRESTORED = 50;

/** Jumlah titik panas di lahan yang dipulihkan: berkurang 22%, tidak nol. */
export function restoredHotspots(unrestored: number): number {
  return Math.round(unrestored * (1 - HOTSPOT_CUT));
}

/**
 * Letak titik panas, tetap dari kunjungan ke kunjungan (bilangan acak
 * berbenih). Lahan pulihan memakai sebagian dari titik yang sama, sehingga
 * pembaca membandingkan lanskap yang sama, bukan dua gambar acak.
 */
export function hotspotPositions(n: number, seed = 11): { x: number; y: number }[] {
  let s = seed >>> 0;
  const rand = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
  return Array.from({ length: n }, () => ({ x: rand(), y: rand() }));
}

/**
 * Titik panas kedua lahan dalam kemarau yang sama (m). Lahan yang tidak
 * dipulihkan memakai HOTSPOTS_UNRESTORED titik pertama; lahan pulihan memakai
 * sekat `weirs` yang dirawat, dan titiknya diambil dari bagian yang tetap
 * rawan: di situlah api masih muncul. Jumlahnya berkurang HOTSPOT_CUT.
 */
export function compareHotspots(weirs: readonly number[]): {
  unrestored: { x: number; y: number }[];
  restored: { x: number; y: number }[];
} {
  const candidates = hotspotPositions(400).map((p) => ({
    x: p.x * MAP_LENGTH_M,
    y: (p.y * 2 - 1) * MAP_HALF_WIDTH_M * 0.95,
  }));
  return {
    unrestored: candidates.slice(0, HOTSPOTS_UNRESTORED),
    restored: candidates
      .filter((c) => atRisk(waterDepthAtPoint(c.x, c.y, weirs, 1)))
      .slice(0, restoredHotspots(HOTSPOTS_UNRESTORED)),
  };
}
