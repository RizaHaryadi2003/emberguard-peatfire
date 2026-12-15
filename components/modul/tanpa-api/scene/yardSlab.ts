import * as THREE from "three";
import { BASE_Y, BLOCK_D, BLOCK_W, DEPTH_SCALE } from "./yardBlock";

// Bentuk bongkahan halaman Modul Tanpa Api: sebidang tanah yang digali,
// bukan kotak bersudut siku.
//
// Tapaknya persegi panjang bersudut membulat. Dindingnya melengkung ke dalam
// di bahu atas dan di dasar, dan berelief landai seperti tanah yang dikeruk.
// Reliefnya hanya masuk ke dalam (tidak pernah menonjol keluar dari bidang
// z = 0 dan x = W), supaya tempelan di bidang potong depan — bara dan label
// kedalaman — tetap berada di depan dinding.
//
// Dinding dibagi per lapisan seperti Modul Bara (fibrik, hemik) dan per keadaan
// air (kering di atas muka air, basah di bawahnya), masing-masing dengan
// teksturnya sendiri.

const W = BLOCK_W / 2;

/** Satuan adegan per meter di bidang datar (lihat PLAN_SCALE). */
const UNITS_PER_M = BLOCK_W / 12;

/** Jari-jari sudut tapak (satuan adegan). */
export const CORNER_R = 1.6;
/** Bahu atas: seberapa jauh dinding masuk di permukaan, dan setinggi apa lengkungnya. */
export const SHOULDER_IN = 0.38;
const SHOULDER_H = 0.9;
/** Lengkung dasar. */
const BASE_IN = 0.9;
const BASE_H = 1.1;

/** Berapa kali tekstur diulang per meter (sama dengan Modul Bara). */
const UV_PER_METER = 0.75;

/** Titik keliling tapak pada jarak busur `s`, beserta normal keluarnya. */
export type Rim = { x: number; z: number; nx: number; nz: number };

const STRAIGHT_X = BLOCK_W - 2 * CORNER_R;
const STRAIGHT_Z = BLOCK_D - 2 * CORNER_R;
const ARC = (Math.PI / 2) * CORNER_R;
/** Panjang keliling tapak. */
export const PERIMETER = 2 * STRAIGHT_X + 2 * STRAIGHT_Z + 4 * ARC;

/**
 * Titik keliling, mulai dari ujung kiri tepi depan lalu berputar ke kanan:
 * tepi depan, sudut kanan depan, tepi kanan, sudut kanan belakang, tepi
 * belakang, sudut kiri belakang, tepi kiri, sudut kiri depan.
 */
export function rimAt(s: number): Rim {
  let r = ((s % PERIMETER) + PERIMETER) % PERIMETER;
  const corner = (cx: number, cz: number, from: number, t: number): Rim => {
    const a = from - t / CORNER_R;
    const nx = Math.cos(a);
    const nz = Math.sin(a);
    return { x: cx + nx * CORNER_R, z: cz + nz * CORNER_R, nx, nz };
  };
  if (r < STRAIGHT_X) return { x: -W + CORNER_R + r, z: 0, nx: 0, nz: 1 };
  r -= STRAIGHT_X;
  if (r < ARC) return corner(W - CORNER_R, -CORNER_R, Math.PI / 2, r);
  r -= ARC;
  if (r < STRAIGHT_Z) return { x: W, z: -CORNER_R - r, nx: 1, nz: 0 };
  r -= STRAIGHT_Z;
  if (r < ARC) return corner(W - CORNER_R, -BLOCK_D + CORNER_R, 0, r);
  r -= ARC;
  if (r < STRAIGHT_X) return { x: W - CORNER_R - r, z: -BLOCK_D, nx: 0, nz: -1 };
  r -= STRAIGHT_X;
  if (r < ARC) return corner(-W + CORNER_R, -BLOCK_D + CORNER_R, -Math.PI / 2, r);
  r -= ARC;
  if (r < STRAIGHT_Z) return { x: -W, z: -BLOCK_D + CORNER_R + r, nx: -1, nz: 0 };
  r -= STRAIGHT_Z;
  return corner(-W + CORNER_R, -CORNER_R, Math.PI, Math.min(r, ARC));
}

/**
 * Seberapa jauh dinding masuk dari garis tapak (satuan adegan, ≥ 0) pada
 * jarak busur `s` dan ketinggian `y`: bahu atas yang membulat, dasar yang
 * membulat, dan relief landai di antaranya.
 */
export function wallInset(s: number, y: number): number {
  const fromTop = Math.max(0, 1 + y / SHOULDER_H);
  const shoulder = SHOULDER_IN * (1 - Math.sqrt(Math.max(0, 1 - fromTop * fromTop)));
  const fromBase = Math.max(0, 1 - (y - BASE_Y) / BASE_H);
  const base = BASE_IN * (1 - Math.sqrt(Math.max(0, 1 - fromBase * fromBase)));
  // Relief meluruh ke nol di permukaan, supaya tepi atas dinding tepat
  // bertemu tepi lembar permukaan.
  const fade = Math.min(1, -y / SHOULDER_H);
  const relief =
    0.11 * (0.5 + 0.5 * Math.sin(s * 0.55 + y * 0.5) * Math.cos(s * 0.23 - y * 0.37)) +
    0.05 * (0.5 + 0.5 * Math.sin(s * 1.7 - y * 1.3 + 0.8));
  return shoulder + base + relief * fade;
}

/** Simpangan batas antarlapisan (satuan adegan) di sepanjang keliling: tidak lurus seperti garis penggaris. */
export function boundaryWave(s: number, depthM: number): number {
  return 0.28 * Math.sin(s * 0.27 + depthM * 3.1) + 0.12 * Math.sin(s * 0.71 - depthM * 1.7);
}

/**
 * Satu irisan dinding antara dua kedalaman (m). `wavyTop`/`wavyBottom`
 * menentukan apakah tepinya ikut bergelombang (batas lapisan) atau lurus
 * (muka air yang selalu mendatar, permukaan, dan dasar).
 */
export function createWallSlice(
  fromM: number,
  toM: number,
  opts: { wavyTop: boolean; wavyBottom: boolean; cols?: number; rows?: number },
): THREE.BufferGeometry {
  const cols = opts.cols ?? 320;
  const rows = opts.rows ?? 10;
  const total = (cols + 1) * (rows + 1);
  const pos = new Float32Array(total * 3);
  const uv = new Float32Array(total * 2);
  const color = new Float32Array(total * 3);
  for (let i = 0; i <= cols; i++) {
    const s = (i / cols) * PERIMETER;
    const rim = rimAt(s);
    const yTop = fromM <= 0 ? 0 : -fromM * DEPTH_SCALE + (opts.wavyTop ? boundaryWave(s, fromM) : 0);
    const yBot = Math.max(BASE_Y, -toM * DEPTH_SCALE + (opts.wavyBottom ? boundaryWave(s, toM) : 0));
    for (let j = 0; j <= rows; j++) {
      const y = yTop + ((yBot - yTop) * j) / rows;
      const inset = wallInset(s, y);
      const k = j * (cols + 1) + i;
      pos[k * 3] = rim.x - rim.nx * inset;
      pos[k * 3 + 1] = y;
      pos[k * 3 + 2] = rim.z - rim.nz * inset;
      uv[k * 2] = (s / UNITS_PER_M) * UV_PER_METER;
      uv[k * 2 + 1] = (y / UNITS_PER_M) * UV_PER_METER;
      // Sedikit lebih gelap ke bawah dan di lekukan, seperti cahaya yang
      // tidak sampai ke dalam relief.
      const shade = 1 - 0.22 * Math.min(1, -y / -BASE_Y) - 0.6 * Math.max(0, inset - SHOULDER_IN * 0.2) * 0.4;
      color[k * 3] = color[k * 3 + 1] = color[k * 3 + 2] = Math.max(0.55, shade);
    }
  }
  const idx: number[] = [];
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const a = j * (cols + 1) + i;
      // Urutan dipilih supaya muka menghadap keluar.
      idx.push(a, a + cols + 1, a + 1, a + 1, a + cols + 1, a + cols + 2);
    }
  }
  const geom = new THREE.BufferGeometry();
  geom.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geom.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  geom.setAttribute("color", new THREE.BufferAttribute(color, 3));
  geom.setIndex(idx);
  geom.computeVertexNormals();
  geom.computeBoundingSphere();
  return geom;
}

/** Pita garis (muka air, batas 40 cm) yang melingkari dinding sedikit di luarnya. */
export function createRimBand(depthM: number, halfHeight: number, cols = 320): THREE.BufferGeometry {
  const pos = new Float32Array((cols + 1) * 2 * 3);
  const y = -depthM * DEPTH_SCALE;
  for (let i = 0; i <= cols; i++) {
    const s = (i / cols) * PERIMETER;
    const rim = rimAt(s);
    const inset = wallInset(s, y) - 0.03;
    const x = rim.x - rim.nx * inset;
    const z = rim.z - rim.nz * inset;
    pos.set([x, y - halfHeight, z, x, y + halfHeight, z], i * 6);
  }
  const idx: number[] = [];
  for (let i = 0; i < cols; i++) {
    const a = i * 2;
    idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
  }
  const geom = new THREE.BufferGeometry();
  geom.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geom.setIndex(idx);
  geom.computeBoundingSphere();
  return geom;
}

/** Garis tapak yang sudah disisipkan sejauh `inset` (persegi panjang bersudut membulat). */
function insetShape(inset: number): THREE.Shape {
  const r = CORNER_R - inset;
  const x0 = -W + inset;
  const x1 = W - inset;
  const z0 = -BLOCK_D + inset;
  const z1 = -inset;
  // Bentuk dua dimensi (x, -z): setelah diputar ke bidang datar, y bentuk menjadi -z dunia.
  const shape = new THREE.Shape();
  shape.moveTo(x0 + r, -z1);
  shape.lineTo(x1 - r, -z1);
  shape.absarc(x1 - r, -z1 + r, r, -Math.PI / 2, 0, false);
  shape.lineTo(x1, -z0 - r);
  shape.absarc(x1 - r, -z0 - r, r, 0, Math.PI / 2, false);
  shape.lineTo(x0 + r, -z0);
  shape.absarc(x0 + r, -z0 - r, r, Math.PI / 2, Math.PI, false);
  shape.lineTo(x0, -z1 + r);
  shape.absarc(x0 + r, -z1 + r, r, Math.PI, Math.PI * 1.5, false);
  return shape;
}

/** Lembar permukaan: tepinya tepat bertemu tepi atas dinding (bahu). */
export function createTopSurface(): THREE.BufferGeometry {
  const geom = new THREE.ShapeGeometry(insetShape(SHOULDER_IN), 24);
  geom.rotateX(-Math.PI / 2);
  const pos = geom.attributes.position as THREE.BufferAttribute;
  const uv = geom.attributes.uv as THREE.BufferAttribute;
  for (let k = 0; k < pos.count; k++) uv.setXY(k, pos.getX(k) / 4, pos.getZ(k) / 4);
  geom.computeVertexNormals();
  return geom;
}

/** Tutup dasar (menghadap ke bawah). */
export function createBottomCap(): THREE.BufferGeometry {
  const geom = new THREE.ShapeGeometry(insetShape(BASE_IN), 12);
  // Diputar ke arah sebaliknya dari permukaan, jadi menghadap ke bawah; bentuknya
  // simetris muka-belakang, cukup digeser ke tapak.
  geom.rotateX(Math.PI / 2);
  geom.translate(0, BASE_Y, -BLOCK_D);
  geom.computeVertexNormals();
  return geom;
}
