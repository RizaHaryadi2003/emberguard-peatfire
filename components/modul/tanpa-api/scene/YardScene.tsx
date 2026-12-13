"use client";

import { Suspense, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import * as THREE from "three";
import { Canvas, useFrame, useLoader } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import { PEAT_LAYERS } from "@/lib/model/peat";
import { seeded } from "@/lib/random";
import type { NeighborResponse, YardChoice } from "@/lib/model/noBurn";
import PerformanceGuard from "@/components/modul/shared/scene/PerformanceGuard";
import SkyLighting from "@/components/modul/shared/scene/SkyLighting";
import Backdrop from "@/components/modul/shared/scene/Backdrop";
import FitCamera from "@/components/modul/shared/scene/FitCamera";
import { QUALITY_PROFILE, type Quality } from "@/components/modul/shared/scene/dioramaConstants";
import { createFieldTexture, createNoiseTexture, createTransectMaterial } from "@/components/modul/kanal/scene/transectMaterial";
import { createFace, writeField } from "@/components/modul/membasahi-kembali/scene/longSection";
import type { TanpaApiDict } from "@/config/i18n/id/modul/tanpa-api";
import { EmberPatch, Flame, Smoke, type Level } from "./Effects";
import {
  BASE_Y,
  BLOCK_D,
  BLOCK_W,
  BURN_END,
  DEPTH_SCALE,
  DRY_WATER_M,
  EMBER_DEPTH_M,
  LOT_PILE_AT,
  PILE_AT,
  burnFrame,
  compostFrame,
  haulFrame,
} from "./yardBlock";

// Kanvas 3D Modul Tanpa Api: sebidang halaman atau lahan kecil di atas
// gambut kering. Langit, latar, kamera, dan bahan tanahnya sama dengan Modul
// Membasahi Kembali dan Modul Kanal. Isi di atas bongkahan berganti per babak:
// halaman dengan tumpukan daun (01), lahan semak yang dibuka tanpa bakar
// (02), dan lahan kosong di sebelah rumah tetangga (03).

export type SceneText = TanpaApiDict["text"]["scene"] & { reasoning: string; noSmoke: string };

const CAMERA_ELEVATION = (28 * Math.PI) / 180;
const CAMERA_AZIMUTH = (32 * Math.PI) / 180;
const CAMERA_DISTANCE = 160;
const WORLD_SCALE = 8;

const W = BLOCK_W / 2;

/** Rona permukaan per babak (dikalikan dengan tekstur tanah). */
const SURFACE_TINT = [new THREE.Color(0.78, 0.9, 0.62), new THREE.Color(0.95, 0.85, 0.66), new THREE.Color(1.05, 0.86, 0.6)];

type Textures = {
  colors: THREE.Texture[];
  normals: THREE.Texture[];
  ground: THREE.Texture;
  groundNormal: THREE.Texture;
  noise: THREE.Texture;
};

export type YardPlay = { choice: YardChoice; key: number } | null;

type Props = {
  act: number;
  yard: YardPlay;
  steps: number;
  response: { value: NeighborResponse; key: number } | null;
  active: boolean;
  quality: Quality;
  reducedMotion: boolean;
  showLabels: boolean;
  labels: SceneText;
  noWebgl: string;
  onReady: () => void;
  onOverload: () => void;
};

export default function YardScene({ act, yard, steps, response, active, quality, reducedMotion, showLabels, labels, noWebgl, onReady, onOverload }: Props) {
  const profile = QUALITY_PROFILE[quality];
  const maxDpr = Math.min(profile.maxDpr, quality === "high" ? 1.25 : 1);
  // Langit sedikit menguning saat ada api atau asap, diredam agar penampang tetap terbaca.
  const burning = (act === 0 && yard?.choice === "bakar") || (act === 2 && response?.value === "diam");
  const atmosphere = useRef({ danger: 0 });
  useEffect(() => {
    atmosphere.current.danger = burning ? 0.25 : 0.05;
  }, [burning]);
  const box = useMemo(() => new THREE.Box3(new THREE.Vector3(-W, BASE_Y, -BLOCK_D), new THREE.Vector3(W, 6, 0)), []);

  return (
    <Canvas
      orthographic
      dpr={[1, maxDpr]}
      frameloop={active ? "always" : "never"}
      gl={{ antialias: profile.antialias, powerPreference: "default" }}
      shadows={profile.softShadow ? "percentage" : "basic"}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 0.95;
      }}
      fallback={<p className="p-6 text-sm text-white/70">{noWebgl}</p>}
    >
      <FitCamera
        box={box}
        elevation={CAMERA_ELEVATION}
        azimuth={CAMERA_AZIMUTH}
        distance={CAMERA_DISTANCE}
        far={CAMERA_DISTANCE + 400 * WORLD_SCALE}
        hook={!showLabels}
      />
      <PerformanceGuard maxDpr={maxDpr} onOverload={onOverload} />
      <SkyLighting stateRef={atmosphere} quality={quality} worldScale={WORLD_SCALE} backgroundDim={0.3} />
      <Suspense fallback={null}>
        <Backdrop />
      </Suspense>
      <Suspense fallback={null}>
        <Scene act={act} yard={yard} steps={steps} response={response} quality={quality} labels={labels} showLabels={showLabels} reducedMotion={reducedMotion} />
        <ReadySignal onReady={onReady} />
      </Suspense>
    </Canvas>
  );
}

function ReadySignal({ onReady }: { onReady: () => void }) {
  useEffect(() => onReady(), [onReady]);
  return null;
}

function Scene({
  act,
  yard,
  steps,
  response,
  quality,
  labels,
  showLabels,
  reducedMotion,
}: {
  act: number;
  yard: YardPlay;
  steps: number;
  response: { value: NeighborResponse; key: number } | null;
  quality: Quality;
  labels: SceneText;
  showLabels: boolean;
  reducedMotion: boolean;
}) {
  const colors = useLoader(THREE.TextureLoader, PEAT_LAYERS.map((l) => `/textures/gambut/${l.id}_color.webp`));
  const normals = useLoader(THREE.TextureLoader, PEAT_LAYERS.map((l) => `/textures/gambut/${l.id}_normal.webp`));
  const [ground, groundNormal] = useLoader(THREE.TextureLoader, [
    "/textures/gambut/permukaan_kering_color.webp",
    "/textures/gambut/permukaan_kering_normal.webp",
  ]);
  const tex = useMemo<Textures>(() => {
    for (const t of [...colors, ground]) t.colorSpace = THREE.SRGBColorSpace;
    for (const t of [...colors, ...normals, ground, groundNormal]) {
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.anisotropy = 4;
    }
    return { colors, normals, ground, groundNormal, noise: createNoiseTexture() };
  }, [colors, normals, ground, groundNormal]);
  useEffect(() => () => tex.noise.dispose(), [tex]);

  return (
    <group>
      <Block tex={tex} act={act} />
      {showLabels && <DepthLabels labels={labels} />}
      {act === 0 && <YardContent play={yard} labels={labels} showLabels={showLabels} reducedMotion={reducedMotion} />}
      {act === 1 && <FieldContent steps={steps} quality={quality} labels={labels} showLabels={showLabels} reducedMotion={reducedMotion} />}
      {act === 2 && <LotContent response={response} labels={labels} showLabels={showLabels} reducedMotion={reducedMotion} />}
    </group>
  );
}

// --- Bongkahan ---------------------------------------------------------------------

function Block({ tex, act }: { tex: Textures; act: number }) {
  const res = useMemo(() => {
    const front = createFieldTexture();
    const side = createFieldTexture();
    // Muka air kemarau: rata di seluruh bidang, jauh di bawah batas 40 cm.
    writeField(front.data, () => DRY_WATER_M);
    writeField(side.data, () => DRY_WATER_M);
    front.texture.needsUpdate = true;
    side.texture.needsUpdate = true;
    const material = (f: THREE.Texture) => {
      const m = createTransectMaterial(tex.colors, tex.normals, f, tex.noise);
      m.dataUniforms.uDryTint.value = 1;
      m.dataUniforms.uRiskFront.value = 1e6;
      return m;
    };
    const frontFace = createFace(60, 24, (u, v) => new THREE.Vector3(-W + u * BLOCK_W, v * BASE_Y, 0), new THREE.Vector3(0, 0, 1));
    const sideFace = createFace(36, 24, (u, v) => new THREE.Vector3(W, v * BASE_Y, -u * BLOCK_D), new THREE.Vector3(1, 0, 0));
    const surface = new THREE.PlaneGeometry(BLOCK_W, BLOCK_D, 1, 1);
    surface.rotateX(-Math.PI / 2);
    surface.translate(0, 0, -BLOCK_D / 2);
    const uv = surface.attributes.uv as THREE.BufferAttribute;
    for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) * (BLOCK_W / 4), uv.getY(k) * (BLOCK_D / 4));
    const surfaceMaterial = new THREE.MeshStandardMaterial({ map: tex.ground, normalMap: tex.groundNormal, roughness: 0.95 });
    return { front, side, frontMat: material(front.texture), sideMat: material(side.texture), frontFace, sideFace, surface, surfaceMaterial };
  }, [tex]);
  useEffect(
    () => () => {
      res.front.texture.dispose();
      res.side.texture.dispose();
      for (const m of [res.frontMat, res.sideMat, res.surfaceMaterial] as THREE.Material[]) m.dispose();
      for (const g of [res.frontFace, res.sideFace, res.surface]) g.dispose();
    },
    [res],
  );
  useEffect(() => {
    res.surfaceMaterial.color.copy(SURFACE_TINT[act] ?? SURFACE_TINT[0]);
  }, [res, act]);

  return (
    <group>
      <mesh geometry={res.surface} material={res.surfaceMaterial} receiveShadow />
      <mesh geometry={res.frontFace} material={res.frontMat} receiveShadow />
      <mesh geometry={res.sideFace} material={res.sideMat} receiveShadow />
    </group>
  );
}

const CHIP = "pointer-events-none hidden whitespace-nowrap rounded-sm bg-black/55 px-1 text-[10px] tabular-nums leading-tight text-white/80 md:inline";

function Label({ at, children, className = CHIP }: { at: [number, number, number]; children: ReactNode; className?: string }) {
  return (
    <group position={at}>
      <Html center zIndexRange={[10, 0]}>
        <span className={className}>{children}</span>
      </Html>
    </group>
  );
}

const BUBBLE = "pointer-events-none hidden whitespace-nowrap rounded-full border border-white/15 bg-black/65 px-2.5 py-1 text-[11px] font-medium text-white md:inline";
const TAG = "ml-1.5 rounded-full bg-[#f0c090] px-1.5 py-px text-[9px] font-semibold uppercase tracking-wider text-[#2a1d10]";

function DepthLabels({ labels }: { labels: SceneText }) {
  return (
    <group>
      <Label at={[-W + 2.2, -0.4 * DEPTH_SCALE, 0.1]}>
        <span className="text-[#f6c08a]">{labels.depth(40)}</span>
      </Label>
      <Label at={[-W + 2.2, -1 * DEPTH_SCALE, 0.1]}>{labels.depth(100)}</Label>
      <Label at={[W + 0.1, -DRY_WATER_M * DEPTH_SCALE, -BLOCK_D + 3]}>
        <span className="text-[#9fd3f5]">{labels.waterLine}</span>
      </Label>
    </group>
  );
}

// --- Benda-benda sederhana -------------------------------------------------------

function House({ x, z, color = "#e9dcc3" }: { x: number; z: number; color?: string }) {
  return (
    <group position={[x, 0, z]}>
      <mesh position={[0, 2.3, 0]} castShadow receiveShadow>
        <boxGeometry args={[7, 4.6, 6]} />
        <meshStandardMaterial color={color} roughness={0.85} />
      </mesh>
      <mesh position={[0, 4.6 + 1.4, 0]} rotation={[0, Math.PI / 4, 0]} scale={[1, 1, 0.86]} castShadow>
        <coneGeometry args={[5.4, 2.8, 4]} />
        <meshStandardMaterial color="#8c3b2a" roughness={0.8} flatShading />
      </mesh>
      <mesh position={[1.4, 1.2, 3.02]}>
        <boxGeometry args={[1.3, 2.4, 0.05]} />
        <meshStandardMaterial color="#4a3620" />
      </mesh>
      <mesh position={[-1.6, 2.6, 3.02]}>
        <boxGeometry args={[1.4, 1.1, 0.05]} />
        <meshStandardMaterial color="#2c3a44" roughness={0.3} />
      </mesh>
    </group>
  );
}

function Tree({ x, z, size = 1 }: { x: number; z: number; size?: number }) {
  return (
    <group position={[x, 0, z]} scale={size}>
      <mesh position={[0, 1.4, 0]} castShadow>
        <cylinderGeometry args={[0.25, 0.35, 2.8, 6]} />
        <meshStandardMaterial color="#4a3620" roughness={0.9} />
      </mesh>
      <mesh position={[0, 3.9, 0]} castShadow>
        <icosahedronGeometry args={[2, 1]} />
        <meshStandardMaterial color="#4f7d3a" roughness={0.85} flatShading />
      </mesh>
    </group>
  );
}

function Person({ x, z, color, face = 0 }: { x: number; z: number; color: string; face?: number }) {
  return (
    <group position={[x, 0, z]} rotation={[0, face, 0]}>
      <mesh position={[0, 0.8, 0]} castShadow>
        <cylinderGeometry args={[0.38, 0.42, 1.6, 10]} />
        <meshStandardMaterial color="#3b3f46" roughness={0.8} />
      </mesh>
      <mesh position={[0, 2.25, 0]} castShadow>
        <cylinderGeometry args={[0.55, 0.48, 1.4, 10]} />
        <meshStandardMaterial color={color} roughness={0.8} />
      </mesh>
      <mesh position={[0, 3.3, 0]} castShadow>
        <sphereGeometry args={[0.45, 14, 10]} />
        <meshStandardMaterial color="#b9825a" roughness={0.7} />
      </mesh>
    </group>
  );
}

/** Tumpukan daun atau ranting: beberapa gumpal pipih. */
function usePile(seed: number, count: number, spread: number, colors: readonly string[]) {
  return useMemo(() => {
    const rand = seeded(seed);
    const geom = new THREE.IcosahedronGeometry(1, 1);
    const mats = colors.map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.9, flatShading: true }));
    const lumps = Array.from({ length: count }, (_, i) => ({
      x: (rand() - 0.5) * spread,
      z: (rand() - 0.5) * spread * 0.8,
      y: rand() * 0.6,
      s: 0.7 + rand() * 0.6,
      m: i % mats.length,
    }));
    return { geom, mats, lumps };
  }, [seed, count, spread, colors]);
}

const LEAF_COLORS = ["#9a6a2c", "#7d5a26", "#b98b3a", "#6e6a2a"] as const;
const BRUSH_COLORS = ["#9b8a4c", "#8a6f3a", "#b0a060"] as const;
const CHAR = new THREE.Color("#1d1611");

// --- Babak 01: halaman -------------------------------------------------------------

/**
 * Detik sejak pilihan terakhir (`key`). Memakai jam peramban, bukan jam
 * kanvas: jam kanvas diulang dari nol tiap kali PerformanceGuard mengganti
 * cara render, dan animasi yang sudah selesai akan terulang.
 */
function useClock(key: number | undefined) {
  const start = useRef<number | null>(null);
  useEffect(() => {
    start.current = null;
  }, [key]);
  return () => {
    const now = performance.now() / 1000;
    if (start.current === null) start.current = now;
    return now - start.current;
  };
}

function YardContent({ play, labels, showLabels, reducedMotion }: { play: YardPlay; labels: SceneText; showLabels: boolean; reducedMotion: boolean }) {
  const pile = usePile(3, 16, 3.4, LEAF_COLORS);
  useEffect(() => () => {
    pile.geom.dispose();
    for (const m of pile.mats) m.dispose();
  }, [pile]);
  const baseColors = useMemo(() => pile.mats.map((m) => m.color.clone()), [pile]);

  const flame = useRef<Level>({ value: 0 });
  const smoke = useRef<Level>({ value: 0 });
  const ember = useRef<Level>({ value: 0 });
  const pileGroup = useRef<THREE.Group>(null);
  const sack = useRef<THREE.Group>(null);
  const scar = useRef<THREE.Mesh>(null);
  const clock = useClock(play?.key);
  const [phase, setPhase] = useState({ heat: false, done: false });

  const BIN = { x: 12, z: -16 };

  useFrame(() => {
    const t = clock();
    const g = pileGroup.current;
    if (!g) return;
    const choice = play?.choice ?? null;
    let heat = false;
    let done = false;
    // Keadaan awal: tumpukan utuh di dekat bidang potong.
    g.position.set(PILE_AT.x, 0, PILE_AT.z);
    g.scale.setScalar(1);
    g.visible = true;
    flame.current.value = 0;
    smoke.current.value = 0;
    ember.current.value = 0;
    if (sack.current) sack.current.visible = false;
    if (scar.current) scar.current.visible = false;
    pile.mats.forEach((m, i) => m.color.copy(baseColors[i]));

    if (choice === "bakar") {
      const f = reducedMotion ? BURN_END : burnFrame(t);
      flame.current.value = f.flame;
      smoke.current.value = f.smoke * (1 - f.flame * 0.6);
      ember.current.value = f.ember;
      pile.mats.forEach((m, i) => m.color.copy(baseColors[i]).lerp(CHAR, f.char));
      g.scale.set(1, 1 - 0.65 * f.char, 1);
      if (scar.current) {
        scar.current.visible = true;
        (scar.current.material as THREE.MeshBasicMaterial).opacity = 0.75 * f.char;
      }
      heat = f.heatLabel;
      done = f.ember >= 1;
    } else if (choice === "kompos") {
      const k = reducedMotion ? 1 : compostFrame(t);
      g.position.set(PILE_AT.x + (BIN.x - PILE_AT.x) * k, 0.4 * Math.sin(Math.PI * k), PILE_AT.z + (BIN.z - PILE_AT.z) * k);
      g.scale.setScalar(1 - 0.35 * k);
      pile.mats.forEach((m, i) => m.color.copy(baseColors[i]).lerp(new THREE.Color("#3b2a18"), k));
      done = k >= 1;
    } else if (choice === "angkut") {
      const f = reducedMotion ? { bag: 1, away: 1 } : haulFrame(t);
      g.scale.setScalar(Math.max(0.001, 1 - f.bag));
      g.visible = f.bag < 1;
      if (sack.current) {
        sack.current.visible = f.away < 1;
        sack.current.position.set(PILE_AT.x + 0.6 + f.away * (W - PILE_AT.x + 4), 0, PILE_AT.z + 0.4);
        sack.current.scale.setScalar(Math.max(0.001, Math.min(1, f.bag * 1.2)));
      }
      done = f.away >= 1;
    }
    if (heat !== phase.heat || done !== phase.done) setPhase({ heat, done });
  });

  const top: [number, number, number] = [PILE_AT.x, 0.4, PILE_AT.z];
  const smokeSources = useMemo<[number, number, number][]>(() => [[PILE_AT.x, 0.6, PILE_AT.z]], []);
  const choice = play?.choice ?? null;
  return (
    <group>
      <House x={-10} z={-14} />
      <Tree x={-15} z={-5} size={0.9} />
      <Tree x={15} z={-6} size={0.8} />
      {/* Bak kompos di sudut halaman. */}
      <group position={[BIN.x, 0, BIN.z]}>
        {[
          [0, -1.6, 3.6, 0.2],
          [0, 1.6, 3.6, 0.2],
          [-1.7, 0, 0.2, 3.2],
          [1.7, 0, 0.2, 3.2],
        ].map(([x, z, w, d], i) => (
          <mesh key={i} position={[x, 0.6, z]} castShadow>
            <boxGeometry args={[w, 1.2, d]} />
            <meshStandardMaterial color="#7a5a32" roughness={0.9} />
          </mesh>
        ))}
      </group>
      <mesh ref={scar} position={[PILE_AT.x, 0.03, PILE_AT.z]} rotation={[-Math.PI / 2, 0, 0]} visible={false} renderOrder={1}>
        <circleGeometry args={[3, 32]} />
        <meshBasicMaterial color="#120d0a" transparent opacity={0} depthWrite={false} />
      </mesh>
      <group ref={pileGroup}>
        {pile.lumps.map((l, i) => (
          <mesh key={i} geometry={pile.geom} material={pile.mats[l.m]} position={[l.x, l.y + 0.3, l.z]} scale={[l.s, l.s * 0.6, l.s]} castShadow />
        ))}
      </group>
      <group ref={sack} visible={false}>
        {/* Karung sampah: badan berisi dan ikatan di atasnya. */}
        <mesh position={[0, 1, 0]} scale={[1.05, 1.15, 1]} castShadow>
          <cylinderGeometry args={[0.8, 1, 1.8, 10]} />
          <meshStandardMaterial color="#8f7a52" roughness={0.95} flatShading />
        </mesh>
        <mesh position={[0, 2.25, 0]} castShadow>
          <coneGeometry args={[0.55, 0.7, 8]} />
          <meshStandardMaterial color="#7a6644" roughness={0.95} flatShading />
        </mesh>
      </group>
      <Flame level={flame} position={top} size={5} reducedMotion={reducedMotion} />
      <Smoke level={smoke} sources={smokeSources} height={14} reducedMotion={reducedMotion} />
      <EmberPatch grow={ember} x={PILE_AT.x} width={8} depth={EMBER_DEPTH_M * DEPTH_SCALE} reducedMotion={reducedMotion} />
      {showLabels && choice === "bakar" && phase.heat && (
        <Label at={[PILE_AT.x - 5.5, 4.5, PILE_AT.z]} className={BUBBLE}>
          {labels.heat}
        </Label>
      )}
      {showLabels && choice === "bakar" && phase.done && (
        <Label at={[PILE_AT.x + 5.2, -EMBER_DEPTH_M * DEPTH_SCALE * 0.7, 0.1]} className={`${CHIP} text-[#ffb27a]`}>
          {labels.ember}
        </Label>
      )}
      {showLabels && choice === "kompos" && phase.done && <Label at={[BIN.x, 3, BIN.z]} className={BUBBLE}>{labels.compost}</Label>}
      {showLabels && choice === "angkut" && phase.done && <Label at={[PILE_AT.x, 2.5, PILE_AT.z]} className={BUBBLE}>{labels.haul}</Label>}
    </group>
  );
}

// --- Babak 02: lahan semak yang dibuka tanpa bakar -------------------------------------

/** Letak bedengan (z, satuan adegan). */
const BEDS = [-4.2, -8.6, -13, -17.4];
const BED_W = BLOCK_W - 6;
const BED_D = 2.6;

function FieldContent({
  steps,
  quality,
  labels,
  showLabels,
  reducedMotion,
}: {
  steps: number;
  quality: Quality;
  labels: SceneText;
  showLabels: boolean;
  reducedMotion: boolean;
}) {
  const res = useMemo(() => {
    const rand = seeded(11);
    const nBush = quality === "high" ? 70 : 45;
    const bushGeom = new THREE.IcosahedronGeometry(1, 0);
    const bushMat = new THREE.MeshStandardMaterial({ color: "#5f7a34", roughness: 0.9, flatShading: true });
    const bushes = new THREE.InstancedMesh(bushGeom, bushMat, nBush);
    const stumpGeom = new THREE.CylinderGeometry(0.18, 0.24, 0.6, 6);
    stumpGeom.translate(0, 0.3, 0);
    const stumpMat = new THREE.MeshStandardMaterial({ color: "#6b4a2a", roughness: 0.9 });
    const stumps = new THREE.InstancedMesh(stumpGeom, stumpMat, nBush);
    const spots = Array.from({ length: nBush }, () => ({
      x: -W + 2 + rand() * (BLOCK_W - 4),
      z: -1.8 - rand() * (BLOCK_D - 3),
      s: 0.9 + rand() * 0.8,
      r: rand() * Math.PI,
    }));
    const heapMat = new THREE.MeshStandardMaterial({ color: "#7d7a3a", roughness: 0.9, flatShading: true });
    const heaps = Array.from({ length: 9 }, (_, i) => ({ x: -W + 4 + (i % 3) * 13 + rand() * 3, z: -3.5 - Math.floor(i / 3) * 6 - rand() * 2, s: 1.6 + rand() * 0.6 }));
    const nChip = quality === "high" ? 320 : 200;
    const chipGeom = new THREE.BoxGeometry(0.5, 0.12, 0.18);
    const chipMat = new THREE.MeshStandardMaterial({ color: "#8a6a3c", roughness: 0.9 });
    const chips = new THREE.InstancedMesh(chipGeom, chipMat, nChip);
    const chipSpots = Array.from({ length: nChip }, () => {
      const bed = BEDS[Math.floor(rand() * BEDS.length)];
      return { x: -BED_W / 2 + rand() * BED_W, z: bed + (rand() - 0.5) * BED_D, r: rand() * Math.PI };
    });
    const nPlant = BEDS.length * 9;
    const plantGeom = new THREE.ConeGeometry(0.55, 1.6, 6);
    plantGeom.translate(0, 0.8, 0);
    const plantMat = new THREE.MeshStandardMaterial({ color: "#5aa83f", roughness: 0.8, flatShading: true });
    const plants = new THREE.InstancedMesh(plantGeom, plantMat, nPlant);
    for (const m of [bushes, stumps, chips, plants]) {
      m.castShadow = true;
      m.frustumCulled = false;
    }
    return { bushGeom, bushMat, bushes, stumpGeom, stumpMat, stumps, spots, heapMat, heaps, chipGeom, chipMat, chips, chipSpots, plantGeom, plantMat, plants, nPlant };
  }, [quality]);
  useEffect(
    () => () => {
      for (const g of [res.bushGeom, res.stumpGeom, res.chipGeom, res.plantGeom]) g.dispose();
      for (const m of [res.bushMat, res.stumpMat, res.heapMat, res.chipMat, res.plantMat]) m.dispose();
    },
    [res],
  );
  const heapGeom = useMemo(() => new THREE.IcosahedronGeometry(1, 1), []);
  useEffect(() => () => heapGeom.dispose(), [heapGeom]);

  // Kemajuan tiap langkah, disusul pelan agar perubahan lahannya terlihat.
  const stage = useRef([0, 0, 0, 0]);
  const heapRefs = useRef<(THREE.Mesh | null)[]>([]);
  const beds = useRef<THREE.Group>(null);
  const mulch = useRef<THREE.Group>(null);
  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const s = stage.current;
    for (let i = 0; i < 4; i++) {
      const want = steps > i ? 1 : 0;
      s[i] = reducedMotion ? want : THREE.MathUtils.damp(s[i], want, 3, dt);
    }
    const [p1, p2, p3, p4] = s;
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const v = new THREE.Vector3();
    const sc = new THREE.Vector3();
    res.spots.forEach((p, i) => {
      const bush = Math.max(0.001, 1 - p1);
      q.setFromEuler(new THREE.Euler(0, p.r, 0));
      m.compose(v.set(p.x, 0.7 * p.s * bush, p.z), q, sc.set(1.3 * p.s * bush, 1.1 * p.s * bush, 1.3 * p.s * bush));
      res.bushes.setMatrixAt(i, m);
      const stump = Math.max(0.001, p1 * (1 - p3));
      m.compose(v.set(p.x, 0, p.z), q, sc.set(stump, stump, stump));
      res.stumps.setMatrixAt(i, m);
    });
    res.bushes.instanceMatrix.needsUpdate = true;
    res.stumps.instanceMatrix.needsUpdate = true;
    res.heaps.forEach((h, i) => {
      const mesh = heapRefs.current[i];
      if (!mesh) return;
      const k = Math.max(0.001, p1 * (1 - p2));
      mesh.scale.set(h.s * 1.5 * k, h.s * 0.55 * k, h.s * k);
    });
    const chip = Math.max(0.001, p2 * (1 - p3));
    res.chipSpots.forEach((c, i) => {
      q.setFromEuler(new THREE.Euler(0, c.r, 0));
      m.compose(v.set(c.x, 0.08, c.z), q, sc.set(chip, chip, chip));
      res.chips.setMatrixAt(i, m);
    });
    res.chips.instanceMatrix.needsUpdate = true;
    if (beds.current) {
      beds.current.scale.set(1, Math.max(0.001, p3), 1);
      beds.current.visible = p3 > 0.01;
    }
    if (mulch.current) {
      mulch.current.visible = p4 > 0.01;
      mulch.current.scale.set(1, Math.max(0.001, p4), 1);
    }
    let k = 0;
    for (const bz of BEDS) {
      for (let j = 0; j < 9; j++) {
        const x = -BED_W / 2 + 1.6 + (j * (BED_W - 3.2)) / 8;
        const g = Math.max(0.001, p4);
        m.compose(v.set(x, 0.95, bz), q.identity(), sc.set(g, g, g));
        res.plants.setMatrixAt(k++, m);
      }
    }
    res.plants.instanceMatrix.needsUpdate = true;
  });

  return (
    <group>
      <primitive object={res.bushes} />
      <primitive object={res.stumps} />
      {res.heaps.map((h, i) => (
        <mesh
          key={i}
          ref={(el) => {
            heapRefs.current[i] = el;
          }}
          geometry={heapGeom}
          material={res.heapMat}
          position={[h.x, 0.3, h.z]}
          scale={0.001}
          castShadow
        />
      ))}
      <primitive object={res.chips} />
      {/* Bedengan: sisa tumbuhan ditimbun, tanahnya dicangkul dan dipadatkan. */}
      <group ref={beds} visible={false}>
        {BEDS.map((z) => (
          <mesh key={z} position={[0, 0.4, z]} castShadow receiveShadow>
            <boxGeometry args={[BED_W, 0.8, BED_D]} />
            <meshStandardMaterial color="#3a2a1c" roughness={0.95} />
          </mesh>
        ))}
      </group>
      <group ref={mulch} visible={false} position={[0, 0.8, 0]}>
        {BEDS.map((z) => (
          <mesh key={z} position={[0, 0.06, z]} receiveShadow>
            <boxGeometry args={[BED_W - 0.2, 0.12, BED_D - 0.2]} />
            <meshStandardMaterial color="#c9a65a" roughness={0.95} />
          </mesh>
        ))}
      </group>
      <primitive object={res.plants} />
      {showLabels && steps >= 4 && (
        <Label at={[W - 6, 5, -BLOCK_D / 2]} className={BUBBLE}>
          {labels.noSmoke}
        </Label>
      )}
    </group>
  );
}

// --- Babak 03: lahan kosong tetangga ------------------------------------------------

function LotContent({
  response,
  labels,
  showLabels,
  reducedMotion,
}: {
  response: { value: NeighborResponse; key: number } | null;
  labels: SceneText;
  showLabels: boolean;
  reducedMotion: boolean;
}) {
  const res = useMemo(() => {
    const rand = seeded(23);
    const n = 38;
    const geom = new THREE.IcosahedronGeometry(1, 0);
    const mat = new THREE.MeshStandardMaterial({ color: "#a8955a", roughness: 0.95, flatShading: true });
    const bushes = new THREE.InstancedMesh(geom, mat, n);
    bushes.castShadow = true;
    const spots = Array.from({ length: n }, () => ({ x: 1 + rand() * (W - 3), z: -2 - rand() * (BLOCK_D - 4), s: 0.8 + rand() * 0.7 }));
    const m = new THREE.Matrix4();
    spots.forEach((p, i) => {
      m.compose(new THREE.Vector3(p.x, 0.6 * p.s, p.z), new THREE.Quaternion(), new THREE.Vector3(1.2 * p.s, 1 * p.s, 1.2 * p.s));
      bushes.setMatrixAt(i, m);
    });
    return { geom, mat, bushes };
  }, []);
  useEffect(
    () => () => {
      res.geom.dispose();
      res.mat.dispose();
    },
    [res],
  );
  const pile = usePile(5, 14, 3.6, BRUSH_COLORS);
  useEffect(() => () => {
    pile.geom.dispose();
    for (const m of pile.mats) m.dispose();
  }, [pile]);
  const pileBase = useMemo(() => pile.mats.map((m) => m.color.clone()), [pile]);
  const bushBase = useMemo(() => res.mat.color.clone(), [res]);

  const smoke = useRef<Level>({ value: 0 });
  const ember = useRef<Level>({ value: 0 });
  const scar = useRef<THREE.Mesh>(null);
  const rt = useRef<THREE.Group>(null);
  const clock = useClock(response?.key);
  const [arrived, setArrived] = useState(false);
  const kind = response?.value ?? null;

  const RT_FROM = { x: -W - 2, z: -9 };
  const RT_TO = { x: -1.5, z: -7.5 };

  useFrame(() => {
    const t = clock();
    const k = kind === "diam" ? (reducedMotion ? 1 : Math.min(1, t / 1.4)) : 0;
    // Esok hari: semak menghitam, tanah berasap, bara di bawah tumpukan.
    res.mat.color.copy(bushBase).lerp(CHAR, k);
    pile.mats.forEach((m, i) => m.color.copy(pileBase[i]).lerp(CHAR, k));
    smoke.current.value = k;
    ember.current.value = k;
    if (scar.current) {
      scar.current.visible = k > 0;
      (scar.current.material as THREE.MeshBasicMaterial).opacity = 0.7 * k;
    }
    if (rt.current) {
      const w = kind === "lapor" ? (reducedMotion ? 1 : Math.min(1, t / 2.4)) : 0;
      rt.current.visible = kind === "lapor";
      rt.current.position.set(RT_FROM.x + (RT_TO.x - RT_FROM.x) * w, 0, RT_FROM.z + (RT_TO.z - RT_FROM.z) * w);
      const done = w >= 1;
      if (done !== arrived) setArrived(done);
    }
  });

  const smokeSources = useMemo<[number, number, number][]>(
    () => [
      [LOT_PILE_AT.x, 0.4, LOT_PILE_AT.z],
      [11, 0.3, -9],
      [5, 0.3, -14],
    ],
    [],
  );

  return (
    <group>
      <House x={-11} z={-13} color="#d9e2df" />
      <primitive object={res.bushes} />
      <mesh ref={scar} position={[8.5, 0.03, -BLOCK_D / 2 + 1]} rotation={[-Math.PI / 2, 0, 0]} visible={false} renderOrder={1}>
        <planeGeometry args={[W - 1, BLOCK_D - 3]} />
        <meshBasicMaterial color="#120d0a" transparent opacity={0} depthWrite={false} />
      </mesh>
      <group position={[LOT_PILE_AT.x, 0, LOT_PILE_AT.z]}>
        {pile.lumps.map((l, i) => (
          <mesh key={i} geometry={pile.geom} material={pile.mats[l.m]} position={[l.x, l.y + 0.3, l.z]} scale={[l.s, l.s * 0.7, l.s]} castShadow />
        ))}
      </group>
      {/* Tetangga di depan rumahnya, menghadap lahan kosong. */}
      <Person x={-4.5} z={-5} color="#3d6fa8" face={Math.PI / 2} />
      {kind === "tegur" && <Person x={-1.2} z={-3} color="#e08a3c" face={-Math.PI / 2} />}
      <group ref={rt} visible={false}>
        <Person x={0} z={0} color="#2f6b4f" face={Math.PI / 2} />
      </group>
      <Smoke level={smoke} sources={smokeSources} height={13} reducedMotion={reducedMotion} />
      <EmberPatch grow={ember} x={LOT_PILE_AT.x} width={8} depth={EMBER_DEPTH_M * DEPTH_SCALE} reducedMotion={reducedMotion} />
      {showLabels && (
        <Label at={[-4.5, 5, -5]} className={CHIP}>
          {labels.neighbor}
        </Label>
      )}
      {showLabels && kind === "diam" && (
        <Label at={[8, 9, -8]} className={BUBBLE}>
          {labels.nextDay}
          <span className={TAG}>{labels.reasoning}</span>
        </Label>
      )}
      {showLabels && kind === "diam" && (
        <Label at={[LOT_PILE_AT.x + 5.2, -EMBER_DEPTH_M * DEPTH_SCALE * 0.7, 0.1]} className={`${CHIP} text-[#ffb27a]`}>
          {labels.ember}
        </Label>
      )}
      {showLabels && kind === "tegur" && (
        <Label at={[-4.5, 7, -5]} className={BUBBLE}>
          {labels.asks}
          <span className={TAG}>{labels.reasoning}</span>
        </Label>
      )}
      {showLabels && kind === "lapor" && arrived && (
        <Label at={[RT_TO.x, 7, RT_TO.z]} className={BUBBLE}>
          {labels.rt}
          <span className={TAG}>{labels.reasoning}</span>
        </Label>
      )}
    </group>
  );
}
