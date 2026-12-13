import * as THREE from "three";
import { between, bentRod, leafCard, leafCluster, merge, paint, pick, rng, rod, type Rand } from "./geometry";

// Tumbuhan prosedural lahan gambut Kalimantan, bergaya penampang yang sama
// dengan Modul Anatomi dan Bara: bentuk dan warnanya mendekati aslinya, tetapi
// ringan. Setiap tumbuhan menghasilkan dua geometri, kayu dan daun, masing-
// masing berwarna per titik, dengan tinggi ±1 satuan. Pemakai menskalakannya
// lewat matriks instance, jadi satu ragam bisa ditanam ratusan kali.

export type PlantGeom = { wood: THREE.BufferGeometry; leaf: THREE.BufferGeometry };

/** Palet daun segar dan layu. Selisih kecil antarhelai membuat tajuk hidup. */
export const LEAF_GREEN = ["#3d6b2a", "#4a7a30", "#2f5a26", "#5d8536", "#41702e"] as const;
export const LEAF_DARK = ["#2c5224", "#355f28", "#26481f", "#3f6a2c"] as const;
export const LEAF_WILT = ["#8a6a35", "#a07a40", "#6e5430", "#93723a", "#7c5e2e"] as const;
export const LEAF_LITTER = ["#8a5a2a", "#a3702f", "#6e4a24", "#b58a3e", "#5c3c1e", "#c49a50"] as const;
const BARK = "#4a3826";
const BARK_LIGHT = "#6b543a";

/**
 * Pohon rawa gambut: batang ramping yang tinggi (jelutung, meranti rawa),
 * akar napas pendek di pangkal, beberapa dahan di sepertiga atas, dan tajuk
 * dari beberapa gumpal daun yang tidak sama besar. `wilt` 1 = pohon layu di
 * lahan kering: daun jarang dan cokelat, sebagian dahan gundul.
 */
export function createSwampTree(seed: number, wilt = 0, detail = 1): PlantGeom {
  const r = rng(seed);
  const wood: THREE.BufferGeometry[] = [];
  const leaf: THREE.BufferGeometry[] = [];
  const lean = new THREE.Vector3(between(r, -0.05, 0.05), 0, between(r, -0.05, 0.05));
  const trunkPts = [0, 0.3, 0.6, 0.82].map((h, i) => new THREE.Vector3(lean.x * h * 2 + (i ? between(r, -0.012, 0.012) : 0), h, lean.z * h * 2));
  wood.push(...bentRod(trunkPts, 0.035, 0.016, BARK, r, 7));
  // Akar napas/banir pendek di pangkal: ciri pohon rawa.
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + between(r, -0.3, 0.3);
    const out = new THREE.Vector3(Math.cos(a) * 0.075, -0.01, Math.sin(a) * 0.075);
    wood.push(paint(rod(out, new THREE.Vector3(Math.cos(a) * 0.01, 0.09, Math.sin(a) * 0.01), 0.01, 0.018, 5), BARK_LIGHT, r, 0.1));
  }
  // Dahan dan gumpal tajuk.
  const palette = wilt > 0.5 ? LEAF_WILT : LEAF_GREEN;
  const keep = wilt > 0.5 ? 0.3 : 1;
  const branches = 3 + Math.floor(r() * 3);
  const top = trunkPts[trunkPts.length - 1];
  const tips: { at: THREE.Vector3; size: number }[] = [{ at: top.clone().add(new THREE.Vector3(0, 0.06, 0)), size: between(r, 0.13, 0.17) }];
  for (let i = 0; i < branches; i++) {
    const h = between(r, 0.55, 0.8);
    const base = new THREE.Vector3(lean.x * h * 2, h, lean.z * h * 2);
    const a = (i / branches) * Math.PI * 2 + between(r, -0.4, 0.4);
    const len = between(r, 0.16, 0.28);
    const mid = base.clone().add(new THREE.Vector3(Math.cos(a) * len * 0.55, len * 0.45, Math.sin(a) * len * 0.55));
    const tip = base.clone().add(new THREE.Vector3(Math.cos(a) * len, len * 0.65, Math.sin(a) * len));
    wood.push(...bentRod([base, mid, tip], 0.012, 0.005, BARK, r, 5));
    tips.push({ at: tip, size: between(r, 0.09, 0.15) });
  }
  for (const t of tips) {
    if (r() > keep && t !== tips[0]) continue; // dahan gundul pada pohon layu
    const count = Math.round(34 * detail * keep * (t.size / 0.13));
    leaf.push(...leafCluster(t.at, new THREE.Vector3(t.size * 1.15, t.size * 0.7, t.size * 1.15), Math.max(5, count), 0.075, r, palette));
  }
  return { wood: merge(wood), leaf: merge(leaf) };
}

/**
 * Kelapa sawit: batang pendek kekar dengan bekas pelepah, dan mahkota pelepah
 * panjang yang melengkung, tiap pelepah dengan anak daun berpasangan.
 */
export function createOilPalm(seed: number, detail = 1): PlantGeom {
  const r = rng(seed);
  const wood: THREE.BufferGeometry[] = [];
  const leaf: THREE.BufferGeometry[] = [];
  const H = 0.55;
  wood.push(paint(rod(new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, H, 0), 0.07, 0.06, 8), "#4f4030", r, 0.05));
  // Bekas pelepah: tonjolan kecil bersusun di batang.
  for (let i = 0; i < 14; i++) {
    const h = 0.06 + (i / 14) * (H - 0.08);
    const a = i * 2.4;
    const p = new THREE.Vector3(Math.cos(a) * 0.065, h, Math.sin(a) * 0.065);
    wood.push(paint(rod(p, p.clone().add(new THREE.Vector3(Math.cos(a) * 0.035, 0.03, Math.sin(a) * 0.035)), 0.016, 0.008, 4), "#5d4a33", r, 0.12));
  }
  const fronds = Math.round(16 * Math.min(1, detail + 0.2));
  const crown = new THREE.Vector3(0, H, 0);
  for (let f = 0; f < fronds; f++) {
    const a = (f / fronds) * Math.PI * 2 + between(r, -0.15, 0.15);
    const up = f % 3 === 0 ? 0.55 : between(r, 0.15, 0.4);
    const len = between(r, 0.42, 0.55);
    const dir = new THREE.Vector3(Math.cos(a), 0, Math.sin(a));
    const pts: THREE.Vector3[] = [];
    for (let k = 0; k <= 5; k++) {
      const t = k / 5;
      // Pelepah naik lalu melengkung turun di ujungnya.
      pts.push(crown.clone().addScaledVector(dir, len * t).add(new THREE.Vector3(0, len * (up * t - 0.75 * t * t), 0)));
    }
    leaf.push(...bentRod(pts, 0.008, 0.003, "#6f7a35", r, 3));
    // Anak daun berpasangan sepanjang pelepah.
    const side = new THREE.Vector3(-dir.z, 0, dir.x);
    for (let k = 1; k < pts.length; k++) {
      for (let j = 0; j < 3; j++) {
        const at = pts[k - 1].clone().lerp(pts[k], j / 3);
        for (const s of [-1, 1]) {
          const c = pick(r, k > 3 ? ["#5f8a33", "#6c9638", "#557d2e"] : LEAF_GREEN);
          const tip = at.clone().addScaledVector(side, s * 0.09).add(new THREE.Vector3(0, -0.035, 0)).addScaledVector(dir, 0.02);
          leaf.push(strap(at, tip, 0.012, c));
        }
      }
    }
  }
  return { wood: merge(wood), leaf: merge(leaf) };
}

/**
 * Pisang: batang semu hijau kecokelatan dan beberapa daun lebar yang
 * melengkung, sebagian sobek di tepinya, ditambah satu dua daun tua kering
 * yang terkulai.
 */
export function createBanana(seed: number): PlantGeom {
  const r = rng(seed);
  const wood: THREE.BufferGeometry[] = [];
  const leaf: THREE.BufferGeometry[] = [];
  const H = 0.5;
  wood.push(paint(rod(new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, H, 0), 0.06, 0.045, 8), "#6e7a3e", r, 0.05));
  wood.push(paint(rod(new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, H * 0.4, 0), 0.066, 0.06, 8), "#5e4a2e", r, 0.05));
  const leaves = 7;
  for (let i = 0; i < leaves; i++) {
    const a = (i / leaves) * Math.PI * 2 + between(r, -0.2, 0.2);
    const dry = i >= leaves - 2;
    const base = new THREE.Vector3(0, H - 0.02, 0);
    const dir = new THREE.Vector3(Math.cos(a), 0, Math.sin(a));
    const len = between(r, 0.45, 0.55);
    const lift = dry ? -0.6 : between(r, 0.25, 0.7);
    const color = dry ? pick(r, ["#7e6a3a", "#8c7444"]) : pick(r, ["#5a9a3a", "#4e8c32", "#68a645"]);
    leaf.push(...broadLeaf(base, dir, len, 0.17, lift, color, r, !dry));
  }
  return { wood: merge(wood), leaf: merge(leaf) };
}

/** Anak daun sempit (pita) dari `a` ke `b`. */
function strap(a: THREE.Vector3, b: THREE.Vector3, width: number, color: THREE.Color): THREE.BufferGeometry {
  const d = new THREE.Vector3().subVectors(b, a);
  const side = new THREE.Vector3(-d.z, 0, d.x).normalize().multiplyScalar(width / 2);
  const m = a.clone().lerp(b, 0.4);
  const p = [a, m.clone().add(side), m.clone().sub(side), b];
  const pos = new Float32Array([...p[0].toArray(), ...p[1].toArray(), ...p[2].toArray(), ...p[1].toArray(), ...p[3].toArray(), ...p[2].toArray()]);
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.BufferAttribute(new Float32Array(Array.from({ length: 6 }, () => [0, 1, 0]).flat()), 3));
  g.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(12), 2));
  g.setAttribute("color", new THREE.BufferAttribute(new Float32Array(Array.from({ length: 6 }, () => color.toArray()).flat()), 3));
  return g;
}

/**
 * Daun lebar melengkung (pisang): pita bersegmen yang naik lalu turun,
 * dengan tulang daun di tengah dan, bila `torn`, beberapa sobekan di tepi.
 */
function broadLeaf(base: THREE.Vector3, dir: THREE.Vector3, len: number, width: number, lift: number, color: THREE.Color, r: Rand, torn: boolean): THREE.BufferGeometry[] {
  const segs = 8;
  const side = new THREE.Vector3(-dir.z, 0, dir.x);
  const pos: number[] = [];
  const col: number[] = [];
  const nor: number[] = [];
  const at = (t: number) => base.clone().addScaledVector(dir, len * t).add(new THREE.Vector3(0, len * (lift * t - 0.9 * t * t) + 0.12 * t, 0));
  const half = (t: number) => width * 0.5 * Math.sin(Math.PI * Math.min(1, 0.15 + t * 0.95));
  for (let i = 0; i < segs; i++) {
    const t0 = i / segs;
    const t1 = (i + 1) / segs;
    const c0 = at(t0);
    const c1 = at(t1);
    for (const s of [-1, 1]) {
      // Sobekan: sebagian ruas di satu sisi tidak digambar.
      if (torn && i > 1 && r() < 0.18) continue;
      const e0 = c0.clone().addScaledVector(side, s * half(t0)).add(new THREE.Vector3(0, -0.02, 0));
      const e1 = c1.clone().addScaledVector(side, s * half(t1)).add(new THREE.Vector3(0, -0.02, 0));
      for (const v of [c0, e0, c1, e0, e1, c1]) pos.push(v.x, v.y, v.z);
      const shade = color.clone().multiplyScalar(s > 0 ? 1 : 0.9);
      for (let k = 0; k < 6; k++) {
        col.push(shade.r, shade.g, shade.b);
        nor.push(0, 1, 0);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  return [g];
}

/**
 * Semak: beberapa batang kecil dan dua-tiga gumpal daun kecil yang tidak sama
 * besar. Tinggi ±1. `dry` 1 = semak kering kekuningan (lahan yang hendak dibakar).
 */
export function createShrub(seed: number, dry = 0, detail = 1): PlantGeom {
  const r = rng(seed);
  const wood: THREE.BufferGeometry[] = [];
  const leaf: THREE.BufferGeometry[] = [];
  const palette = dry > 0.5 ? ["#a8904e", "#b59a55", "#8e7a40", "#9c8448", "#7d6a38"] : LEAF_GREEN;
  const blobs = 2 + Math.floor(r() * 2);
  for (let b = 0; b < blobs; b++) {
    const a = r() * Math.PI * 2;
    const d = between(r, 0.1, 0.3);
    const top = new THREE.Vector3(Math.cos(a) * d, between(r, 0.45, 0.75), Math.sin(a) * d);
    wood.push(...bentRod([new THREE.Vector3(0, 0, 0), top.clone().multiplyScalar(0.5).setY(top.y * 0.45), top], 0.03, 0.012, BARK, r, 4));
    const size = between(r, 0.22, 0.36);
    leaf.push(...leafCluster(top, new THREE.Vector3(size, size * 0.8, size), Math.round(38 * detail * (size / 0.3)), 0.16, r, palette));
  }
  return { wood: merge(wood), leaf: merge(leaf) };
}

/** Serumpun rumput: helai-helai pipih yang melengkung, pangkal gelap ujung terang. Tinggi ±1. */
export function createGrassTuft(seed: number, blades = 9): THREE.BufferGeometry {
  const r = rng(seed);
  const pos: number[] = [];
  const col: number[] = [];
  const nor: number[] = [];
  for (let b = 0; b < blades; b++) {
    const a = r() * Math.PI * 2;
    const h = between(r, 0.6, 1);
    const bend = between(r, 0.15, 0.45);
    const w = between(r, 0.04, 0.07);
    const root = new THREE.Vector3(Math.cos(a) * 0.08 * r(), 0, Math.sin(a) * 0.08 * r());
    const dir = new THREE.Vector3(Math.cos(a), 0, Math.sin(a));
    const side = new THREE.Vector3(-dir.z, 0, dir.x);
    const pt = (t: number) => root.clone().addScaledVector(dir, bend * t * t).add(new THREE.Vector3(0, h * t, 0));
    const segs = 3;
    for (let i = 0; i < segs; i++) {
      const t0 = i / segs;
      const t1 = (i + 1) / segs;
      const w0 = w * (1 - t0);
      const w1 = w * (1 - t1);
      const a0 = pt(t0).addScaledVector(side, -w0);
      const b0 = pt(t0).addScaledVector(side, w0);
      const a1 = pt(t1).addScaledVector(side, -w1);
      const b1 = pt(t1).addScaledVector(side, w1);
      for (const v of [a0, b0, a1, b0, b1, a1]) pos.push(v.x, v.y, v.z);
      for (const t of [t0, t0, t1, t0, t1, t1]) {
        const k = 0.55 + 0.6 * t; // pangkal gelap, ujung terang
        col.push(k, k, k);
        nor.push(dir.x * 0.3, 1, dir.z * 0.3);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.computeBoundingSphere();
  return g;
}

/**
 * Tumpukan daun dan ranting: ratusan helai kecil bertumpuk membentuk gundukan
 * rendah, ditambah ranting tipis yang mencuat. Lebar ±1, tinggi ±0,45.
 */
export function createLeafPile(seed: number, detail = 1): PlantGeom {
  const r = rng(seed);
  const wood: THREE.BufferGeometry[] = [];
  const leaf: THREE.BufferGeometry[] = [];
  const n = Math.round(260 * detail);
  const center = new THREE.Vector3(0, -0.3, 0);
  for (let i = 0; i < n; i++) {
    const a = r() * Math.PI * 2;
    const d = Math.sqrt(r()) * 0.5;
    const h = 0.42 * (1 - (d / 0.5) ** 2) * between(r, 0.7, 1.05);
    const at = new THREE.Vector3(Math.cos(a) * d, h, Math.sin(a) * d * 0.85);
    leaf.push(leafCard(at, between(r, 0.07, 0.11), between(r, 0.035, 0.055), center, r, pick(r, LEAF_LITTER, 0.15), 1.2));
  }
  for (let i = 0; i < Math.round(18 * detail); i++) {
    const a = r() * Math.PI * 2;
    const d = between(r, 0, 0.35);
    const p = new THREE.Vector3(Math.cos(a) * d, between(r, 0.05, 0.3), Math.sin(a) * d);
    const q = p.clone().add(new THREE.Vector3(Math.cos(a + 1) * 0.25, between(r, -0.05, 0.15), Math.sin(a + 1) * 0.25));
    wood.push(paint(rod(p, q, 0.008, 0.004, 4), r() < 0.5 ? "#5a4028" : "#7a5a38", r, 0.1));
  }
  return { wood: merge(wood), leaf: merge(leaf) };
}

/**
 * Akar dan ranting yang tertanam di gambut: batang kecil bengkok, dipakai
 * untuk mencuat dari dinding potongan (seperti detail dinding Modul Anatomi).
 * Panjang ±1 ke arah +z.
 */
export function createRootTwig(seed: number): THREE.BufferGeometry {
  const r = rng(seed);
  const pts: THREE.Vector3[] = [];
  let p = new THREE.Vector3(0, 0, -0.3);
  for (let i = 0; i < 5; i++) {
    pts.push(p.clone());
    p = p.clone().add(new THREE.Vector3(between(r, -0.12, 0.12), between(r, -0.1, 0.1), 0.3));
  }
  const parts = bentRod(pts, 0.05, 0.015, r() < 0.5 ? "#3a2a1a" : "#5a4128", r, 4);
  // Satu cabang kecil.
  const fork = pts[2];
  parts.push(...bentRod([fork, fork.clone().add(new THREE.Vector3(between(r, -0.25, 0.25), between(r, 0.05, 0.2), 0.25))], 0.025, 0.01, "#4a3420", r, 4));
  return merge(parts);
}

/** Bahan bersama tumbuhan: kayu (kasar) dan daun (dua sisi, sedikit mengilap). */
export function createPlantMaterials() {
  const wood = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92 });
  const leaf = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.68, side: THREE.DoubleSide });
  return { wood, leaf, dispose: () => (wood.dispose(), leaf.dispose()) };
}
