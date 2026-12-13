import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

// Alat bantu menyusun benda prosedural (pohon, rumah, karung, dan lainnya)
// dari bentuk dasar. Setiap potongan diberi warna titik (`color`) lalu
// digabung menjadi satu geometri per bahan, sehingga satu benda hanya perlu
// satu atau dua panggilan gambar, dan bisa di-instance ratusan kali.
//
// Tidak ada berkas model atau gambar yang diunduh: semuanya dihitung di sini.

export type Rand = () => number;

/** Bilangan acak semu yang dapat diulang: benih sama, bentuk sama. */
export function rng(seed: number): Rand {
  let s = seed | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Bilangan acak di antara a dan b. */
export const between = (r: Rand, a: number, b: number) => a + (b - a) * r();

/**
 * Siapkan potongan agar bisa digabung: buang indeks, pastikan ada normal dan
 * uv, lalu beri satu warna (dengan sedikit selisih acak bila `jitter` > 0).
 */
export function paint(geom: THREE.BufferGeometry, color: THREE.ColorRepresentation, r?: Rand, jitter = 0): THREE.BufferGeometry {
  const g = geom.index ? geom.toNonIndexed() : geom;
  if (g !== geom) geom.dispose();
  if (!g.getAttribute("normal")) g.computeVertexNormals();
  if (!g.getAttribute("uv")) g.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(g.getAttribute("position").count * 2), 2));
  const base = new THREE.Color(color);
  if (r && jitter > 0) {
    const k = 1 + (r() - 0.5) * 2 * jitter;
    base.multiplyScalar(k);
  }
  const n = g.getAttribute("position").count;
  const col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) col.set([base.r, base.g, base.b], i * 3);
  g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  return g;
}

/** Gabungkan potongan bercat; kembalikan geometri kosong bila tidak ada potongan. */
export function merge(parts: THREE.BufferGeometry[]): THREE.BufferGeometry {
  if (parts.length === 0) return new THREE.BufferGeometry();
  const out = mergeGeometries(parts, false);
  for (const p of parts) p.dispose();
  out.computeBoundingSphere();
  out.computeBoundingBox();
  return out;
}

const UP = new THREE.Vector3(0, 1, 0);

/**
 * Batang lurus dari `a` ke `b` (silinder meruncing), untuk batang, dahan,
 * ranting, tiang, dan pipa.
 */
export function rod(a: THREE.Vector3, b: THREE.Vector3, rA: number, rB: number, radial = 6, open = true): THREE.BufferGeometry {
  const dir = new THREE.Vector3().subVectors(b, a);
  const len = Math.max(1e-4, dir.length());
  const g = new THREE.CylinderGeometry(rB, rA, len, radial, 1, open);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, dir.normalize()));
  g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
  return g;
}

/** Batang melengkung lewat beberapa titik, jari-jari meruncing dari r0 ke r1. */
export function bentRod(points: THREE.Vector3[], r0: number, r1: number, color: THREE.ColorRepresentation, r: Rand, radial = 6): THREE.BufferGeometry[] {
  const out: THREE.BufferGeometry[] = [];
  for (let i = 0; i < points.length - 1; i++) {
    const ra = THREE.MathUtils.lerp(r0, r1, i / (points.length - 1));
    const rb = THREE.MathUtils.lerp(r0, r1, (i + 1) / (points.length - 1));
    // Sambungan ditutup sedikit lebih panjang agar tidak berlubang di tikungan.
    const a = points[i];
    const b = points[i + 1].clone().addScaledVector(new THREE.Vector3().subVectors(points[i + 1], a).normalize(), rb * 0.6);
    out.push(paint(rod(a, b, ra, rb, radial), color, r, 0.06));
  }
  return out;
}

/**
 * Kotak dengan pusat di `at`, ukuran `size`, dan putaran Y `yaw`. Dipakai
 * untuk papan, bilah, tiang persegi, dan bingkai jendela.
 */
export function box(at: THREE.Vector3, size: THREE.Vector3, yaw = 0, pitch = 0, roll = 0): THREE.BufferGeometry {
  const g = new THREE.BoxGeometry(size.x, size.y, size.z);
  g.rotateZ(roll);
  g.rotateX(pitch);
  g.rotateY(yaw);
  g.translate(at.x, at.y, at.z);
  return g;
}

/**
 * Satu helai daun: belah ketupat lancip, sedikit melengkung, dengan normal
 * menghadap keluar dari pusat tajuk `center` sehingga tajuk diterangi utuh
 * seperti gumpal rimbun (bukan belang gelap-terang tiap helai).
 */
export function leafCard(at: THREE.Vector3, length: number, width: number, center: THREE.Vector3, r: Rand, color: THREE.Color, droop = 0.4): THREE.BufferGeometry {
  const yaw = r() * Math.PI * 2;
  const pitch = between(r, -droop, droop) - 0.25;
  const roll = between(r, -0.6, 0.6);
  // Empat titik: pangkal, dua sisi, ujung; ujung sedikit melengkung ke bawah.
  const p = [
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(-width / 2, 0.02 * length, length * 0.45),
    new THREE.Vector3(width / 2, 0.02 * length, length * 0.45),
    new THREE.Vector3(0, -0.12 * length, length),
  ];
  const e = new THREE.Euler(pitch, yaw, roll);
  for (const v of p) v.applyEuler(e).add(at);
  const pos = new Float32Array([...p[0].toArray(), ...p[1].toArray(), ...p[2].toArray(), ...p[1].toArray(), ...p[3].toArray(), ...p[2].toArray()]);
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  const nor = new Float32Array(18);
  const n = new THREE.Vector3().subVectors(at, center).normalize();
  if (!Number.isFinite(n.x)) n.set(0, 1, 0);
  n.y += 0.35;
  n.normalize();
  for (let i = 0; i < 6; i++) nor.set(n.toArray(), i * 3);
  g.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
  g.setAttribute("uv", new THREE.BufferAttribute(new Float32Array([0.5, 0, 0, 0.45, 1, 0.45, 0, 0.45, 0.5, 1, 1, 0.45]), 2));
  // Pangkal sedikit lebih gelap dari ujung: helai terbaca sebagai daun.
  const col = new Float32Array(18);
  const dark = color.clone().multiplyScalar(0.72);
  [dark, color, color, color, color.clone().multiplyScalar(1.12), color].forEach((c, i) => col.set([c.r, c.g, c.b], i * 3));
  g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  return g;
}

/** Warna dari palet dengan selisih acak kecil, agar daun tidak seragam. */
export function pick(r: Rand, palette: readonly string[], jitter = 0.12): THREE.Color {
  const c = new THREE.Color(palette[Math.floor(r() * palette.length)]);
  return c.multiplyScalar(1 + (r() - 0.5) * 2 * jitter);
}

/** Gumpal daun: `count` helai tersebar di dalam elips bertitik pusat `center`. */
export function leafCluster(center: THREE.Vector3, radius: THREE.Vector3, count: number, size: number, r: Rand, palette: readonly string[]): THREE.BufferGeometry[] {
  const out: THREE.BufferGeometry[] = [];
  for (let i = 0; i < count; i++) {
    // Lebih banyak helai di kulit gumpal daripada di dalamnya.
    const u = r() * Math.PI * 2;
    const v = Math.acos(between(r, -0.75, 1));
    const k = Math.cbrt(between(r, 0.35, 1));
    const at = new THREE.Vector3(Math.sin(v) * Math.cos(u) * radius.x * k, Math.cos(v) * radius.y * k, Math.sin(v) * Math.sin(u) * radius.z * k).add(center);
    out.push(leafCard(at, size * between(r, 0.75, 1.25), size * between(r, 0.35, 0.5), center, r, pick(r, palette)));
  }
  return out;
}
