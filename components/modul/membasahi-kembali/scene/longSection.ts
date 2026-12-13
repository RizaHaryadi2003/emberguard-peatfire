import * as THREE from "three";
import { WATER_LIMIT_M as WATER_LIMIT, waterDepthAt } from "@/lib/model/drainage";
import { PROFILE_DEPTH } from "@/lib/model/peat";
import { CANAL_DEPTH_M, MAP_HALF_WIDTH_M, MAP_LENGTH_M, WEIR_REACH_M } from "@/lib/model/rewet";

// Penampang memanjang Modul Membasahi Kembali.
//
// Modul Kanal memotong lahan tegak lurus kanal: dari sana terlihat seberapa
// jauh kanal menarik air ke samping. Modul ini bertanya hal lain, yaitu
// seberapa jauh satu sekat menahan air di sepanjang kanal. Jawabannya hanya
// terlihat bila kanalnya dipandang memanjang. Jadi bongkahan di sini
// membentang 2 km sepanjang kanal (sama dengan peta), kanalnya berada di
// depan, dan dinding tanah di belakang kanal adalah bidang potong tempat
// garis biru muka air digambar, persis seperti dinding tanah di Modul Kanal.
//
// Bahan tanahnya (lapisan, garis biru muka air, garis batas 40 cm, warna
// rawan) memakai bahan bidang potong Modul Kanal apa adanya. Yang dibuat di
// sini hanya bentuk bongkahannya dan data muka air yang dibacanya.

/** Satuan adegan per meter di bidang datar (sepanjang kanal dan ke dalam lahan). PENYAJIAN. */
export const PLAN_SCALE = 0.06;

/**
 * Satuan adegan per meter kedalaman. PENYAJIAN: tegaknya dibesarkan, seperti
 * semua diagram hidrologi gambut. Tanpa itu kanal sedalam 2 m pada bongkahan
 * sepanjang 2 km hanya setipis garis. Angka kedalaman ditulis pada gambarnya.
 */
export const DEPTH_SCALE = 8;

/** Panjang bongkahan sepanjang kanal (satuan adegan). */
export const BLOCK_LENGTH = MAP_LENGTH_M * PLAN_SCALE;

/** Jarak ke dalam lahan yang diperlihatkan (m): setengah lebar peta. */
export const LAND_DEPTH_M = MAP_HALF_WIDTH_M;

/** Dalamnya bongkahan ke belakang (satuan adegan). */
export const LAND_DEPTH = LAND_DEPTH_M * PLAN_SCALE;

/** Lebar kanal di gambar (satuan adegan). PENYAJIAN: dilebarkan agar air dan sekat terbaca. */
export const CANAL_WIDTH = 5;

/** Kedalaman dasar bongkahan (m): profil gambut ditambah alas tanah mineral. */
export const BASE_DEPTH_M = PROFILE_DEPTH + 0.8;

/** Ketinggian dasar bongkahan (satuan adegan; permukaan = 0). */
export const BASE_Y = -BASE_DEPTH_M * DEPTH_SCALE;

/** Ketinggian dasar kanal (satuan adegan). */
export const CANAL_BED_Y = -CANAL_DEPTH_M * DEPTH_SCALE;

/**
 * Lebar peralihan di tepi jangkauan sekat (m). PENYAJIAN.
 *
 * Model rewet.ts menganggap jangkauan sekat berbatas tajam: di dalam 400 m
 * pulih, di luarnya tidak. Pada gambar, batas setajam itu tampak seperti
 * anak tangga di dinding tanah. Di gambar 3D batasnya dilunakkan 60 m ke
 * dalam dan ke luar, sehingga garis muka air tampak turun perlahan menjauhi
 * sekat. Angka di panel dan peta tetap memakai model aslinya.
 */
export const REACH_SOFTEN_M = 60;

/** Letak x adegan dari jarak sepanjang kanal (m). */
export function xOfMeters(m: number): number {
  return m * PLAN_SCALE - BLOCK_LENGTH / 2;
}

/** Letak z adegan dari jarak ke dalam lahan (m, tanda diabaikan). */
export function zOfMeters(fromCanalM: number): number {
  return -Math.abs(fromCanalM) * PLAN_SCALE;
}

function smoothstep(a: number, b: number, v: number): number {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

/**
 * Muka air yang digambar di titik (x, y) peta (m di bawah permukaan).
 *
 * Sama dengan `waterDepthAtPoint` di lib/model/rewet.ts, kecuali tepi
 * jangkauan sekat yang dilunakkan (lihat REACH_SOFTEN_M).
 */
export function drawnWaterDepth(x: number, y: number, weirs: readonly number[], condition: number): number {
  let restore = 0;
  for (const w of weirs) {
    const d = Math.hypot(x - w, y);
    const k = 1 - smoothstep(WEIR_REACH_M - REACH_SOFTEN_M, WEIR_REACH_M + REACH_SOFTEN_M, d);
    restore = Math.max(restore, condition * k);
  }
  return waterDepthAt(Math.abs(y), CANAL_DEPTH_M * (1 - restore));
}

/**
 * Isi tekstur keadaan untuk bahan bidang potong Modul Kanal: R = penurunan
 * permukaan (selalu nol di sini), G = kedalaman muka air sebagai bagian dari
 * profil, B = melewati batas 40 cm. `depthAt(u)` memberi muka air (m) di
 * sepanjang bidang, u dari 0 sampai 1.
 */
export function writeField(target: Uint8Array, depthAt: (u: number) => number): void {
  const n = target.length / 4;
  for (let i = 0; i < n; i++) {
    const depth = depthAt(i / (n - 1));
    const o = i * 4;
    target[o] = 0;
    target[o + 1] = Math.round(Math.min(1, depth / PROFILE_DEPTH) * 255);
    target[o + 2] = depth > WATER_LIMIT ? 255 : 0;
    target[o + 3] = 255;
  }
}

/**
 * Bidang potong datar untuk bahan tanah Modul Kanal.
 *
 * `corner(u, v)` memberi letak titik pada pecahan u (mendatar) dan v (0 di
 * atas, 1 di bawah). Atribut `aDepth` (m di bawah permukaan) dan `aField`
 * (letak pada tekstur keadaan) diisi di sini, sama seperti bidang potong
 * Modul Kanal.
 */
export function createFace(
  cols: number,
  rows: number,
  at: (u: number, v: number) => THREE.Vector3,
  normal: THREE.Vector3,
): THREE.BufferGeometry {
  const total = (cols + 1) * (rows + 1);
  const pos = new Float32Array(total * 3);
  const nor = new Float32Array(total * 3);
  const uv = new Float32Array(total * 2);
  const depth = new Float32Array(total);
  const field = new Float32Array(total);
  for (let j = 0; j <= rows; j++) {
    for (let i = 0; i <= cols; i++) {
      const k = j * (cols + 1) + i;
      const u = i / cols;
      const p = at(u, j / rows);
      pos.set([p.x, p.y, p.z], k * 3);
      nor.set([normal.x, normal.y, normal.z], k * 3);
      // Tekstur diulang tiap 1,8 satuan, kira-kira serapat di Modul Kanal.
      const along = Math.abs(normal.x) > 0.5 ? p.z : p.x;
      uv.set([along / 1.8, p.y / 1.8], k * 2);
      depth[k] = -p.y / DEPTH_SCALE;
      field[k] = u;
    }
  }
  const idx: number[] = [];
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const a = j * (cols + 1) + i;
      idx.push(a, a + cols + 1, a + 1, a + 1, a + cols + 1, a + cols + 2);
    }
  }
  const geom = new THREE.BufferGeometry();
  geom.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geom.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
  geom.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  geom.setAttribute("aDepth", new THREE.BufferAttribute(depth, 1));
  geom.setAttribute("aField", new THREE.BufferAttribute(field, 1));
  geom.setIndex(idx);
  geom.computeBoundingSphere();
  return geom;
}

/** Kisi permukaan lahan: x sepanjang kanal, z ke belakang. */
export const SURFACE_COLS = 100;
export const SURFACE_ROWS = 30;

/** Letak (m) tiap titik kisi permukaan, untuk menghitung warnanya. */
export function surfacePoints(): { x: number; y: number }[] {
  const out: { x: number; y: number }[] = [];
  for (let j = 0; j <= SURFACE_ROWS; j++) {
    for (let i = 0; i <= SURFACE_COLS; i++) {
      out.push({ x: (i / SURFACE_COLS) * MAP_LENGTH_M, y: (j / SURFACE_ROWS) * LAND_DEPTH_M });
    }
  }
  return out;
}

export function createSurface(): THREE.BufferGeometry {
  const geom = new THREE.PlaneGeometry(BLOCK_LENGTH, LAND_DEPTH, SURFACE_COLS, SURFACE_ROWS);
  // Bidang datar menghadap atas; baris pertama di tepi kanal (z = 0).
  geom.rotateX(-Math.PI / 2);
  geom.translate(0, 0, -LAND_DEPTH / 2);
  const pos = geom.attributes.position as THREE.BufferAttribute;
  // PlaneGeometry menyusun baris dari belakang ke depan setelah diputar;
  // urutannya disamakan dengan `surfacePoints` (depan dulu) lewat z.
  const uv = geom.attributes.uv as THREE.BufferAttribute;
  for (let k = 0; k < pos.count; k++) uv.setXY(k, pos.getX(k) / 3, pos.getZ(k) / 3);
  geom.setAttribute("color", new THREE.BufferAttribute(new Float32Array(pos.count * 3), 3));
  return geom;
}

/** Indeks titik `surfacePoints` untuk titik ke-k pada `createSurface`. */
export function surfaceIndex(geom: THREE.BufferGeometry, k: number): number {
  const pos = geom.attributes.position as THREE.BufferAttribute;
  const i = Math.round(((pos.getX(k) + BLOCK_LENGTH / 2) / BLOCK_LENGTH) * SURFACE_COLS);
  const j = Math.round((-pos.getZ(k) / LAND_DEPTH) * SURFACE_ROWS);
  return j * (SURFACE_COLS + 1) + i;
}

/** Seberapa basah tampak permukaan (0 kering, 1 basah) pada muka air `depthM`. */
export function wetness(depthM: number): number {
  return 1 - smoothstep(WATER_LIMIT - 0.12, WATER_LIMIT + 0.12, depthM);
}
