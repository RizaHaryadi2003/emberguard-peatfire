"use client";

import { Suspense, useEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from "react";
import * as THREE from "three";
import { Canvas, useFrame, useLoader } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { PEAT_LAYERS } from "@/lib/model/peat";
import { seeded } from "@/lib/random";
import type { NeighborResponse, YardChoice } from "@/lib/model/noBurn";
import PerformanceGuard from "@/components/modul/shared/scene/PerformanceGuard";
import SkyLighting from "@/components/modul/shared/scene/SkyLighting";
import Backdrop from "@/components/modul/shared/scene/Backdrop";
import PerspectiveFit from "@/components/modul/shared/scene/PerspectiveFit";
import { DRAG_SURFACE, DragYaw, useDragYaw } from "@/components/modul/shared/scene/DragYaw";
import { DIORAMA_EXPOSURE, DIORAMA_HEMISPHERE, PEAT_LAYER_TINT, QUALITY_PROFILE, WET_DARKEN, type Quality } from "@/components/modul/shared/scene/dioramaConstants";
import { createNoiseTexture } from "@/components/modul/kanal/scene/transectMaterial";
import { createBottomCap, createRimBand, createTopSurface, createWallSlice } from "./yardSlab";
import { softenBody } from "@/components/modul/bara/scene/macroTint";
import type { TanpaApiDict } from "@/config/i18n/id/modul/tanpa-api";
import { EmberPatch, Flame, Smoke, type Level } from "./Effects";
import { Person as PersonBody, RESIDENT, STRIDE_PER_METER, createPose, type Outfit, type Pose } from "@/components/modul/tanah-berasap/scene/People";
import { CompostMound, LeafPile, Sack, StiltHouse, WallRoots, YardPlants, usePileMaterials, useShrubSet, useYardKit, type Clearing, type YardKit } from "./YardProps";
import type { Spot } from "@/components/modul/shared/scene/props/PlantSet";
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
  PLAN_SCALE,
  SHOWN_DEPTH_M,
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

/**
 * Sudut pandang: sama seperti sebelumnya (serong kanan depan, agak dari atas),
 * tetapi dengan kamera perspektif dan bidang pandang Modul Bara, sehingga
 * halaman terlihat sebagai diorama, bukan gambar isometrik.
 */
const CAMERA_ELEVATION = (26 * Math.PI) / 180;
const CAMERA_AZIMUTH = (30 * Math.PI) / 180;
const CAMERA_FOV = 34;
const CAMERA_FAR = 4000;
const WORLD_SCALE = 8;

const W = BLOCK_W / 2;

/** Kotak isi yang harus masuk gambar: bongkahan dan pohon-pohon di atasnya. */
const CONTENT_CORNERS = Array.from(
  { length: 8 },
  (_, i) => new THREE.Vector3(i & 1 ? W : -W, i & 2 ? 7 : BASE_Y, i & 4 ? 0 : -BLOCK_D),
);
const CAMERA_TARGET = new THREE.Vector3(0, BASE_Y * 0.35, -BLOCK_D / 2);
const CAMERA_DIRECTION = new THREE.Vector3(
  Math.sin(CAMERA_AZIMUTH) * Math.cos(CAMERA_ELEVATION),
  Math.sin(CAMERA_ELEVATION),
  Math.cos(CAMERA_AZIMUTH) * Math.cos(CAMERA_ELEVATION),
);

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

  // Bongkahan bisa diputar sedikit dengan menyeret, seperti modul 3D lain.
  const drag = useDragYaw();

  return (
    <div className={DRAG_SURFACE} {...drag.handlers}>
    <Canvas
      dpr={[1, maxDpr]}
      frameloop={active ? "always" : "never"}
      camera={{ fov: CAMERA_FOV, near: 1, far: CAMERA_FAR, position: [60, 40, 80] }}
      gl={{ antialias: profile.antialias, powerPreference: "default" }}
      shadows={profile.softShadow ? "percentage" : "basic"}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = DIORAMA_EXPOSURE;
      }}
      fallback={<p className="p-6 text-sm text-white/70">{noWebgl}</p>}
    >
      <PerspectiveFit corners={CONTENT_CORNERS} target={CAMERA_TARGET} direction={CAMERA_DIRECTION} fov={CAMERA_FOV} hook={!showLabels} startDistance={90} />
      <PerformanceGuard maxDpr={maxDpr} onOverload={onOverload} />
      <SkyLighting stateRef={atmosphere} quality={quality} worldScale={WORLD_SCALE} backgroundDim={0.3} />
      <hemisphereLight args={DIORAMA_HEMISPHERE} />
      <Suspense fallback={null}>
        <Backdrop />
      </Suspense>
      <Suspense fallback={null}>
        <DragYaw state={drag.state} pivot={[0, 0, -BLOCK_D / 2]}>
          <Scene act={act} yard={yard} steps={steps} response={response} quality={quality} labels={labels} showLabels={showLabels} reducedMotion={reducedMotion} />
        </DragYaw>
        <ReadySignal onReady={onReady} />
      </Suspense>
    </Canvas>
    </div>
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
  const kit = useYardKit(quality);

  return (
    <group>
      <Block tex={tex} act={act} />
      <WallRoots quality={quality} />
      {showLabels && <DepthLabels labels={labels} />}
      {act === 0 && <YardContent kit={kit} play={yard} labels={labels} showLabels={showLabels} reducedMotion={reducedMotion} />}
      {act === 1 && <FieldContent kit={kit} steps={steps} quality={quality} labels={labels} showLabels={showLabels} reducedMotion={reducedMotion} />}
      {act === 2 && <LotContent kit={kit} response={response} labels={labels} showLabels={showLabels} reducedMotion={reducedMotion} />}
    </group>
  );
}

// --- Bongkahan ---------------------------------------------------------------------

/** Kedalaman batas fibrik–hemik (m). */
const FIBRIC_BOTTOM_M = PEAT_LAYERS[0].bottom;

/**
 * Bongkahan bersudut membulat dengan dinding bertekstur lapisan seperti Modul
 * Bara: fibrik dan hemik kering di atas muka air, hemik basah (gelap, sedikit
 * berkilap) di bawahnya. Garis biru muka air dan garis jingga batas 40 cm
 * melingkari dinding.
 */
function Block({ tex, act }: { tex: Textures; act: number }) {
  const res = useMemo(() => {
    const layerMaterial = (i: number, wet: boolean) => {
      const tint = new THREE.Color(...PEAT_LAYER_TINT[PEAT_LAYERS[i].id]);
      const material = new THREE.MeshStandardMaterial({
        map: tex.colors[i],
        normalMap: tex.normals[i],
        color: wet ? tint.multiplyScalar(WET_DARKEN) : tint,
        roughness: wet ? 0.62 : 0.96,
        envMapIntensity: wet ? 0.45 : 1,
        normalScale: new THREE.Vector2(wet ? 0.9 : 1.4, wet ? 0.9 : 1.4),
        vertexColors: true,
      });
      // Bercak rona selebar puluhan sentimeter, sama seperti Modul Saat Tanah Berasap.
      softenBody(material, false, PLAN_SCALE);
      return material;
    };
    const slices = [
      { geom: createWallSlice(0, FIBRIC_BOTTOM_M, { wavyTop: false, wavyBottom: true }), mat: layerMaterial(0, false) },
      { geom: createWallSlice(FIBRIC_BOTTOM_M, DRY_WATER_M, { wavyTop: true, wavyBottom: false }), mat: layerMaterial(1, false) },
      { geom: createWallSlice(DRY_WATER_M, SHOWN_DEPTH_M, { wavyTop: false, wavyBottom: false }), mat: layerMaterial(1, true) },
    ];
    const water = new THREE.MeshBasicMaterial({ color: "#8fd8ff", transparent: true, opacity: 0.9, toneMapped: false, side: THREE.DoubleSide });
    const limit = new THREE.MeshBasicMaterial({ color: "#f0a050", transparent: true, opacity: 0.85, toneMapped: false, side: THREE.DoubleSide });
    const bands = [
      { geom: createRimBand(DRY_WATER_M, 0.07), mat: water },
      { geom: createRimBand(0.4, 0.045), mat: limit },
    ];
    const surface = createTopSurface();
    const surfaceMaterial = new THREE.MeshStandardMaterial({ map: tex.ground, normalMap: tex.groundNormal, roughness: 0.95, normalScale: new THREE.Vector2(1.2, 1.2) });
    const bottom = createBottomCap();
    const bottomMaterial = new THREE.MeshStandardMaterial({ color: "#2a2018", roughness: 1 });
    return { slices, bands, surface, surfaceMaterial, bottom, bottomMaterial };
  }, [tex]);
  useEffect(
    () => () => {
      for (const p of [...res.slices, ...res.bands]) {
        p.geom.dispose();
        p.mat.dispose();
      }
      for (const g of [res.surface, res.bottom]) g.dispose();
      for (const m of [res.surfaceMaterial, res.bottomMaterial]) m.dispose();
    },
    [res],
  );
  useEffect(() => {
    res.surfaceMaterial.color.copy(SURFACE_TINT[act] ?? SURFACE_TINT[0]);
  }, [res, act]);

  return (
    <group>
      <mesh geometry={res.surface} material={res.surfaceMaterial} receiveShadow />
      {res.slices.map((p, i) => (
        <mesh key={i} geometry={p.geom} material={p.mat} castShadow receiveShadow />
      ))}
      {res.bands.map((p, i) => (
        <mesh key={i} geometry={p.geom} material={p.mat} />
      ))}
      <mesh geometry={res.bottom} material={res.bottomMaterial} />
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

/** Pakaian warga di adegan ini: baju berwarna, celana gelap. */
function outfitOf(shirt: string): Outfit {
  return { ...RESIDENT, shirt };
}

/** Skala orang (satuan adegan per meter tubuh), setara dengan rumah dan pohon. */
const PERSON_SCALE = 2.2;

/**
 * Orang: tubuh beranggota yang sama dengan Modul Saat Tanah Berasap, bernapas
 * pelan dan sesekali menoleh saat berdiri. `pose` diisi dari luar bila orang
 * itu berjalan (ketua RT yang datang).
 */
function Person({ x, z, color, face = 0, pose }: { x: number; z: number; color: string; face?: number; pose?: RefObject<Pose> }) {
  const outfit = useMemo(() => outfitOf(color), [color]);
  const still = useRef<Pose>(createPose());
  return (
    <group position={[x, 0, z]} rotation={[0, face, 0]} scale={PERSON_SCALE}>
      <PersonBody outfit={outfit} pose={pose ?? still} />
    </group>
  );
}

/** Pengali warna tumpukan dan semak yang terbakar: hampir hitam. */
const CHAR = new THREE.Color(0.16, 0.13, 0.11);
/** Pengali warna semak kering lahan kosong: sedikit diredupkan agar tidak pucat. */
const DRY_BUSH = new THREE.Color(0.82, 0.74, 0.56);
/** Pengali warna daun yang sudah menjadi kompos: cokelat tua. */
const COMPOST = new THREE.Color(0.5, 0.38, 0.27);

/** Tempat di halaman Babak 01 yang tidak ditumbuhi rumput. */
const YARD_CLEAR: readonly Clearing[] = [
  { x: -10, z: -14, r: 6.5 },
  { x: 0, z: -2.4, r: 4 },
];

/** Ukuran tumpukan kecil di Babak 02 dan 03 (Babak 01 memakai tumpukan besar bawaan). */
const SMALL_PILE: [number, number, number] = [5.2, 3.8, 5.2];

/** Letak tiga karung daun relatif terhadap tumpukan (x, z, putaran). */
const SACK_SPOTS: readonly [number, number, number][] = [
  [-1.5, 0.3, 0.4],
  [0.2, -0.5, -0.3],
  [1.7, 0.4, 1.1],
];
const YARD_TREES: readonly [number, number, number][] = [
  [-15.5, -4.5, 9.5],
  [15.5, -6, 8.5],
];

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

function YardContent({ kit, play, labels, showLabels, reducedMotion }: { kit: YardKit; play: YardPlay; labels: SceneText; showLabels: boolean; reducedMotion: boolean }) {
  const pile = usePileMaterials();

  const flame = useRef<Level>({ value: 0 });
  const smoke = useRef<Level>({ value: 0 });
  const ember = useRef<Level>({ value: 0 });
  const pileGroup = useRef<THREE.Group>(null);
  const sacks = useRef<THREE.Group>(null);
  const mound = useRef<THREE.Group>(null);
  const pit = useRef<THREE.Mesh>(null);
  const scar = useRef<THREE.Mesh>(null);
  const clock = useClock(play?.key);
  const [phase, setPhase] = useState({ heat: false, done: false });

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
    if (sacks.current) sacks.current.visible = false;
    if (mound.current) mound.current.visible = false;
    if (pit.current) pit.current.visible = false;
    if (scar.current) scar.current.visible = false;
    pile.leaf.color.copy(pile.base);
    pile.wood.color.set(1, 1, 1);

    if (choice === "bakar") {
      const f = reducedMotion ? BURN_END : burnFrame(t);
      flame.current.value = f.flame;
      smoke.current.value = f.smoke * (1 - f.flame * 0.6);
      ember.current.value = f.ember;
      pile.leaf.color.copy(pile.base).lerp(CHAR, f.char);
      pile.wood.color.set(1, 1, 1).lerp(CHAR, f.char);
      g.scale.set(1, 1 - 0.65 * f.char, 1);
      if (scar.current) {
        scar.current.visible = true;
        (scar.current.material as THREE.MeshBasicMaterial).opacity = 0.75 * f.char;
      }
      heat = f.heatLabel;
      done = f.ember >= 1;
    } else if (choice === "kompos") {
      const k = reducedMotion ? 1 : compostFrame(t);
      // Daun ditimbun di lubangnya sendiri: tumpukan merendah, menggelap, lalu
      // tertutup gundukan kompos cokelat kehitaman.
      g.scale.set(1 - 0.15 * k, Math.max(0.001, 1 - 0.85 * k), 1 - 0.15 * k);
      g.visible = k < 1;
      pile.leaf.color.copy(pile.base).lerp(COMPOST, k);
      if (pit.current) {
        pit.current.visible = true;
        (pit.current.material as THREE.MeshBasicMaterial).opacity = 0.85 * Math.min(1, k * 2);
      }
      if (mound.current) {
        const m = Math.max(0, (k - 0.3) / 0.7);
        mound.current.visible = m > 0;
        mound.current.position.set(PILE_AT.x, 0, PILE_AT.z);
        mound.current.scale.set(3.9, 3.2 * Math.max(0.001, m), 4.4);
      }
      done = k >= 1;
    } else if (choice === "angkut") {
      const f = reducedMotion ? { bag: 1, away: 1 } : haulFrame(t);
      g.scale.setScalar(Math.max(0.001, 1 - f.bag));
      g.visible = f.bag < 1;
      if (sacks.current) {
        // Karung muncul selagi tumpukan mengecil, lalu dirapikan berjajar.
        sacks.current.visible = f.bag > 0;
        sacks.current.position.set(PILE_AT.x, 0, PILE_AT.z);
        sacks.current.scale.setScalar(Math.max(0.001, Math.min(1, f.bag * 1.2)));
        sacks.current.children.forEach((c, i) => {
          const [x, z] = SACK_SPOTS[i];
          c.position.set(x * (1 + 0.25 * f.away), 0, z * (1 - 0.6 * f.away));
        });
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
      <StiltHouse kit={kit} x={-10} z={-14} yaw={0.12} />
      <YardPlants kit={kit} avoid={YARD_CLEAR} trees={YARD_TREES} palm={[4.5, -18]} banana={[-3.5, -11.5]} grass={520} dry={0.55} />
      <mesh ref={scar} position={[PILE_AT.x, 0.03, PILE_AT.z]} rotation={[-Math.PI / 2, 0, 0]} visible={false} renderOrder={1}>
        <circleGeometry args={[3, 32]} />
        <meshBasicMaterial color="#120d0a" transparent opacity={0} depthWrite={false} />
      </mesh>
      <group ref={pileGroup}>
        <LeafPile kit={kit} mats={pile} />
      </group>
      {/* Kompos: lubang dangkal tempat daun ditimbun, lalu gundukan kompos di atasnya. */}
      <mesh ref={pit} position={[PILE_AT.x, 0.04, PILE_AT.z]} rotation={[-Math.PI / 2, 0, 0]} visible={false} renderOrder={1}>
        <circleGeometry args={[3.4, 40]} />
        <meshBasicMaterial color="#2a1c12" transparent opacity={0} depthWrite={false} />
      </mesh>
      <group ref={mound} visible={false}>
        <CompostMound kit={kit} />
      </group>
      {/* Angkut: karung goni berisi daun menggantikan tumpukan, siap diangkut. */}
      <group ref={sacks} visible={false}>
        {SACK_SPOTS.map(([x, z, yaw], i) => (
          <group key={i} position={[x, 0, z]} rotation={[0, yaw, 0]}>
            <Sack kit={kit} />
          </group>
        ))}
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
      {showLabels && choice === "kompos" && phase.done && <Label at={[PILE_AT.x, 3.2, PILE_AT.z]} className={BUBBLE}>{labels.compost}</Label>}
      {showLabels && choice === "angkut" && phase.done && <Label at={[PILE_AT.x, 3.6, PILE_AT.z]} className={BUBBLE}>{labels.haul}</Label>}
    </group>
  );
}

// --- Babak 02: lahan semak yang dibuka tanpa bakar -------------------------------------

/** Letak bedengan (z, satuan adegan). */
const BEDS = [-4.2, -8.6, -13, -17.4];
const BED_W = BLOCK_W - 6;
const BED_D = 2.6;

function FieldContent({
  kit,
  steps,
  quality,
  labels,
  showLabels,
  reducedMotion,
}: {
  kit: YardKit;
  steps: number;
  quality: Quality;
  labels: SceneText;
  showLabels: boolean;
  reducedMotion: boolean;
}) {
  const res = useMemo(() => {
    const rand = seeded(11);
    const nBush = quality === "high" ? 70 : 45;
    // Semak: helai-helai daun kecil (props/plants.ts), bukan bola.
    const shrubSpots: Spot[] = [];
    const spots = Array.from({ length: nBush }, () => {
      const p = { x: -W + 2 + rand() * (BLOCK_W - 4), z: -1.8 - rand() * (BLOCK_D - 3), s: 0.9 + rand() * 0.8, r: rand() * Math.PI };
      shrubSpots.push({ x: p.x, y: 0, z: p.z, scale: 2.2 * p.s, yaw: p.r, variant: shrubSpots.length % 3, spread: 1.25 });
      return p;
    });
    // Tunggul berserat kayu.
    const stumpGeom = new THREE.CylinderGeometry(0.18, 0.24, 0.6, 14);
    stumpGeom.translate(0, 0.3, 0);
    const stumpMat = new THREE.MeshStandardMaterial({ color: "#7a5434", map: kit.wood, roughness: 0.9 });
    const stumps = new THREE.InstancedMesh(stumpGeom, stumpMat, nBush);
    const heaps = Array.from({ length: 9 }, (_, i) => ({ x: -W + 4 + (i % 3) * 13 + rand() * 3, z: -3.5 - Math.floor(i / 3) * 6 - rand() * 2, s: 0.85 + rand() * 0.3 }));
    const nChip = quality === "high" ? 320 : 200;
    // Serpihan cacahan: balok kecil bertepi membulat, bukan kotak bersudut tajam.
    const chipGeom = new RoundedBoxGeometry(0.5, 0.12, 0.18, 2, 0.05);
    const chipMat = new THREE.MeshStandardMaterial({ color: "#8a6a3c", map: kit.wood, roughness: 0.9 });
    const chips = new THREE.InstancedMesh(chipGeom, chipMat, nChip);
    const chipSpots = Array.from({ length: nChip }, () => {
      const bed = BEDS[Math.floor(rand() * BEDS.length)];
      return { x: -BED_W / 2 + rand() * BED_W, z: bed + (rand() - 0.5) * BED_D, r: rand() * Math.PI };
    });
    // Bibit di bedengan: semak kecil hijau segar.
    const seedlingSpots: Spot[] = [];
    BEDS.forEach((bz) => {
      for (let j = 0; j < 9; j++) {
        seedlingSpots.push({ x: -BED_W / 2 + 1.6 + (j * (BED_W - 3.2)) / 8, y: 0.95, z: bz, scale: 1.5, yaw: j * 1.3, variant: j % 3, spread: 1 });
      }
    });
    for (const m of [stumps, chips]) {
      m.castShadow = true;
      m.frustumCulled = false;
    }
    return { stumpGeom, stumpMat, stumps, spots, shrubSpots, heaps, chipGeom, chipMat, chips, chipSpots, seedlingSpots };
  }, [quality, kit]);
  useEffect(
    () => () => {
      for (const g of [res.stumpGeom, res.chipGeom]) g.dispose();
      for (const m of [res.stumpMat, res.chipMat]) m.dispose();
    },
    [res],
  );
  const shrubs = useShrubSet(res.shrubSpots, 0, kit.detail);
  const seedlings = useShrubSet(res.seedlingSpots, 0, kit.detail * 0.6);
  // Bedengan dan mulsa bertepi membulat seperti tanah yang ditimbun dan dirapikan
  // dengan cangkul, bukan balok bersudut siku.
  const bedGeom = useMemo(() => new RoundedBoxGeometry(BED_W, 0.8, BED_D, 4, 0.35), []);
  const mulchGeom = useMemo(() => new RoundedBoxGeometry(BED_W - 0.2, 0.12, BED_D - 0.2, 2, 0.05), []);
  useEffect(
    () => () => {
      bedGeom.dispose();
      mulchGeom.dispose();
    },
    [bedGeom, mulchGeom],
  );
  // Timbunan sisa tebasan: tumpukan daun dan ranting yang masih kehijauan.
  const heapMats = usePileMaterials("#c8c890");

  // Kemajuan tiap langkah, disusul pelan agar perubahan lahannya terlihat.
  const stage = useRef([0, 0, 0, 0]);
  const heapRefs = useRef<(THREE.Group | null)[]>([]);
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
    const bush = Math.max(0, 1 - p1);
    shrubs.set.update(() => ({ grow: bush }));
    res.spots.forEach((p, i) => {
      q.setFromEuler(new THREE.Euler(0, p.r, 0));
      const stump = Math.max(0.001, p1 * (1 - p3));
      m.compose(v.set(p.x, 0, p.z), q, sc.set(stump, stump, stump));
      res.stumps.setMatrixAt(i, m);
    });
    res.stumps.instanceMatrix.needsUpdate = true;
    res.heaps.forEach((h, i) => {
      const mesh = heapRefs.current[i];
      if (!mesh) return;
      const k = Math.max(0.001, p1 * (1 - p2));
      mesh.scale.set(h.s * k, h.s * k, h.s * k);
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
    seedlings.set.update(() => ({ grow: Math.max(0, p4) }));
  });

  return (
    <group>
      <primitive object={shrubs.set.group} />
      <primitive object={res.stumps} />
      {res.heaps.map((h, i) => (
        <group
          key={i}
          ref={(el) => {
            heapRefs.current[i] = el;
          }}
          position={[h.x, 0, h.z]}
          scale={0.001}
        >
          <LeafPile kit={kit} mats={heapMats} scale={SMALL_PILE} />
        </group>
      ))}
      <primitive object={res.chips} />
      {/* Bedengan: sisa tumbuhan ditimbun, tanahnya dicangkul dan dipadatkan. */}
      <group ref={beds} visible={false}>
        {BEDS.map((z) => (
          <mesh key={z} position={[0, 0.4, z]} geometry={bedGeom} castShadow receiveShadow>
            <meshStandardMaterial color="#4a3426" map={kit.wood} roughness={1} />
          </mesh>
        ))}
      </group>
      <group ref={mulch} visible={false} position={[0, 0.8, 0]}>
        {BEDS.map((z) => (
          <mesh key={z} position={[0, 0.06, z]} geometry={mulchGeom} receiveShadow>
            <meshStandardMaterial color="#c9a65a" map={kit.burlap} roughness={0.95} />
          </mesh>
        ))}
      </group>
      <primitive object={seedlings.set.group} />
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
  kit,
  response,
  labels,
  showLabels,
  reducedMotion,
}: {
  kit: YardKit;
  response: { value: NeighborResponse; key: number } | null;
  labels: SceneText;
  showLabels: boolean;
  reducedMotion: boolean;
}) {
  // Semak kering kekuningan yang hendak dibakar tetangga.
  const lotSpots = useMemo<Spot[]>(() => {
    const rand = seeded(23);
    return Array.from({ length: 38 }, (_, i) => ({ x: 1 + rand() * (W - 3), y: 0, z: -2 - rand() * (BLOCK_D - 4), scale: 2 * (0.8 + rand() * 0.7), yaw: rand() * 6.28, variant: i % 3, spread: 1.3 }));
  }, []);
  const bushes = useShrubSet(lotSpots, 1, kit.detail);
  useEffect(() => bushes.set.update(() => ({ grow: 1 })), [bushes]);
  const pile = usePileMaterials("#e0d0a0");
  const lotGrass = useMemo<readonly Clearing[]>(() => [{ x: -11, z: -13, r: 6.5 }], []);

  const smoke = useRef<Level>({ value: 0 });
  const ember = useRef<Level>({ value: 0 });
  const scar = useRef<THREE.Mesh>(null);
  const rt = useRef<THREE.Group>(null);
  const clock = useClock(response?.key);
  const [arrived, setArrived] = useState(false);
  const kind = response?.value ?? null;

  // Ketua RT berjalan dari tepi kiri halaman (di atas bongkahan, tidak melayang).
  const RT_FROM = { x: -W + 1.4, z: -9 };
  const rtPose = useRef<Pose>(createPose());
  const rtLast = useRef<number | null>(null);
  const RT_TO = { x: -1.5, z: -7.5 };

  useFrame(() => {
    const t = clock();
    const k = kind === "diam" ? (reducedMotion ? 1 : Math.min(1, t / 1.4)) : 0;
    // Esok hari: semak menghitam, tanah berasap, bara di bawah tumpukan.
    bushes.mats.leaf.color.copy(DRY_BUSH).lerp(CHAR, k);
    bushes.mats.wood.color.set(1, 1, 1).lerp(CHAR, k);
    pile.leaf.color.copy(pile.base).lerp(CHAR, k);
    pile.wood.color.set(1, 1, 1).lerp(CHAR, k);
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
      // Langkah mengikuti jarak yang ditempuh (dalam meter tubuh), supaya kaki tidak tergelincir.
      const travelled = w * Math.hypot(RT_TO.x - RT_FROM.x, RT_TO.z - RT_FROM.z);
      const step = rtLast.current === null ? 0 : travelled - rtLast.current;
      rtLast.current = travelled;
      const p = rtPose.current;
      p.stride += (Math.max(0, step) / PERSON_SCALE) * STRIDE_PER_METER;
      p.walking = THREE.MathUtils.damp(p.walking, step > 1e-4 ? 1 : 0, 8, 1 / 60);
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
      <StiltHouse kit={kit} x={-11} z={-13} yaw={-0.08} tint="#d8d2c6" />
      <YardPlants kit={kit} avoid={lotGrass} trees={[[-16, -4, 8.5]]} banana={[-4, -17]} grass={260} dry={0.8} xRange={[-W + 0.8, -0.5]} />
      <primitive object={bushes.set.group} />
      <mesh ref={scar} position={[8.5, 0.03, -BLOCK_D / 2 + 1]} rotation={[-Math.PI / 2, 0, 0]} visible={false} renderOrder={1}>
        <planeGeometry args={[W - 1, BLOCK_D - 3]} />
        <meshBasicMaterial color="#120d0a" transparent opacity={0} depthWrite={false} />
      </mesh>
      <group position={[LOT_PILE_AT.x, 0, LOT_PILE_AT.z]} scale={[0.9, 1, 0.9]}>
        <LeafPile kit={kit} mats={pile} scale={SMALL_PILE} />
      </group>
      {/* Tetangga di depan rumahnya, menghadap lahan kosong. */}
      <Person x={-4.5} z={-5} color="#3d6fa8" face={Math.PI / 2} />
      {kind === "tegur" && <Person x={-1.2} z={-3} color="#e08a3c" face={-Math.PI / 2} />}
      <group ref={rt} visible={false}>
        <Person x={0} z={0} color="#2f6b4f" face={Math.atan2(RT_TO.x - RT_FROM.x, RT_TO.z - RT_FROM.z)} pose={rtPose} />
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
