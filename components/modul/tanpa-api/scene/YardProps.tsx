"use client";

import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { seeded } from "@/lib/random";
import type { Quality } from "@/components/modul/shared/scene/dioramaConstants";
import { PlantSet, type Spot } from "@/components/modul/shared/scene/props/PlantSet";
import {
  createBanana,
  createGrassTuft,
  createLeafPile,
  createOilPalm,
  createPlantMaterials,
  createRootTwig,
  createShrub,
  createSwampTree,
  type PlantGeom,
} from "@/components/modul/shared/scene/props/plants";
import { createCompostBin, createSack, createStiltHouse } from "@/components/modul/shared/scene/props/structures";
import { paint } from "@/components/modul/shared/scene/props/geometry";
import { createBurlapTexture, createWoodTexture, createZincTexture } from "@/components/modul/shared/scene/props/textures";
import { BASE_Y, BLOCK_D, BLOCK_W, DEPTH_SCALE, SHOWN_DEPTH_M } from "./yardBlock";

// Benda-benda halaman gambut Modul Tanpa Api, dari pustaka prosedural bersama
// (components/modul/shared/scene/props): rumah panggung kayu, pohon rawa,
// sawit, pisang, rumput, semak, tumpukan daun, bak kompos, dan karung goni.
// Geometri dan bahan dibuat sekali (`useYardKit`) lalu dipakai ketiga babak.

const W = BLOCK_W / 2;

/** Satuan adegan per meter benda. Lebih kecil dari skala penampang agar rumah muat di halaman. PENYAJIAN. */
const PROP_SCALE = 1.15;

export type YardKit = ReturnType<typeof buildKit>;

function buildKit(quality: Quality) {
  const detail = quality === "high" ? 1 : 0.6;
  const wood = createWoodTexture(3);
  const zinc = createZincTexture(9);
  const burlap = createBurlapTexture(5);
  const house = createStiltHouse(21);
  const bin = createCompostBin(31);
  const sack = createSack(41);
  const pile = createLeafPile(61, quality === "high" ? 1.6 : 1);
  // Gundukan dasar di bawah helai daun, supaya tumpukannya terbaca padat dari
  // kejauhan dan tidak tembus ke rumput di bawahnya.
  const pileBase = paint(new THREE.SphereGeometry(0.47, 22, 10, 0, Math.PI * 2, 0, Math.PI / 2).scale(0.94, 0.74, 0.8), "#6a3f1e");
  const mats = {
    wood: new THREE.MeshStandardMaterial({ vertexColors: true, map: wood, roughness: 0.86 }),
    roof: new THREE.MeshStandardMaterial({ vertexColors: true, map: zinc, roughness: 0.42, metalness: 0.55 }),
    glass: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.2, metalness: 0.3 }),
    burlap: new THREE.MeshStandardMaterial({ vertexColors: true, map: burlap, roughness: 0.97 }),
    plain: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }),
  };
  return { detail, quality, wood, zinc, burlap, house, bin, sack, pile, pileBase, mats };
}

/** Bahan dan geometri bersama ketiga babak; dibuang saat kanvas ditutup. */
export function useYardKit(quality: Quality): YardKit {
  const kit = useMemo(() => buildKit(quality), [quality]);
  useEffect(
    () => () => {
      for (const t of [kit.wood, kit.zinc, kit.burlap]) t.dispose();
      for (const g of [...Object.values(kit.house), ...Object.values(kit.bin), ...Object.values(kit.sack), ...Object.values(kit.pile), kit.pileBase]) g.dispose();
      for (const m of Object.values(kit.mats)) m.dispose();
    },
    [kit],
  );
  return kit;
}

/** Rumah panggung kayu. Depannya menghadap +z (ke bidang potong). */
export function StiltHouse({ kit, x, z, yaw = 0, tint = "#ffffff" }: { kit: YardKit; x: number; z: number; yaw?: number; tint?: string }) {
  const wood = useMemo(() => {
    const m = kit.mats.wood.clone();
    m.color.set(tint);
    return m;
  }, [kit, tint]);
  useEffect(() => () => wood.dispose(), [wood]);
  return (
    <group position={[x, 0, z]} rotation={[0, yaw, 0]} scale={PROP_SCALE}>
      <mesh geometry={kit.house.wood} material={wood} castShadow receiveShadow />
      <mesh geometry={kit.house.roof} material={kit.mats.roof} castShadow />
      <mesh geometry={kit.house.glass} material={kit.mats.glass} />
    </group>
  );
}

/** Gundukan kompos cokelat kehitaman (isi bak kompos), lebar ±1,5 satuan. */
export function CompostMound({ kit }: { kit: YardKit }) {
  return <mesh geometry={kit.bin.fill} material={kit.mats.plain} castShadow receiveShadow />;
}

/** Bak kompos papan dengan gundukan kompos di dalamnya. */
export function CompostBin({ kit, x, z }: { kit: YardKit; x: number; z: number }) {
  return (
    <group position={[x, 0, z]} scale={2.3}>
      <mesh geometry={kit.bin.wood} material={kit.mats.wood} castShadow receiveShadow />
      <mesh geometry={kit.bin.fill} material={kit.mats.plain} receiveShadow />
    </group>
  );
}

/** Karung goni berisi daun. */
export function Sack({ kit }: { kit: YardKit }) {
  return (
    <group scale={2.2}>
      <mesh geometry={kit.sack.cloth} material={kit.mats.burlap} castShadow />
      <mesh geometry={kit.sack.rope} material={kit.mats.plain} />
    </group>
  );
}

/**
 * Bahan sendiri untuk satu tumpukan daun, supaya warnanya bisa berubah
 * (menghitam saat dibakar, menggelap saat dikompos) tanpa mengubah tumbuhan
 * lain. `tint` mengalikan warna helai: putih = daun kering apa adanya.
 */
export function usePileMaterials(tint: THREE.ColorRepresentation = "#ffffff") {
  const mats = useMemo(() => {
    const m = createPlantMaterials();
    m.leaf.color.set(tint);
    return { ...m, base: new THREE.Color(tint) };
  }, [tint]);
  useEffect(() => () => mats.dispose(), [mats]);
  return mats;
}

/** Tumpukan daun dan ranting, lebar ±6 satuan (±2 m) dan setinggi ±0,7 m. */
export function LeafPile({ kit, mats, scale = [6.2, 5, 6.2] }: { kit: YardKit; mats: { wood: THREE.Material; leaf: THREE.Material }; scale?: [number, number, number] }) {
  return (
    <group scale={scale}>
      <mesh geometry={kit.pileBase} material={mats.leaf} castShadow receiveShadow />
      <mesh geometry={kit.pile.leaf} material={mats.leaf} castShadow receiveShadow />
      <mesh geometry={kit.pile.wood} material={mats.wood} castShadow />
    </group>
  );
}

/** Tempat yang tidak boleh ditumbuhi rumput: rumah, tumpukan, bak, bedengan. */
export type Clearing = { x: number; z: number; r: number };

function scatter(count: number, seed: number, scale: [number, number], variants: number, avoid: readonly Clearing[], spread = 1, xRange: [number, number] = [-W + 0.8, W - 0.8]) {
  const rand = seeded(seed);
  const spots: Spot[] = [];
  let guard = 0;
  while (spots.length < count && guard++ < count * 8) {
    const x = xRange[0] + rand() * (xRange[1] - xRange[0]);
    const z = -0.8 - rand() * (BLOCK_D - 1.6);
    if (avoid.some((a) => Math.hypot(x - a.x, z - a.z) < a.r)) continue;
    spots.push({ x, y: 0, z, scale: scale[0] + rand() * (scale[1] - scale[0]), yaw: rand() * Math.PI * 2, variant: Math.floor(rand() * variants), spread });
  }
  return spots;
}

/**
 * Tumbuhan halaman: rumput yang rapat dan beragam warnanya, dua pohon rawa
 * yang ramping, satu sawit dan satu pisang. `dry` 0-1 menguningkan rumput.
 */
export function YardPlants({
  kit,
  avoid,
  trees,
  palm,
  banana,
  grass,
  dry = 0.5,
  xRange,
}: {
  kit: YardKit;
  avoid: readonly Clearing[];
  trees: readonly [number, number, number][];
  palm?: [number, number];
  banana?: [number, number];
  grass: number;
  dry?: number;
  xRange?: [number, number];
}) {
  const res = useMemo(() => {
    const mats = createPlantMaterials();
    const empty = () => {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(0), 3));
      return g;
    };
    const grassSpots = scatter(Math.round(grass * (kit.quality === "high" ? 1 : 0.5)), 71, [0.55, 0.95], 2, avoid, 1.3, xRange);
    const grassSet = new PlantSet([createGrassTuft(81, 9), createGrassTuft(82, 7)].map((leaf) => ({ wood: empty(), leaf })), grassSpots, mats, false);
    const rand = seeded(91);
    const dryC = new THREE.Color("#b09a52");
    const wetC = new THREE.Color("#4f7a32");
    const c = new THREE.Color();
    grassSet.update(() => ({ grow: 1, tint: c.copy(wetC).lerp(dryC, Math.min(1, Math.max(0, dry + (rand() - 0.5) * 0.7))) }));
    const treeSet = new PlantSet(
      trees.map((_, i) => createSwampTree(101 + i, 0, kit.detail)),
      trees.map(([x, z, h], i) => ({ x, y: 0, z, scale: h, yaw: i * 1.7, variant: i, spread: 1.35 })),
      mats,
    );
    treeSet.update(() => ({ grow: 1 }));
    const extras: PlantGeom[] = [];
    const extraSpots: Spot[] = [];
    if (palm) {
      extras.push(createOilPalm(111, kit.detail));
      extraSpots.push({ x: palm[0], y: 0, z: palm[1], scale: 7.5, yaw: 0.4, variant: extras.length - 1, spread: 1.15 });
    }
    if (banana) {
      extras.push(createBanana(121));
      extraSpots.push({ x: banana[0], y: 0, z: banana[1], scale: 5, yaw: 1.1, variant: extras.length - 1, spread: 1.1 });
    }
    const extraSet = extras.length ? new PlantSet(extras, extraSpots, mats) : null;
    extraSet?.update(() => ({ grow: 1 }));
    const group = new THREE.Group();
    group.add(grassSet.group, treeSet.group);
    if (extraSet) group.add(extraSet.group);
    return { group, sets: [grassSet, treeSet, extraSet], mats };
  }, [kit, avoid, trees, palm, banana, grass, dry, xRange]);
  useEffect(
    () => () => {
      for (const s of res.sets) s?.dispose();
      res.mats.dispose();
    },
    [res],
  );
  return <primitive object={res.group} />;
}

/**
 * Akar dan ranting yang mencuat dari bidang potong depan dan samping, di
 * lapisan gambut (seperti detail dinding Modul Anatomi dan Bara).
 */
export function WallRoots({ quality }: { quality: Quality }) {
  const res = useMemo(() => {
    const mats = createPlantMaterials();
    const rand = seeded(131);
    const n = quality === "high" ? 26 : 12;
    const bottom = Math.max(BASE_Y + 1.5, -SHOWN_DEPTH_M * DEPTH_SCALE * 0.85);
    const empty = new THREE.BufferGeometry();
    empty.setAttribute("position", new THREE.BufferAttribute(new Float32Array(0), 3));
    const spots: Spot[] = Array.from({ length: n }, (_, i) => {
      const front = i % 3 !== 0;
      // Di bawah bahu atas yang membulat, dan jauh dari sudut yang melengkung,
      // dengan pangkal sedikit tertanam di dinding yang berelief.
      const y = -1.2 + rand() * (bottom + 1.2);
      return front
        ? { x: -W + 2.6 + rand() * (BLOCK_W - 5.2), y, z: -0.14, scale: 0.9 + rand() * 0.9, yaw: 0, variant: i % 2 }
        : { x: W - 0.14, y, z: -2.6 - rand() * (BLOCK_D - 5.2), scale: 0.9 + rand() * 0.9, yaw: Math.PI / 2, variant: i % 2 };
    });
    const set = new PlantSet([141, 142].map((s) => ({ wood: createRootTwig(s), leaf: empty.clone() })), spots, mats, false);
    set.update(() => ({ grow: 1 }));
    empty.dispose();
    return { set, mats };
  }, [quality]);
  useEffect(
    () => () => {
      res.set.dispose();
      res.mats.dispose();
    },
    [res],
  );
  return <primitive object={res.set.group} />;
}

/** Semak yang di-instance (lahan babak 02 dan lahan kosong babak 03). */
export function useShrubSet(spots: readonly Spot[], dry: number, detail: number) {
  const res = useMemo(() => {
    const mats = createPlantMaterials();
    const set = new PlantSet([151, 152, 153].map((s) => createShrub(s, dry, detail)), spots, mats);
    return { set, mats };
  }, [spots, dry, detail]);
  useEffect(
    () => () => {
      res.set.dispose();
      res.mats.dispose();
    },
    [res],
  );
  return res;
}
