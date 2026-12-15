"use client";

import { Suspense, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import * as THREE from "three";
import { Canvas, useFrame, useLoader } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import { PEAT_LAYERS } from "@/lib/model/peat";
import { SMOKE_SPOT_M, type EmberSnapshot, type NearChoice, type ReportChoice, type SignChoice } from "@/lib/model/smokingGround";
import PerformanceGuard from "@/components/modul/shared/scene/PerformanceGuard";
import SkyLighting from "@/components/modul/shared/scene/SkyLighting";
import Backdrop from "@/components/modul/shared/scene/Backdrop";
import FitCamera from "@/components/modul/shared/scene/FitCamera";
import { QUALITY_PROFILE, type Quality } from "@/components/modul/shared/scene/dioramaConstants";
import { createFieldTexture, createNoiseTexture, createTransectMaterial } from "@/components/modul/kanal/scene/transectMaterial";
import { createFace, writeField } from "@/components/modul/membasahi-kembali/scene/longSection";
import { EmberPatch, Flame, Smoke, type Level } from "@/components/modul/tanpa-api/scene/Effects";
import { StiltHouse, WallRoots, YardPlants, useYardKit, type Clearing } from "@/components/modul/tanpa-api/scene/YardProps";
import type { TanahBerasapDict } from "@/config/i18n/id/modul/tanah-berasap";
import {
  BASE_Y,
  BLOCK_D,
  BLOCK_W,
  COLLAPSE_R,
  DEPTH_SCALE,
  DRY_WATER_M,
  LEFTOVER_EMBER,
  PLAN_SCALE,
  SPOT,
  WET_M,
  WIDEN_SECONDS,
  depthUnits,
  douseFrame,
  injectFrame,
  ramp,
  revealFrame,
  stepFrame,
  widthUnits,
} from "./groundBlock";

// Kanvas 3D Modul Saat Tanah Berasap: lahan kosong di pinggir permukiman
// Pontianak, di atas gambut kering. Langit, latar, kamera, dan bahan tanahnya
// sama dengan Modul Tanpa Api. Satu titik asap dekat bidang potong depan;
// bara di bawahnya digambar menempel pada bidang potong, selebar hasil model.

export type SceneText = TanahBerasapDict["text"]["scene"] & { width: (m: number) => string; daysAfterDouse: number };

export type Play<T> = { value: T; key: number } | null;

const CAMERA_ELEVATION = (28 * Math.PI) / 180;
const CAMERA_AZIMUTH = (32 * Math.PI) / 180;
const CAMERA_DISTANCE = 160;
const WORLD_SCALE = 8;
const W = BLOCK_W / 2;

type Textures = {
  colors: THREE.Texture[];
  normals: THREE.Texture[];
  ground: THREE.Texture;
  groundNormal: THREE.Texture;
  noise: THREE.Texture;
};

type Props = {
  act: number;
  sign: Play<SignChoice>;
  near: Play<NearChoice>;
  report: Play<ReportChoice>;
  /** Melapor sekarang sudah dicoba: garis pembanding tampil. */
  reportedNow: boolean;
  /** Bara saat asap ditemukan (babak 01 dan 02). */
  found: EmberSnapshot;
  /** Bara saat dipadamkan menurut tiap waktu melapor (babak 03). */
  reports: Record<ReportChoice, EmberSnapshot>;
  active: boolean;
  quality: Quality;
  reducedMotion: boolean;
  showLabels: boolean;
  labels: SceneText;
  noWebgl: string;
  onReady: () => void;
  onOverload: () => void;
};

export default function GroundScene(props: Props) {
  const { quality, active, noWebgl, onReady, onOverload, showLabels, act, report } = props;
  const profile = QUALITY_PROFILE[quality];
  const maxDpr = Math.min(profile.maxDpr, quality === "high" ? 1.25 : 1);
  // Langit sedikit menguning saat bara sudah menjadi api (babak 03, menunggu).
  const fire = act === 2 && report?.value === "tunggu";
  const atmosphere = useRef({ danger: 0 });
  useEffect(() => {
    atmosphere.current.danger = fire ? 0.25 : 0.08;
  }, [fire]);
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
        <Scene {...props} />
        <ReadySignal onReady={onReady} />
      </Suspense>
    </Canvas>
  );
}

function ReadySignal({ onReady }: { onReady: () => void }) {
  useEffect(() => onReady(), [onReady]);
  return null;
}

function Scene({ act, sign, near, report, reportedNow, found, reports, quality, labels, showLabels, reducedMotion }: Props) {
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
      <Block tex={tex} />
      <WallRoots quality={quality} />
      {/* Lahan kosong di pinggir permukiman: rumah panggung di belakang, semak kering di sekitar. */}
      <StiltHouse kit={kit} x={-11} z={-14} yaw={0.1} />
      <StiltHouse kit={kit} x={11.5} z={-16} yaw={-0.15} tint="#d8d2c6" />
      <YardPlants kit={kit} avoid={CLEAR} trees={TREES} banana={[-3.5, -17]} grass={420} dry={0.85} />
      <Crack />
      {showLabels && <DepthLabels labels={labels} />}
      {act === 0 && <SignContent play={sign} found={found} labels={labels} showLabels={showLabels} reducedMotion={reducedMotion} />}
      {act === 1 && <NearContent play={near} found={found} labels={labels} showLabels={showLabels} reducedMotion={reducedMotion} />}
      {act === 2 && (
        <ReportContent play={report} reportedNow={reportedNow} reports={reports} labels={labels} showLabels={showLabels} reducedMotion={reducedMotion} />
      )}
    </group>
  );
}

/** Tempat yang tidak ditumbuhi rumput: rumah, titik asap, dan jalan orang. */
const CLEAR: readonly Clearing[] = [
  { x: -11, z: -14, r: 6.5 },
  { x: 11.5, z: -16, r: 6 },
  { x: SPOT.x, z: SPOT.z, r: 3.4 },
  { x: -3, z: -5, r: 3.2 },
];
const TREES: readonly [number, number, number][] = [
  [-16, -4.5, 9],
  [16, -6, 8.5],
];

// --- Bongkahan -----------------------------------------------------------------------

function Block({ tex }: { tex: Textures }) {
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
    const surfaceMaterial = new THREE.MeshStandardMaterial({ map: tex.ground, normalMap: tex.groundNormal, roughness: 0.95, color: new THREE.Color(1.02, 0.86, 0.62) });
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
  return (
    <group>
      <mesh geometry={res.surface} material={res.surfaceMaterial} receiveShadow />
      <mesh geometry={res.frontFace} material={res.frontMat} receiveShadow />
      <mesh geometry={res.sideFace} material={res.sideMat} receiveShadow />
    </group>
  );
}

/** Celah kecil tempat asap keluar: noda gelap di permukaan. */
function Crack() {
  return (
    <mesh position={[SPOT.x, 0.025, SPOT.z]} rotation={[-Math.PI / 2, 0, 0.4]} renderOrder={1}>
      <circleGeometry args={[(SMOKE_SPOT_M * PLAN_SCALE) / 2, 20]} />
      <meshBasicMaterial fog={false} color="#1a120c" transparent opacity={0.55} depthWrite={false} />
    </mesh>
  );
}

// --- Label ------------------------------------------------------------------------------

const CHIP = "pointer-events-none hidden whitespace-nowrap rounded-sm bg-black/55 px-1 text-[10px] tabular-nums leading-tight text-white/80 md:inline";
const BUBBLE = "pointer-events-none hidden whitespace-nowrap rounded-full border border-white/15 bg-black/65 px-2.5 py-1 text-[11px] font-medium text-white md:inline";

function Label({ at, children, className = CHIP }: { at: [number, number, number]; children: ReactNode; className?: string }) {
  return (
    <group position={at}>
      <Html center zIndexRange={[10, 0]}>
        <span className={className}>{children}</span>
      </Html>
    </group>
  );
}

function DepthLabels({ labels }: { labels: SceneText }) {
  return (
    <group>
      <Label at={[-W + 2.2, -0.4 * DEPTH_SCALE, 0.1]}>{labels.depth(40)}</Label>
      <Label at={[-W + 2.2, -1 * DEPTH_SCALE, 0.1]}>{labels.depth(100)}</Label>
      <Label at={[W + 0.1, -DRY_WATER_M * DEPTH_SCALE, -BLOCK_D + 3]}>
        <span className="text-[#9fd3f5]">{labels.waterLine}</span>
      </Label>
    </group>
  );
}

// --- Benda sederhana ----------------------------------------------------------------------

/** Orang sederhana; `bucket` menambahkan ember di tangan. */
function Person({ color, bucket = false }: { color: string; bucket?: boolean }) {
  return (
    <group>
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
      {bucket && (
        <mesh position={[0.75, 1.5, 0]} castShadow>
          <cylinderGeometry args={[0.36, 0.28, 0.6, 12]} />
          <meshStandardMaterial color="#3a78b5" roughness={0.6} />
        </mesh>
      )}
    </group>
  );
}

/** Detik sejak pilihan terakhir (`key`), memakai jam peramban (lihat Modul Tanpa Api). */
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

/**
 * Peneduh bara Modul Tanpa Api mengisi sekitar 0,8 lebar bidangnya dan turun
 * sampai 1,35 kali `depth`. Dua pengali ini membuat bara yang terlihat sama
 * lebar dan sama dalam dengan hasil model, supaya perbandingannya jujur.
 */
const EMBER_FILL_X = 0.8;
const EMBER_REACH_Y = 1.35;

/** Bara di bidang potong depan, selebar `width` (satuan adegan); lebarnya diubah lewat skala. */
function Ember({ level, width, depth, reducedMotion }: { level: React.RefObject<Level>; width: React.RefObject<Level>; depth: number; reducedMotion: boolean }) {
  const group = useRef<THREE.Group>(null);
  useFrame(() => {
    if (group.current) group.current.scale.x = Math.max(0.001, (width.current?.value ?? 1) / EMBER_FILL_X);
  });
  return (
    <group ref={group} position={[SPOT.x, 0, 0]}>
      <EmberPatch grow={level} x={0} width={1} depth={depth / EMBER_REACH_Y} reducedMotion={reducedMotion} />
    </group>
  );
}

/** Bidang tipis berwarna yang menempel pada bidang potong depan (rongga, lapisan basah, air suntikan). */
function FacePatch({
  level,
  x,
  top,
  width,
  height,
  color,
  opacity,
  round = false,
}: {
  level: React.RefObject<Level>;
  x: number;
  top: number;
  width: number;
  height: number;
  color: string;
  opacity: number;
  round?: boolean;
}) {
  const mesh = useRef<THREE.Mesh>(null);
  const material = useMemo(() => new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -3 }), [color]);
  useEffect(() => () => material.dispose(), [material]);
  useFrame(() => {
    const v = level.current?.value ?? 0;
    material.opacity = opacity * v;
    if (mesh.current) mesh.current.visible = v > 0.01;
  });
  return (
    // Bentuk satuan (1 × 1, atau lingkaran bergaris tengah 1) diregangkan lewat skala.
    <mesh ref={mesh} position={[x, top - height / 2, 0.05]} scale={[width, height, 1]} material={material} visible={false} renderOrder={4}>
      {round ? <circleGeometry args={[0.5, 32]} /> : <planeGeometry args={[1, 1]} />}
    </mesh>
  );
}

// --- Babak 01: asap tanpa api --------------------------------------------------------------------

function SignContent({ play, found, labels, showLabels, reducedMotion }: { play: Play<SignChoice>; found: EmberSnapshot; labels: SceneText; showLabels: boolean; reducedMotion: boolean }) {
  const smoke = useRef<Level>({ value: 0.45 });
  const ember = useRef<Level>({ value: 0 });
  const width = useRef<Level>({ value: widthUnits(found.width) });
  const clock = useClock(play?.key);
  const [shown, setShown] = useState(false);
  useFrame(() => {
    const k = play ? (reducedMotion ? 1 : revealFrame(clock())) : 0;
    ember.current.value = k;
    if (k >= 1 !== shown) setShown(k >= 1);
  });
  const sources = useMemo<[number, number, number][]>(() => [[SPOT.x, 0.3, SPOT.z]], []);
  const depth = depthUnits(found.depth);
  return (
    <group>
      <group position={[-6, 0, -7]} rotation={[0, Math.PI / 2.4, 0]}>
        <Person color="#e08a3c" />
      </group>
      <Smoke level={smoke} sources={sources} height={9} reducedMotion={reducedMotion} />
      <Ember level={ember} width={width} depth={depth} reducedMotion={reducedMotion} />
      {showLabels && <Label at={[-6, 5, -7]}>{labels.you}</Label>}
      {showLabels && (
        <Label at={[SPOT.x, 7.5, SPOT.z]} className={BUBBLE}>
          {labels.smoke}
        </Label>
      )}
      {showLabels && play && shown && (
        <>
          <Label at={[SPOT.x, -depth - 1.2, 0.1]} className={`${CHIP} text-[#ffb27a]`}>
            {labels.ember} · {labels.width(found.width)}
          </Label>
          <Label at={[SPOT.x + widthUnits(found.width) / 2 + 3.2, -1.2, 0.1]} className={CHIP}>
            {labels.opened}
          </Label>
        </>
      )}
    </group>
  );
}

// --- Babak 02: tanah rapuh, seember air, atau menjauh ------------------------------------------------

function NearContent({ play, found, labels, showLabels, reducedMotion }: { play: Play<NearChoice>; found: EmberSnapshot; labels: SceneText; showLabels: boolean; reducedMotion: boolean }) {
  const smoke = useRef<Level>({ value: 0.45 });
  const ember = useRef<Level>({ value: 1 });
  const width = useRef<Level>({ value: widthUnits(found.width) });
  const cavity = useRef<Level>({ value: 0 });
  const wetFace = useRef<Level>({ value: 0 });
  const soak = useRef<Level>({ value: 0 });
  const glow = useRef<Level>({ value: 0 });
  const you = useRef<THREE.Group>(null);
  const officer = useRef<THREE.Group>(null);
  const crust = useRef<THREE.Mesh>(null);
  const hole = useRef<THREE.Mesh>(null);
  const wetTop = useRef<THREE.Mesh>(null);
  const stream = useRef<THREE.Mesh>(null);
  const lance = useRef<THREE.Group>(null);
  const clock = useClock(play?.key);
  const [phase, setPhase] = useState({ done: false, later: false });
  const choice = play?.value ?? null;

  const YOU_FROM = { x: -6, z: -7 };
  const YOU_NEAR = { x: SPOT.x - 2.7, z: SPOT.z - 2 };
  const YOU_AWAY = { x: -12, z: -9 };
  const OFF_FROM = { x: W + 3, z: -6 };
  const OFF_TO = { x: SPOT.x + 2.6, z: SPOT.z - 1.6 };

  useFrame(() => {
    const t = reducedMotion ? 99 : clock();
    let youAt = YOU_FROM;
    smoke.current.value = 0.45;
    ember.current.value = 1;
    cavity.current.value = 0;
    wetFace.current.value = 0;
    soak.current.value = 0;
    glow.current.value = 0;
    let done = false;
    let later = false;
    if (crust.current) crust.current.visible = false;
    if (hole.current) hole.current.visible = false;
    if (wetTop.current) wetTop.current.visible = false;
    if (stream.current) stream.current.visible = false;
    if (officer.current) officer.current.visible = false;
    if (lance.current) lance.current.visible = false;

    if (choice === "injak") {
      const f = stepFrame(t);
      const near = { x: YOU_FROM.x + (YOU_NEAR.x - YOU_FROM.x) * f.walk, z: YOU_FROM.z + (YOU_NEAR.z - YOU_FROM.z) * f.walk };
      youAt = { x: near.x - 2.2 * f.back, z: near.z - 1.2 * f.back };
      // Tanah di atas rongga runtuh di depan orang itu, bukan di bawah kakinya (keputusan B).
      if (crust.current) {
        crust.current.visible = f.fall < 1;
        crust.current.position.y = -0.18 - 3.2 * f.fall * f.fall;
      }
      if (hole.current) {
        hole.current.visible = f.fall > 0;
        (hole.current.material as THREE.MeshBasicMaterial).opacity = 0.92 * f.fall;
      }
      cavity.current.value = f.fall;
      glow.current.value = f.fall;
      smoke.current.value = 0.45 + 0.55 * Math.sin(Math.PI * Math.min(1, f.fall * 1.4)) + 0.25 * f.fall;
      done = f.back >= 1;
    } else if (choice === "siram") {
      const f = douseFrame(t);
      youAt = YOU_NEAR;
      if (stream.current) stream.current.visible = f.pour > 0;
      const wet = f.wet * (1 - f.dry);
      if (wetTop.current) {
        wetTop.current.visible = wet > 0.01;
        (wetTop.current.material as THREE.MeshBasicMaterial).opacity = 0.55 * wet;
      }
      wetFace.current.value = wet;
      smoke.current.value = 0.45 * (1 - f.gone) + 0.75 * f.back;
      later = f.later;
      done = f.back >= 1;
    } else if (choice === "menjauh") {
      const f = injectFrame(t);
      youAt = { x: YOU_FROM.x + (YOU_AWAY.x - YOU_FROM.x) * f.away, z: YOU_FROM.z + (YOU_AWAY.z - YOU_FROM.z) * f.away };
      if (officer.current) {
        officer.current.visible = true;
        officer.current.position.set(OFF_FROM.x + (OFF_TO.x - OFF_FROM.x) * f.arrive, 0, OFF_FROM.z + (OFF_TO.z - OFF_FROM.z) * f.arrive);
      }
      if (lance.current) {
        lance.current.visible = f.arrive >= 1;
        lance.current.position.y = 1.2 - 2.4 * f.lance;
      }
      soak.current.value = f.soak;
      ember.current.value = 1 - (1 - LEFTOVER_EMBER) * f.soak;
      smoke.current.value = 0.45 * (1 - f.soak) + 0.12 * f.soak;
      done = f.soak >= 1;
    }
    if (you.current) you.current.position.set(youAt.x, 0, youAt.z);
    if (done !== phase.done || later !== phase.later) setPhase({ done, later });
  });

  const sources = useMemo<[number, number, number][]>(() => [[SPOT.x, 0.3, SPOT.z]], []);
  const emberW = widthUnits(found.width);
  const depth = depthUnits(found.depth);
  // Rongga: bagian atas bara yang sudah habis, tepat di bawah tanah yang runtuh.
  const cavityH = Math.min(depth * 0.55, 2.6);

  return (
    <group>
      <group ref={you} position={[YOU_FROM.x, 0, YOU_FROM.z]}>
        <group rotation={[0, Math.PI / 2.4, 0]}>
          <Person color="#e08a3c" bucket={choice === "siram"} />
        </group>
        {showLabels && <Label at={[0, 5, 0]}>{labels.you}</Label>}
      </group>
      <group ref={officer} visible={false} rotation={[0, -Math.PI / 2, 0]}>
        <Person color="#c8b23a" />
      </group>
      {/* Pipa penyuntik air: tegak di titik asap, ujungnya masuk ke tanah. */}
      <group ref={lance} position={[SPOT.x, 1.2, SPOT.z + 0.4]} visible={false}>
        <mesh position={[0, 1.6, 0]} castShadow>
          <cylinderGeometry args={[0.09, 0.09, 4.4, 8]} />
          <meshStandardMaterial color="#9aa3ab" metalness={0.6} roughness={0.35} />
        </mesh>
      </group>
      {/* Siraman dari ember: aliran air pendek. */}
      <mesh ref={stream} position={[SPOT.x - 1.6, 0.9, SPOT.z - 1.2]} rotation={[0, 0, -0.6]} visible={false}>
        <cylinderGeometry args={[0.12, 0.3, 1.9, 10, 1, true]} />
        <meshStandardMaterial color="#8fc6ee" transparent opacity={0.8} roughness={0.2} fog={false} />
      </mesh>
      <mesh ref={wetTop} position={[SPOT.x, 0.03, SPOT.z]} rotation={[-Math.PI / 2, 0, 0]} visible={false} renderOrder={2}>
        <circleGeometry args={[2.6, 32]} />
        <meshBasicMaterial fog={false} color="#1b2430" transparent opacity={0} depthWrite={false} />
      </mesh>
      {/* Tanah yang runtuh: lempeng tanah tipis, lalu lubang gelap berpijar. */}
      <mesh ref={crust} position={[SPOT.x, -0.18, SPOT.z]} visible={false} castShadow>
        <cylinderGeometry args={[COLLAPSE_R, COLLAPSE_R * 0.9, 0.38, 20]} />
        <meshStandardMaterial color="#5a4630" roughness={0.95} />
      </mesh>
      <mesh ref={hole} position={[SPOT.x, 0.035, SPOT.z]} rotation={[-Math.PI / 2, 0, 0]} visible={false} renderOrder={3}>
        <circleGeometry args={[COLLAPSE_R, 28]} />
        <meshBasicMaterial fog={false} color="#0d0806" transparent opacity={0} depthWrite={false} />
      </mesh>
      <HoleGlow level={glow} />
      <Smoke level={smoke} sources={sources} height={9} reducedMotion={reducedMotion} />
      <Ember level={ember} width={width} depth={depth} reducedMotion={reducedMotion} />
      <FacePatch level={cavity} x={SPOT.x} top={0} width={COLLAPSE_R * 2.2} height={cavityH} color="#0b0604" opacity={0.9} round />
      <FacePatch level={wetFace} x={SPOT.x} top={0} width={emberW + 2} height={depthUnits(WET_M)} color="#7cc8f5" opacity={0.75} />
      <FacePatch level={soak} x={SPOT.x} top={0} width={0.6} height={depth} color="#7cc8f5" opacity={0.9} />
      <FacePatch level={soak} x={SPOT.x} top={-depth * 0.35} width={emberW * 0.9} height={depth * 0.6} color="#7cc8f5" opacity={0.5} round />
      
      {showLabels && choice === "injak" && phase.done && (
        <Label at={[SPOT.x + 4.2, -cavityH * 0.5, 0.1]} className={`${CHIP} text-[#ffb27a]`}>
          {labels.cavity}
        </Label>
      )}
      {showLabels && choice === "siram" && !phase.later && (
        <Label at={[SPOT.x + emberW / 2 + 4, -1, 0.1]} className={`${CHIP} text-[#9fd3f5]`}>
          {labels.wet}
        </Label>
      )}
      {showLabels && choice === "siram" && phase.later && (
        <Label at={[SPOT.x, 8, SPOT.z]} className={BUBBLE}>
          {labels.daysLater(labels.daysAfterDouse)}
        </Label>
      )}
      {showLabels && choice === "menjauh" && phase.done && (
        <>
          <Label at={[OFF_TO.x + 1, 5.2, OFF_TO.z]} className={BUBBLE}>
            {labels.officer}
          </Label>
          <Label at={[SPOT.x + emberW / 2 + 4, -depth * 0.5, 0.1]} className={`${CHIP} text-[#9fd3f5]`}>
            {labels.inject}
          </Label>
        </>
      )}
    </group>
  );
}

/** Cahaya jingga dari dalam lubang yang runtuh. */
function HoleGlow({ level }: { level: React.RefObject<Level> }) {
  const light = useRef<THREE.PointLight>(null);
  const disc = useRef<THREE.Mesh>(null);
  useFrame(() => {
    const v = level.current?.value ?? 0;
    if (light.current) light.current.intensity = 40 * v;
    if (disc.current) {
      disc.current.visible = v > 0.01;
      (disc.current.material as THREE.MeshBasicMaterial).opacity = 0.85 * v;
    }
  });
  return (
    <group position={[SPOT.x, 0, SPOT.z]}>
      <pointLight ref={light} position={[0, -0.6, 0]} color="#ff6a1a" intensity={0} distance={7} decay={2} />
      <mesh ref={disc} position={[0, 0.04, 0]} rotation={[-Math.PI / 2, 0, 0]} visible={false} renderOrder={4}>
        <ringGeometry args={[COLLAPSE_R * 0.35, COLLAPSE_R * 0.85, 28]} />
        <meshBasicMaterial fog={false} color="#e8551a" transparent opacity={0} depthWrite={false} blending={THREE.AdditiveBlending} />
      </mesh>
    </group>
  );
}

// --- Babak 03: kapan melapor --------------------------------------------------------------------------

function ReportContent({
  play,
  reportedNow,
  reports,
  labels,
  showLabels,
  reducedMotion,
}: {
  play: Play<ReportChoice>;
  reportedNow: boolean;
  reports: Record<ReportChoice, EmberSnapshot>;
  labels: SceneText;
  showLabels: boolean;
  reducedMotion: boolean;
}) {
  const choice = play?.value ?? null;
  const target = choice ? reports[choice] : reports.sekarang;
  const smoke = useRef<Level>({ value: 0.45 });
  const ember = useRef<Level>({ value: 1 });
  const flame = useRef<Level>({ value: 0 });
  const width = useRef<Level>({ value: widthUnits(reports.sekarang.width) });
  const from = useRef(widthUnits(reports.sekarang.width));
  const clock = useClock(play?.key);
  useEffect(() => {
    from.current = width.current.value;
  }, [play?.key]);

  useFrame(() => {
    const k = reducedMotion ? 1 : ramp(clock(), 0, WIDEN_SECONDS);
    const to = widthUnits(target.width);
    width.current.value = from.current + (to - from.current) * (k * k * (3 - 2 * k));
    ember.current.value = choice ? 1 : 0;
    const fire = choice === "tunggu" ? ramp(clock(), WIDEN_SECONDS * 0.6, WIDEN_SECONDS * 1.4) : 0;
    flame.current.value = reducedMotion && choice === "tunggu" ? 1 : fire;
    smoke.current.value = 0.45 + 0.4 * (choice === "tunggu" ? 1 : choice === "besok" ? 0.4 : 0);
  });

  const depth = depthUnits(Math.max(...Object.values(reports).map((r) => r.depth)));
  const nowW = widthUnits(reports.sekarang.width);
  const nowD = depthUnits(reports.sekarang.depth);
  const fireX = SPOT.x + widthUnits(reports.tunggu.width) / 2 - 1.2;
  const sources = useMemo<[number, number, number][]>(
    () => [
      [SPOT.x, 0.3, SPOT.z],
      [SPOT.x - 2.4, 0.3, -1.2],
    ],
    [],
  );
  const flamePos = useMemo<[number, number, number]>(() => [fireX, 0.1, -1.4], [fireX]);

  return (
    <group>
      <Smoke level={smoke} sources={sources} height={choice === "tunggu" ? 14 : 9} reducedMotion={reducedMotion} />
      <Flame level={flame} position={flamePos} size={3.2} reducedMotion={reducedMotion} />
      <Ember level={ember} width={width} depth={depth} reducedMotion={reducedMotion} />
      {reportedNow && <DashedBox x={SPOT.x} width={nowW} depth={nowD} />}
      {showLabels && choice && (
        <Label at={[SPOT.x, -depth - 1.4, 0.1]} className={`${CHIP} text-[#ffb27a]`}>
          {labels.ember} · {labels.width(target.width)}
        </Label>
      )}
      {showLabels && reportedNow && choice !== "sekarang" && (
        <Label at={[SPOT.x - nowW / 2 - 3.6, -nowD * 0.5, 0.1]} className={`${CHIP} text-[#f2a15a]`}>
          {labels.now}
        </Label>
      )}
      {showLabels && choice === "tunggu" && (
        <Label at={[fireX, 6.5, -1.4]} className={BUBBLE}>
          {labels.flame}
        </Label>
      )}
    </group>
  );
}

/** Garis putus jingga di bidang potong: lebar bara bila dilaporkan sekarang. */
function DashedBox({ x, width, depth }: { x: number; width: number; depth: number }) {
  const line = useMemo(() => {
    const w = width / 2;
    const pts = [new THREE.Vector3(-w, 0, 0), new THREE.Vector3(-w, -depth, 0), new THREE.Vector3(w, -depth, 0), new THREE.Vector3(w, 0, 0)];
    const geometry = new THREE.BufferGeometry().setFromPoints(pts);
    const material = new THREE.LineDashedMaterial({ color: "#f2a15a", dashSize: 0.5, gapSize: 0.35, transparent: true, opacity: 0.95, depthTest: false });
    const l = new THREE.Line(geometry, material);
    l.computeLineDistances();
    l.renderOrder = 6;
    return l;
  }, [width, depth]);
  useEffect(
    () => () => {
      line.geometry.dispose();
      (line.material as THREE.Material).dispose();
    },
    [line],
  );
  return <primitive object={line} position={[x, 0, 0.08]} />;
}
