import * as THREE from "three";
import { BASE_Y, BLOCK_LENGTH, CANAL_BED_Y, CANAL_WIDTH, LAND_DEPTH } from "./longSection";

// Sudut membulat untuk bongkahan Modul Membasahi Kembali.
//
// Bidang-bidang bongkahan (dinding tanah, kedua ujung, tanah di bawah kanal,
// dan permukaan) tetap dibuat datar seperti semula, lengkap dengan data muka
// air yang dibacanya. Sesudah itu tiap titiknya digeser dengan cara "kotak
// membulat": titik dipetakan ke kotak dalam yang mengecil sejauh ROUND_R, lalu
// didorong kembali keluar sejauh ROUND_R ke arah titik semula. Di tengah
// bidang titik tidak berpindah; di dekat rusuk ia berpindah ke lengkung,
// sehingga semua rusuk dan pojok membulat tanpa celah antarbidang.
//
// Bongkahan ini bukan satu kotak: di depan dinding tanah ada kanal, dan di
// bawah kanal ada tanah dasar. Bagian di bawah dasar kanal dipetakan ke kotak
// yang mencakup tanah dasar itu, sehingga tanah dasar dan ujung lahan di
// atasnya tetap menyambung.

/** Jari-jari lengkung rusuk (satuan adegan). */
export const ROUND_R = 1.4;

const L = BLOCK_LENGTH / 2;

type Box = { min: THREE.Vector3; max: THREE.Vector3 };

/** Lahan di atas dasar kanal: dinding tanah di depan (z = 0). */
const LAND: Box = { min: new THREE.Vector3(-L, BASE_Y, -LAND_DEPTH), max: new THREE.Vector3(L, 0, 0) };
/** Di bawah dasar kanal: lahan ditambah tanah dasar sampai tepi depan kanal. */
const LOWER: Box = { min: new THREE.Vector3(-L, BASE_Y, -LAND_DEPTH), max: new THREE.Vector3(L, 0, CANAL_WIDTH) };

const q = new THREE.Vector3();
const d = new THREE.Vector3();

/** Geser satu titik permukaan bongkahan ke bentuk yang bersudut membulat. */
export function roundPoint(p: THREE.Vector3, r = ROUND_R): THREE.Vector3 {
  const box = p.y > CANAL_BED_Y + 1e-4 ? LAND : LOWER;
  q.set(
    THREE.MathUtils.clamp(p.x, box.min.x + r, box.max.x - r),
    THREE.MathUtils.clamp(p.y, box.min.y + r, box.max.y - r),
    THREE.MathUtils.clamp(p.z, box.min.z + r, box.max.z - r),
  );
  d.subVectors(p, q);
  const len = d.length();
  // Titik di dalam kotak dalam (dinding yang tertutup kanal atau tanah dasar)
  // dan titik di tengah bidang tidak berpindah.
  if (len < 1e-6 || Math.abs(len - r) < 1e-6) return p;
  return p.copy(q).addScaledVector(d, r / len);
}

/**
 * Rapatkan pembagian ke kedua ujung (0 dan 1), supaya lengkung di rusuk
 * tergambar dengan cukup titik tanpa memperbanyak titik di tengah bidang.
 */
export function edgeWarp(t: number, strength = 0.85): number {
  return t - (strength * Math.sin(2 * Math.PI * t)) / (2 * Math.PI);
}

/** Bulatkan semua titik sebuah geometri, lalu hitung ulang normalnya. */
export function roundGeometry(geom: THREE.BufferGeometry, r = ROUND_R): void {
  const pos = geom.attributes.position as THREE.BufferAttribute;
  const p = new THREE.Vector3();
  for (let k = 0; k < pos.count; k++) {
    p.fromBufferAttribute(pos, k);
    roundPoint(p, r);
    pos.setXYZ(k, p.x, p.y, p.z);
  }
  pos.needsUpdate = true;
  geom.computeVertexNormals();
  geom.computeBoundingSphere();
}
