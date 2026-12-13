import * as THREE from "three";
import { PROFILE_DEPTH } from "@/lib/model/peat";
import { seeded } from "@/lib/random";
import type { Quality } from "@/components/modul/shared/scene/dioramaConstants";
import { PlantSet, type Spot } from "@/components/modul/shared/scene/props/PlantSet";
import {
  createGrassTuft,
  createOilPalm,
  createPlantMaterials,
  createRootTwig,
  createShrub,
  createSwampTree,
} from "@/components/modul/shared/scene/props/plants";
import { BLOCK_LENGTH, CANAL_BED_Y, CANAL_WIDTH, DEPTH_SCALE, LAND_DEPTH, SURFACE_COLS, SURFACE_ROWS } from "./longSection";

// Tumbuhan di atas lahan sepanjang kanal, dan akar yang mencuat dari dinding
// potongan. Bentuknya prosedural (props/plants.ts); warnanya mengikuti
// basah-keringnya lahan di titik itu:
//   - lahan basah: daun hijau tua, rumput hijau;
//   - lahan kering: daun menguning lalu pohonnya layu (daun cokelat, jarang),
//     rumput kuning kecokelatan, semak kering.
// Yang diajarkan tetap warnanya; rupa yang lebih nyata hanya membuat lahan
// terbaca sebagai lahan gambut, bukan papan permainan.

/** Jumlah tumbuhan per bongkahan menurut mutu. PENYAJIAN. */
const COUNT = {
  high: { trees: 110, shrubs: 80, grass: 1500, palms: 5, roots: 46 },
  low: { trees: 60, shrubs: 40, grass: 600, palms: 3, roots: 22 },
} as const;

/** Di bawah kebasahan ini pohon diganti ragam layunya. PENYAJIAN. */
const WILT_BELOW = 0.4;

const LEAF_YELLOW = new THREE.Color(1.45, 1.12, 0.5);
const GRASS_DRY = new THREE.Color("#8c763a");
const GRASS_WET = new THREE.Color("#2f5523");
const SHRUB_DRY = new THREE.Color(1.25, 1.05, 0.62);

/** Indeks titik kisi permukaan untuk posisi (u, v) di bongkahan, 0-1. */
function gridIndex(u: number, v: number): number {
  return Math.round(v * SURFACE_ROWS) * (SURFACE_COLS + 1) + Math.round(u * SURFACE_COLS);
}

function scatter(count: number, seed: number, vMin: number, scaleMin: number, scaleMax: number, variants: number, spread = 1) {
  const rand = seeded(seed);
  const spots: (Spot & { cell: number })[] = [];
  for (let i = 0; i < count; i++) {
    // Tidak terlalu dekat dengan tepi potong, supaya bidang potongnya tetap terlihat.
    const u = 0.01 + rand() * 0.98;
    const v = vMin + rand() * (0.98 - vMin);
    spots.push({
      x: -BLOCK_LENGTH / 2 + u * BLOCK_LENGTH,
      y: 0,
      z: -v * LAND_DEPTH,
      scale: scaleMin + rand() * (scaleMax - scaleMin),
      yaw: rand() * Math.PI * 2,
      variant: Math.floor(rand() * variants),
      spread,
      cell: gridIndex(u, v),
    });
  }
  return spots;
}

export function createVegetation(quality: Quality) {
  const n = COUNT[quality];
  const detail = quality === "high" ? 1 : 0.6;
  const mats = createPlantMaterials();
  const group = new THREE.Group();

  // Pohon rawa: tiga ragam, masing-masing dengan pasangan layunya (batang sama).
  const treeSpots = scatter(n.trees, 7, 0.08, 3.4, 5, 3, 2.1);
  const fresh = new PlantSet([11, 12, 13].map((s) => createSwampTree(s, 0, detail)), treeSpots, mats, quality === "high");
  const wilted = new PlantSet([11, 12, 13].map((s) => createSwampTree(s, 1, detail)), treeSpots, mats, quality === "high");
  // Semak: dua ragam segar, dua kering.
  const shrubSpots = scatter(n.shrubs, 17, 0.05, 1.3, 2, 2, 1.5);
  const shrubs = new PlantSet([21, 22].map((s) => createShrub(s, 0, detail)), shrubSpots, mats, false);
  const dryShrubs = new PlantSet([21, 22].map((s) => createShrub(s, 1, detail)), shrubSpots, mats, false);
  // Rumput: rumpun-rumpun kecil yang rapat.
  const empty = () => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(0), 3));
    return g;
  };
  const grassSpots = scatter(n.grass, 27, 0.02, 0.8, 1.2, 2, 1.6);
  const grass = new PlantSet([createGrassTuft(31, 9), createGrassTuft(32, 6)].map((leaf) => ({ wood: empty(), leaf })), grassSpots, mats, false);
  // Beberapa sawit di bagian belakang lahan: kebun di atas gambut.
  const palmSpots = scatter(n.palms, 37, 0.7, 4.2, 5, 2, 1.8);
  const palms = new PlantSet([createOilPalm(41, detail), createOilPalm(42, detail)], palmSpots, mats, quality === "high");
  group.add(fresh.group, wilted.group, shrubs.group, dryShrubs.group, grass.group, palms.group);

  // Akar dan ranting yang mencuat dari dinding potongan: di ujung kanan
  // bongkahan (menghadap kamera) dan di bidang potong di bawah dasar kanal.
  const rootRand = seeded(57);
  const rootSpots: Spot[] = [];
  const peatBottom = -PROFILE_DEPTH * DEPTH_SCALE + 1.5;
  for (let i = 0; i < n.roots; i++) {
    const onEnd = i % 3 !== 0;
    const y = onEnd ? -1 + rootRand() * (peatBottom + 1) : CANAL_BED_Y - 1 + rootRand() * (peatBottom - CANAL_BED_Y + 1);
    rootSpots.push(
      onEnd
        ? { x: BLOCK_LENGTH / 2 + 0.05, y, z: -1 - rootRand() * (LAND_DEPTH - 2), scale: 1.2 + rootRand() * 1.2, yaw: Math.PI / 2, variant: i % 2 }
        : { x: -BLOCK_LENGTH / 2 + 2 + rootRand() * (BLOCK_LENGTH - 4), y, z: CANAL_WIDTH + 0.05, scale: 1.2 + rootRand() * 1.2, yaw: 0, variant: i % 2 },
    );
  }
  const roots = new PlantSet([61, 62].map((s) => ({ wood: createRootTwig(s), leaf: empty() })), rootSpots, mats, false);
  roots.update(() => ({ grow: 1 }));
  group.add(roots.group);

  const tint = new THREE.Color();
  const shrubTint = new THREE.Color();
  const grassTint = new THREE.Color();
  const white = new THREE.Color(1, 1, 1);

  /** Warnai dan tukar ragam menurut kebasahan tiap titik kisi permukaan. */
  function update(wet: Float32Array): void {
    const w = (cell: number) => wet[cell] ?? 1;
    fresh.update((s) => {
      const k = w((s as Spot & { cell: number }).cell);
      // Daun menguning lebih dulu sebelum pohonnya layu.
      const t = THREE.MathUtils.smoothstep(k, WILT_BELOW, 0.85);
      return { grow: k >= WILT_BELOW ? 1 : 0, tint: tint.copy(LEAF_YELLOW).lerp(white, t) };
    });
    wilted.update((s) => ({ grow: w((s as Spot & { cell: number }).cell) < WILT_BELOW ? 0.95 : 0 }));
    shrubs.update((s) => {
      const k = w((s as Spot & { cell: number }).cell);
      return { grow: k >= 0.3 ? 1 : 0, tint: shrubTint.copy(SHRUB_DRY).lerp(white, THREE.MathUtils.smoothstep(k, 0.3, 0.8)) };
    });
    dryShrubs.update((s) => ({ grow: w((s as Spot & { cell: number }).cell) < 0.3 ? 0.9 : 0 }));
    grass.update((s) => ({ grow: 1, tint: grassTint.copy(GRASS_DRY).lerp(GRASS_WET, w((s as Spot & { cell: number }).cell)) }));
    palms.update((s) => ({ grow: 1, tint: tint.copy(LEAF_YELLOW).lerp(white, 0.55 + 0.45 * w((s as Spot & { cell: number }).cell)) }));
  }
  update(new Float32Array((SURFACE_COLS + 1) * (SURFACE_ROWS + 1)).fill(0));

  return {
    group,
    update,
    dispose() {
      for (const set of [fresh, wilted, shrubs, dryShrubs, grass, palms, roots]) set.dispose();
      mats.dispose();
    },
  };
}
