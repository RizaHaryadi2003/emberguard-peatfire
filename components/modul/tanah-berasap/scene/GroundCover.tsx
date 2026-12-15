"use client";

import { useEffect, useMemo, useRef, type RefObject } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { surfaceYAt } from "@/components/modul/bara/scene/crossSection";
import { isInsideFootprint } from "@/components/modul/shared/scene/terrain";
import { seeded } from "@/lib/random";
import type { Quality } from "@/components/modul/shared/scene/dioramaConstants";
import { SPOT, STAND_CLEAR } from "./groundBlock";

// Rumput kering dan serasah daun di permukaan lahan kosong.
//
// Tanpa keduanya permukaan bongkahan terbaca sebagai lembar cokelat polos.
// Lahan kosong di atas gambut kering ditumbuhi rumput yang menguning dan
// ditaburi daun kering; di tepi bidang potong rumpunnya menjuntai melewati
// bibir tanah. Keduanya ikut bercerita: di tempat tanah sudah melesak karena
// gambut di bawahnya habis terbakar, rumput dan serasah ikut hangus dan
// hilang, dengan ambang yang sama dengan tumbuhan Modul Bara.

/** Tanah yang melesak sejauh ini (m) sudah menghanguskan rumput di atasnya. */
const BURN_DROP = 0.1;
/** Celah asap dibiarkan gundul (m). */
const BARE_SPOT = 0.2;

const DRY = ["#8f7d48", "#a38f58", "#77693a", "#9c8650", "#6e7036", "#86803f"].map((c) => new THREE.Color(c));
const LITTER = ["#6b4a2b", "#7d5a33", "#5a3e24", "#8a6a3d", "#4a3520"].map((c) => new THREE.Color(c));

/** Satu rumpun: helai melengkung yang mekar dari satu titik. */
function createTuft(): THREE.BufferGeometry {
  const rand = seeded(7331);
  const positions: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];
  const BLADES = 9;
  for (let b = 0; b < BLADES; b++) {
    const angle = (b / BLADES) * Math.PI * 2 + rand() * 0.7;
    const lean = 0.25 + rand() * 0.5;
    const height = 0.6 + rand() * 0.5;
    const width = 0.035 + rand() * 0.025;
    const dx = Math.cos(angle);
    const dz = Math.sin(angle);
    const sx = -dz * width;
    const sz = dx * width;
    const base = positions.length / 3;
    // Tiga ruas: helai melengkung, bukan segitiga lurus.
    const k1 = lean * 0.15;
    const k2 = lean * 0.5;
    positions.push(
      -sx, 0, -sz,
      sx, 0, sz,
      dx * k1 + sx * 0.75, height * 0.4, dz * k1 + sz * 0.75,
      dx * k1 - sx * 0.75, height * 0.4, dz * k1 - sz * 0.75,
      dx * k2 + sx * 0.45, height * 0.75, dz * k2 + sz * 0.45,
      dx * k2 - sx * 0.45, height * 0.75, dz * k2 - sz * 0.45,
      dx * lean, height * 0.95, dz * lean,
    );
    colors.push(0.45, 0.42, 0.38, 0.45, 0.42, 0.38, 0.75, 0.75, 0.72, 0.75, 0.75, 0.72, 0.95, 0.95, 0.9, 0.95, 0.95, 0.9, 1.1, 1.08, 1.0);
    indices.push(base, base + 1, base + 2, base, base + 2, base + 3, base + 3, base + 2, base + 4, base + 3, base + 4, base + 5, base + 5, base + 4, base + 6);
  }
  const geom = new THREE.BufferGeometry();
  geom.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  return geom;
}

/** Selembar daun kering: elips pipih yang sedikit melengkung. */
function createLeaf(): THREE.BufferGeometry {
  const geom = new THREE.CircleGeometry(0.5, 8);
  geom.scale(1, 0.45, 1);
  const pos = geom.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) pos.setZ(i, 0.12 * pos.getY(i) * pos.getY(i) * 4);
  geom.rotateX(-Math.PI / 2);
  geom.computeVertexNormals();
  return geom;
}

type Spot = { x: number; z: number; s: number; r: number; tilt: number };

function scatter(count: number, seed: number, margin: number, front: number): Spot[] {
  const rand = seeded(seed);
  const list: Spot[] = [];
  let guard = 0;
  while (list.length < count && guard++ < count * 20) {
    const x = (rand() * 2 - 1) * 2.2;
    const z = -front - rand() * 1.35;
    if (!isInsideFootprint(x, z, margin)) continue;
    if (Math.hypot(x - SPOT.x, z - SPOT.z) < BARE_SPOT) continue;
    // Tempat orang berdiri dibiarkan terbuka, tetapi tidak gundul sama sekali.
    if (STAND_CLEAR.some((c) => Math.hypot(x - c.x, z - c.z) < c.r * 0.55)) continue;
    list.push({ x, z, s: rand(), r: rand() * Math.PI * 2, tilt: rand() });
  }
  return list;
}

/** Penurunan permukaan saat ini dan nomor versinya, dari pengatur adegan. */
export type DropSource = { drop: (x: number) => number; dropVersion: number };

export default function GroundCover({ quality, source }: { quality: Quality; source: RefObject<DropSource> }) {
  const tuftCount = quality === "high" ? 320 : 150;
  const leafCount = quality === "high" ? 420 : 180;
  const res = useMemo(() => {
    const tufts = new THREE.InstancedMesh(
      createTuft(),
      new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, side: THREE.DoubleSide, envMapIntensity: 0.4 }),
      tuftCount,
    );
    const leaves = new THREE.InstancedMesh(createLeaf(), new THREE.MeshStandardMaterial({ roughness: 0.95, side: THREE.DoubleSide, envMapIntensity: 0.3 }), leafCount);
    // Rumpun juga tumbuh sampai bibir bidang potong, supaya tepinya tidak lurus bersih.
    const tuftSpots = [...scatter(Math.round(tuftCount * 0.85), 11, 0.05, 0.03), ...scatter(tuftCount - Math.round(tuftCount * 0.85), 12, 0.05, 0.005).map((p) => ({ ...p, z: -0.01 - p.tilt * 0.06 }))];
    const leafSpots = scatter(leafCount, 13, 0.04, 0.02);
    const color = new THREE.Color();
    tuftSpots.forEach((p, i) => {
      color.copy(DRY[Math.floor(p.r * 10) % DRY.length]).multiplyScalar(0.85 + p.tilt * 0.3);
      tufts.setColorAt(i, color);
    });
    leafSpots.forEach((p, i) => {
      color.copy(LITTER[Math.floor(p.r * 10) % LITTER.length]).multiplyScalar(0.8 + p.tilt * 0.35);
      leaves.setColorAt(i, color);
    });
    tufts.receiveShadow = true;
    leaves.receiveShadow = true;
    tufts.frustumCulled = false;
    leaves.frustumCulled = false;
    return { tufts, leaves, tuftSpots, leafSpots };
  }, [tuftCount, leafCount]);
  useEffect(
    () => () => {
      for (const m of [res.tufts, res.leaves]) {
        m.geometry.dispose();
        (m.material as THREE.Material).dispose();
        m.dispose();
      }
    },
    [res],
  );

  const built = useRef(-1);
  useFrame(() => {
    const src = source.current;
    if (!src || built.current === src.dropVersion) return;
    built.current = src.dropVersion;
    const fn = src.drop;
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const e = new THREE.Euler();
    const pos = new THREE.Vector3();
    const scale = new THREE.Vector3();
    res.tuftSpots.forEach((p, i) => {
      const gone = fn(p.x) > BURN_DROP;
      const h = gone ? 0 : 0.16 + p.s * 0.22;
      pos.set(p.x, surfaceYAt(p.x, p.z, fn) - 0.01, p.z);
      e.set((p.tilt - 0.5) * 0.25, p.r, (p.s - 0.5) * 0.25);
      q.setFromEuler(e);
      scale.set(h * 1.3, h, h * 1.3);
      m.compose(pos, q, scale);
      res.tufts.setMatrixAt(i, m);
    });
    res.leafSpots.forEach((p, i) => {
      const gone = fn(p.x) > BURN_DROP;
      const w = gone ? 0 : 0.045 + p.s * 0.04;
      pos.set(p.x, surfaceYAt(p.x, p.z, fn) + 0.006, p.z);
      e.set((p.tilt - 0.5) * 0.4, p.r, (p.s - 0.5) * 0.4);
      q.setFromEuler(e);
      scale.set(w, w, w);
      m.compose(pos, q, scale);
      res.leaves.setMatrixAt(i, m);
    });
    res.tufts.instanceMatrix.needsUpdate = true;
    res.leaves.instanceMatrix.needsUpdate = true;
  });

  return (
    <group>
      <primitive object={res.tufts} />
      <primitive object={res.leaves} />
    </group>
  );
}
