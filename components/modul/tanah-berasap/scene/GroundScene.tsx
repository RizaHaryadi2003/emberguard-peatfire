"use client";

import { Suspense, useEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from "react";
import * as THREE from "three";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import { GRID_COLS, GRID_ROWS, smoothField, SmolderSim } from "@/lib/model/smolder";
import {
  DISCOVERY_HOURS,
  EMBER_SEED,
  advanceTo,
  burnedExtent,
  createEmberSim,
  INJECT_MARGIN_M,
  injectOver,
  rekindleHoursAfterDouse,
  reportHours,
  type BurnedExtent,
  type EmberSnapshot,
  type NearChoice,
  type ReportChoice,
  type SignChoice,
} from "@/lib/model/smokingGround";
import SkyLighting from "@/components/modul/shared/scene/SkyLighting";
import Backdrop from "@/components/modul/shared/scene/Backdrop";
import PerformanceGuard from "@/components/modul/shared/scene/PerformanceGuard";
import { freeArea } from "@/components/modul/shared/scene/FitCamera";
import {
  DIORAMA_BASE_YAW,
  DIORAMA_CAMERA_POSES,
  DIORAMA_EXPOSURE,
  DIORAMA_HEMISPHERE,
  DIORAMA_Y,
  QUALITY_PROFILE,
  type Quality,
} from "@/components/modul/shared/scene/dioramaConstants";
import { PROFILE_DEPTH } from "@/lib/model/peat";
import CutBlock from "@/components/modul/bara/scene/CutBlock";
import SurfaceCover from "@/components/modul/bara/scene/SurfaceCover";
import WallDetails from "@/components/modul/bara/scene/WallDetails";
import SurfaceFlame from "@/components/modul/bara/scene/SurfaceFlame";
import SmokePlumes, { type Hot } from "@/components/modul/bara/scene/SmokePlumes";
import { CAMERA_FOV } from "@/components/modul/bara/scene/viewFit";
import { faceBounds, setBlockStyle, surfaceYAt } from "@/components/modul/bara/scene/crossSection";
import GroundCover from "./GroundCover";
import { createBaraState, createSubsidence, type BaraState, type Subsidence } from "@/components/modul/bara/scene/baraState";
import type { LayerHintHandle } from "@/components/modul/bara/scene/layerHint";
import type { BaraDict } from "@/config/i18n/id/modul/bara";
import type { TanahBerasapDict } from "@/config/i18n/id/modul/tanah-berasap";
import { Bucket, Lance, OFFICER, Person, RESIDENT, STRIDE_PER_METER, createPose, type Pose } from "./People";
import {
  DRY_WATER_M,
  HOURS_PER_SECOND,
  OFFICER_FROM,
  OFFICER_TO,
  PIT_DEPTH,
  PIT_SIGMA,
  SPOT,
  YOU_AWAY,
  YOU_FROM,
  YOU_NEAR,
  douseFrame,
  injectFrame,
  ramp,
  revealFrame,
  smooth,
  stepFrame,
} from "./groundBlock";

// Kanvas 3D Modul Saat Tanah Berasap.
//
// Diorama yang sama dengan Modul Bara: bongkahan gambut berlapis yang dipotong,
// tumbuhan pindaian, langit fisik dan latar foto, bayangan lembut. Isinya
// digerakkan oleh model Bara (lib/model/smokingGround.ts) dengan benih yang
// sama dengan angka di layar: bara, rongga abu, tanah yang melesak, siraman
// yang hanya membasahi lapisan atas, suntikan air petugas, sampai bara yang
// naik menjadi api. Bedanya dengan Modul Bara: lahan kosong tanpa pohon, asap
// keluar dari satu celah kecil, dan orang-orang di atas tanah.

export type SceneText = TanahBerasapDict["text"]["scene"] & { width: (m: number) => string; daysAfterDouse: number };

export type Play<T> = { value: T; key: number } | null;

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
  /** Kamus Modul Bara: nama lapisan dan keadaan sel saat penampang ditunjuk. */
  baraText: BaraDict;
  /** Keterangan yang tampil saat penampang ditunjuk (komponen LayerHint Modul Bara). */
  hint: RefObject<LayerHintHandle | null>;
  noWebgl: string;
  onReady: () => void;
  onOverload: () => void;
};

/** Keadaan yang dibagi antara pengatur adegan dan benda-benda di dalamnya. */
type Stage = {
  /** Penampang yang sudah dibuka (0–1), dari titik asap ke luar. */
  reveal: number;
  /** Tanah runtuh ke rongga (0–1). */
  pit: number;
  /** Detik sejak pilihan terakhir. */
  t: number;
  /** Bara saat ini menurut model, untuk label. */
  extent: BurnedExtent | null;
  /** Waktu model sejak asap ditemukan (jam). */
  hoursAfter: number;
  /** Penurunan permukaan saat ini dan nomor versinya (lihat Subsidence). */
  drop: (x: number) => number;
  dropVersion: number;
};

export default function GroundScene(props: Props) {
  const { quality, active, noWebgl, onReady, onOverload, baraText, reducedMotion } = props;
  const profile = QUALITY_PROFILE[quality];
  const maxDpr = profile.maxDpr;
  // Bentuk bongkahan "lunak" dipasang sebelum apa pun dibentuk, dan bentuk asli
  // Modul Bara dipulihkan saat modul ini ditinggalkan.
  useMemo(() => setBlockStyle("lunak"), []);
  useEffect(() => () => setBlockStyle("bara"), []);
  const sim = useMemo(() => {
    const s = createEmberSim(new SmolderSim(EMBER_SEED));
    advanceTo(s, DISCOVERY_HOURS);
    return s;
  }, []);
  // Babak "periksa" Modul Bara: klik pada penampang hanya menampilkan keterangan.
  const [initial] = useState<BaraState>(() => ({ ...createBaraState(DRY_WATER_M, baraText), act: 1 }));
  const stateRef = useRef<BaraState>(initial);
  useEffect(() => {
    stateRef.current.text = baraText;
    stateRef.current.reducedMotion = reducedMotion;
    // Layar pembuka: asap dipertebal seperti layar pembuka Modul Bara.
    stateRef.current.hookOpen = !props.showLabels;
  }, [baraText, reducedMotion, props.showLabels]);

  // Tekstur data hasil model, seperti Modul Bara.
  const { field, data, raw } = useMemo(() => {
    const bytes = new Uint8Array(GRID_COLS * GRID_ROWS * 4);
    const texture = new THREE.DataTexture(bytes, GRID_COLS, GRID_ROWS, THREE.RGBAFormat);
    texture.minFilter = texture.magFilter = THREE.LinearFilter;
    texture.wrapS = texture.wrapT = THREE.ClampToEdgeWrapping;
    texture.needsUpdate = true;
    return { field: texture, data: bytes, raw: new Uint8Array(bytes.length) };
  }, []);
  useEffect(() => () => field.dispose(), [field]);

  const stage = useRef<Stage>({ reveal: 0, pit: 0, t: 0, extent: null, hoursAfter: 0, drop: () => 0, dropVersion: 0 });
  // Penurunan permukaan = penurunan menurut model (ikut terbuka bersama
  // penampang) + lubang runtuh saat tanah diinjak.
  const subsidence = useMemo<Subsidence>(() => {
    const base = createSubsidence(sim);
    const tracker: Subsidence = {
      version: 0,
      fn: (x) => {
        const s = stage.current;
        const dx = x - SPOT.x;
        return base.fn(x) * s.reveal + PIT_DEPTH * s.pit * Math.exp(-(dx * dx) / (2 * PIT_SIGMA * PIT_SIGMA));
      },
      refresh: () => {
        base.refresh();
        tracker.version++;
      },
    };
    base.refresh();
    return tracker;
  }, [sim]);
  const vents = useRef<Hot[]>([{ x: SPOT.x, depth: 0.22 }]);

  return (
    <Canvas
      shadows={profile.softShadow ? "percentage" : "basic"}
      dpr={[1, maxDpr]}
      frameloop={active ? "always" : "never"}
      camera={{ fov: CAMERA_FOV, near: 0.1, far: 400, position: DIORAMA_CAMERA_POSES[0].pos }}
      gl={{ antialias: profile.antialias, powerPreference: "default" }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = DIORAMA_EXPOSURE;
      }}
      fallback={<p className="p-6 text-sm text-white/70">{noWebgl}</p>}
    >
      <SkyLighting stateRef={stateRef} quality={quality} />
      <hemisphereLight args={DIORAMA_HEMISPHERE} />
      <CameraRig hook={!props.showLabels} />
      <PerformanceGuard maxDpr={maxDpr} onOverload={onOverload} />
      <Director {...props} sim={sim} stateRef={stateRef} stage={stage} field={field} data={data} raw={raw} subsidence={subsidence} vents={vents} />
      <Suspense fallback={null}>
        <Backdrop />
        <group position={[0, DIORAMA_Y, 0]}>
          <Sway reducedMotion={reducedMotion}>
            <CutBlock
              sim={sim}
              stateRef={stateRef}
              hint={props.hint}
              field={field}
              subsidence={subsidence}
              quality={quality}
              onProbe={noop}
              onIgnite={noop}
              blockStyle="lunak"
            />
            <Suspense fallback={null}>
              <SurfaceCover sim={sim} stateRef={stateRef} subsidence={subsidence} quality={quality} onSurfaceClick={noop} trees={false} />
              <WallDetails stateRef={stateRef} subsidence={subsidence} minY={-2.7} />
            </Suspense>
            <GroundCover quality={quality} source={stage} />
            <SurfaceFlame stateRef={stateRef} />
            <SmokePlumes sim={sim} stateRef={stateRef} quality={quality} vents={vents} />
            <Actors {...props} stage={stage} subsidence={subsidence} stateRef={stateRef} />
            {props.showLabels && <Labels {...props} stage={stage} />}
          </Sway>
        </group>
        <ReadySignal onReady={onReady} />
      </Suspense>
    </Canvas>
  );
}

function noop() {}

function ReadySignal({ onReady }: { onReady: () => void }) {
  useEffect(() => onReady(), [onReady]);
  return null;
}

/** Diorama bergoyang pelan seperti Modul Bara, tanpa diseret. */
function Sway({ reducedMotion, children }: { reducedMotion: boolean; children: ReactNode }) {
  const ref = useRef<THREE.Group>(null);
  useFrame((state) => {
    if (!ref.current) return;
    const idle = reducedMotion ? 0 : Math.sin(state.clock.elapsedTime * 0.18) * 0.05;
    ref.current.rotation.y = DIORAMA_BASE_YAW + idle;
  });
  return (
    <group ref={ref} rotation={[0, DIORAMA_BASE_YAW, 0]}>
      {children}
    </group>
  );
}

// --- Kamera --------------------------------------------------------------------------

/** Kotak isi yang harus selalu terlihat (m, koordinat bongkahan): tanah, orang, dan asap di atasnya. */
const CONTENT_BOX = new THREE.Box3(new THREE.Vector3(-2.3, -PROFILE_DEPTH, -1.4), new THREE.Vector3(2.3, 1.95, 0.05));

/**
 * Kamera perspektif Modul Bara (sudut dan bidang pandang yang sama), yang
 * jaraknya dihitung supaya isi diorama pas di ruang kosong layar di antara
 * panel teks, lalu digeser ke tengah ruang itu.
 */
function CameraRig({ hook }: { hook: boolean }) {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const size = useThree((s) => s.size);
  const target = useMemo(() => new THREE.Vector3(...DIORAMA_CAMERA_POSES[0].target), []);
  const dir = useMemo(() => new THREE.Vector3(...DIORAMA_CAMERA_POSES[0].pos).sub(target).normalize(), [target]);
  const goal = useMemo(() => {
    const probe = new THREE.PerspectiveCamera(CAMERA_FOV, size.width / Math.max(1, size.height), 0.1, 400);
    const yaw = new THREE.Matrix4().makeRotationY(DIORAMA_BASE_YAW);
    const corners: THREE.Vector3[] = [];
    for (let i = 0; i < 8; i++) {
      const b = CONTENT_BOX;
      corners.push(
        new THREE.Vector3(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z).applyMatrix4(yaw).add(new THREE.Vector3(0, DIORAMA_Y, 0)),
      );
    }
    const free = freeArea(size.width, hook);
    const margin = 0.03;
    const fw = (free.right - free.left - margin * 2) * size.width;
    const fh = (free.bottom - free.top - margin * 2) * size.height;
    let distance = 14;
    let bounds = { x0: 0, x1: 0, y0: 0, y1: 0 };
    const v = new THREE.Vector3();
    // Ukuran gambar sebanding dengan 1 / jarak; beberapa putaran sudah cukup tepat.
    for (let pass = 0; pass < 5; pass++) {
      probe.position.copy(target).addScaledVector(dir, distance);
      probe.lookAt(target);
      probe.updateMatrixWorld();
      bounds = { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity };
      for (const c of corners) {
        v.copy(c).project(probe);
        const px = (v.x * 0.5 + 0.5) * size.width;
        const py = (-v.y * 0.5 + 0.5) * size.height;
        bounds = { x0: Math.min(bounds.x0, px), x1: Math.max(bounds.x1, px), y0: Math.min(bounds.y0, py), y1: Math.max(bounds.y1, py) };
      }
      distance *= Math.max((bounds.x1 - bounds.x0) / fw, (bounds.y1 - bounds.y0) / fh);
    }
    const fx = ((free.left + free.right) / 2) * size.width;
    const fy = ((free.top + free.bottom) / 2) * size.height;
    return { distance, offsetX: (bounds.x0 + bounds.x1) / 2 - fx, offsetY: (bounds.y0 + bounds.y1) / 2 - fy };
  }, [size.width, size.height, hook, dir, target]);

  const shown = useRef<{ distance: number; offsetX: number; offsetY: number } | null>(null);
  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const s = shown.current ?? { ...goal };
    s.distance = THREE.MathUtils.damp(s.distance, goal.distance, 4, dt);
    s.offsetX = THREE.MathUtils.damp(s.offsetX, goal.offsetX, 4, dt);
    s.offsetY = THREE.MathUtils.damp(s.offsetY, goal.offsetY, 4, dt);
    shown.current = s;
    camera.fov = CAMERA_FOV;
    camera.position.copy(target).addScaledVector(dir, s.distance);
    camera.lookAt(target);
    camera.setViewOffset(size.width, size.height, s.offsetX, s.offsetY, size.width, size.height);
  });
  return null;
}

// --- Pengatur: model dan waktu ------------------------------------------------------

/** Lebar penampang yang dibuka per satuan `reveal` (m dari titik asap). */
const REVEAL_REACH = 2.8;
/** Tepi lunak bukaan penampang (m). */
const REVEAL_EDGE = 0.18;

function Director({
  act,
  sign,
  near,
  report,
  reducedMotion,
  sim,
  stateRef,
  stage,
  field,
  data,
  raw,
  subsidence,
  vents,
}: Props & {
  sim: SmolderSim;
  stateRef: RefObject<BaraState>;
  stage: RefObject<Stage>;
  field: THREE.DataTexture;
  data: Uint8Array;
  raw: Uint8Array;
  subsidence: Subsidence;
  vents: RefObject<Hot[]>;
}) {
  const play = act === 0 ? sign : act === 1 ? near : report;
  const planKey = `${act}:${play?.value ?? "-"}:${play?.key ?? 0}`;
  const run = useRef({ key: "", start: 0, dirty: false, doused: false, injected: false });
  const drawn = useRef({ hours: -1, revision: -1, reveal: -1, pit: -1, wait: 0 });
  const rekindle = useMemo(() => rekindleHoursAfterDouse() ?? 72, []);

  /** Model kembali ke saat asap ditemukan. */
  const fresh = () => {
    createEmberSim(sim);
    advanceTo(sim, DISCOVERY_HOURS);
    run.current.dirty = false;
    run.current.doused = false;
    run.current.injected = false;
  };

  useFrame((_, delta) => {
    const s = stateRef.current;
    const st = stage.current;
    const r = run.current;
    const dt = Math.min(delta, 0.05);
    const now = performance.now() / 1000;

    if (r.key !== planKey) {
      r.key = planKey;
      r.start = now;
      const chosen = act === 2 ? (report?.value ?? null) : null;
      if (chosen) {
        // Waktu hanya bisa dimajukan; pilihan yang lebih awal mulai lagi dari saat ditemukan.
        if (r.dirty || sim.stats.hours > reportHours(chosen) + 1e-6) fresh();
      } else if (r.dirty || Math.abs(sim.stats.hours - DISCOVERY_HOURS) > 1e-6) {
        fresh();
      }
      s.spray = 0;
    }
    const t = reducedMotion ? 99 : now - r.start;
    st.t = t;
    const choice = play?.value ?? null;

    // Penampang tertutup sampai tafsiran pertama dipilih di babak 01.
    st.reveal = act === 0 ? (choice ? smooth(revealFrame(t)) : 0) : 1;
    st.pit = act === 1 && choice === "injak" ? smooth(stepFrame(t).fall) : 0;

    let flame = 0;
    if (act === 1 && choice === "siram") {
      const f = douseFrame(t);
      if (f.douse && !r.doused) {
        sim.douseSurface();
        r.doused = true;
        r.dirty = true;
        s.spray = 0.6;
      }
      // "Beberapa hari kemudian": waktu model dipercepat sampai bara naik lagi.
      if (f.later > 0) advanceTo(sim, DISCOVERY_HOURS + rekindle * (reducedMotion ? 1 : f.later));
    } else if (act === 1 && choice === "menjauh") {
      const f = injectFrame(t);
      if (f.inject && !r.injected) {
        injectOver(sim);
        r.injected = true;
        r.dirty = true;
        s.spray = 1;
      }
      // Sesudah disuntik, beberapa jam berlalu: tanah tetap jenuh dan bara tidak menyala lagi.
      if (r.injected) advanceTo(sim, DISCOVERY_HOURS + Math.min(12, (t - 3.1) * 8));
    } else if (act === 2 && report) {
      const goal = reportHours(report.value);
      const next = reducedMotion ? goal : Math.min(goal, sim.stats.hours + dt * HOURS_PER_SECOND);
      if (next > sim.stats.hours) {
        advanceTo(sim, next);
        r.dirty = r.dirty || next > DISCOVERY_HOURS;
      }
      // Bara naik menjadi api di permukaan.
      if (sim.stats.resurfaceX !== null) flame = 1;
    }
    s.spray = Math.max(0, s.spray - dt * 0.35);
    s.flame = THREE.MathUtils.damp(s.flame, flame, reducedMotion ? 30 : 2.5, dt);
    if (sim.stats.resurfaceX !== null) s.flameX = sim.stats.resurfaceX / 4.4 + 0.5;
    s.danger = THREE.MathUtils.damp(s.danger, 0.06 + 0.3 * s.flame, 1, dt);

    // Asap keluar dari celah; bila bara sudah menjadi api, juga dari tempat api itu.
    const list: Hot[] = [{ x: SPOT.x, depth: 0.22 }];
    if (s.flame > 0.05 && sim.stats.resurfaceX !== null) list.push({ x: sim.stats.resurfaceX, depth: 0.05 });
    vents.current = list;

    // Gambar penampang diperbarui bila model, bukaan, atau lubang berubah.
    const d = drawn.current;
    d.wait -= dt;
    const changed = d.hours !== sim.stats.hours || d.revision !== sim.revision || d.reveal !== st.reveal || d.pit !== st.pit;
    if (changed && d.wait <= 0) {
      d.wait = 1 / 20;
      d.hours = sim.stats.hours;
      d.revision = sim.revision;
      d.reveal = st.reveal;
      d.pit = st.pit;
      writeRevealedField(sim, raw, data, st.reveal);
      field.needsUpdate = true;
      subsidence.refresh();
      st.drop = subsidence.fn;
      st.dropVersion = subsidence.version;
      st.extent = burnedExtent(sim);
      st.hoursAfter = sim.stats.hours - DISCOVERY_HOURS;
    }
  });
  return null;
}

/**
 * Salin keadaan model ke tekstur penampang. Bagian yang belum "dibuka"
 * digambar sebagai gambut utuh (tanpa abu, bara, maupun hangus); kelembapannya
 * tetap apa adanya.
 */
function writeRevealedField(sim: SmolderSim, raw: Uint8Array, data: Uint8Array, reveal: number) {
  sim.writeField(raw);
  smoothField(raw, data);
  if (reveal >= 1) return;
  const reach = reveal * REVEAL_REACH;
  for (let row = 0; row < GRID_ROWS; row++) {
    const depth = sim.depthOfRow(row);
    for (let col = 0; col < GRID_COLS; col++) {
      const dist = Math.hypot(sim.xOfCol(col) - SPOT.x, depth);
      const k = Math.min(1, Math.max(0, (reach - dist) / REVEAL_EDGE));
      if (k >= 1) continue;
      const o = (row * GRID_COLS + col) * 4;
      data[o] *= k;
      data[o + 1] *= k;
      data[o + 3] *= k;
    }
  }
}

// --- Orang ---------------------------------------------------------------------------------

/** Hadap orang ke arah (dx, dz); orang dibuat menghadap +z. */
function facing(dx: number, dz: number): number {
  return Math.atan2(dx, dz);
}

/** Putar sudut `from` menuju `to` secara halus lewat jalur terpendek. */
function turnToward(from: number, to: number, speed: number, dt: number): number {
  const diff = Math.atan2(Math.sin(to - from), Math.cos(to - from));
  return from + diff * (1 - Math.exp(-speed * dt));
}

/**
 * Majukan fase langkah sejauh perpindahan, bertanda: berjalan mundur
 * memutar langkah ke arah sebaliknya, supaya kaki tidak melangkah maju
 * sementara tubuhnya bergerak ke belakang.
 */
function advanceStride(pose: Pose, dx: number, dz: number, heading: number, dt: number) {
  const moved = Math.hypot(dx, dz);
  const forward = dx * Math.sin(heading) + dz * Math.cos(heading);
  pose.stride += (forward >= 0 ? 1 : -1) * moved * STRIDE_PER_METER;
  pose.walking = THREE.MathUtils.damp(pose.walking, moved / dt > 0.12 ? 1 : 0, 8, dt);
}

function Actors({
  act,
  near,
  stage,
  subsidence,
  showLabels,
  labels,
  reducedMotion,
}: Props & { stage: RefObject<Stage>; subsidence: Subsidence; stateRef: RefObject<BaraState> }) {
  const you = useRef<THREE.Group>(null);
  const officer = useRef<THREE.Group>(null);
  const youPose = useRef<Pose>(createPose());
  const officerPose = useRef<Pose>(createPose());
  const tilt = useRef(0);
  const sink = useRef(0);
  const lance = useRef<THREE.Group>(null);
  const glow = useRef<THREE.PointLight>(null);
  const last = useRef<{ x: number; z: number; ox: number; oz: number }>({ x: YOU_FROM.x, z: YOU_FROM.z, ox: OFFICER_FROM.x, oz: OFFICER_FROM.z });
  const choice = act === 1 ? (near?.value ?? null) : null;
  const [officerIn, setOfficerIn] = useState(false);

  useFrame((_, delta) => {
    const st = stage.current;
    const t = st.t;
    const dt = Math.max(1e-3, Math.min(delta, 0.05));
    let at: { x: number; z: number } = YOU_FROM;
    let look = facing(1, 0.35);
    const yp = youPose.current;
    yp.pour = 0;
    yp.flinch = 0;
    tilt.current = 0;
    let off: { x: number; z: number } | null = null;
    sink.current = 0;

    if (choice === "injak") {
      const f = stepFrame(t);
      const near = lerp2(YOU_FROM, YOU_NEAR, smooth(f.walk));
      // Tanah di depannya runtuh, ia mundur sambil kaget.
      at = lerp2(near, { x: near.x - 0.55, z: near.z - 0.2 }, smooth(f.back));
      yp.flinch = Math.min(1, f.fall * 2) * (1 - f.back * 0.6);
    } else if (choice === "siram") {
      const f = douseFrame(t);
      at = f.home > 0 ? lerp2(YOU_NEAR, YOU_AWAY, smooth(f.home)) : lerp2(YOU_FROM, YOU_NEAR, smooth(f.walk));
      if (f.home > 0) look = facing(-1, 0.2);
      yp.pour = f.pour;
      tilt.current = f.pour;
    } else if (choice === "menjauh") {
      const f = injectFrame(t);
      at = lerp2(YOU_FROM, YOU_AWAY, smooth(f.away));
      look = f.away < 1 ? facing(-1, 0.4) : facing(1, 0.3);
      off = lerp2(OFFICER_FROM, OFFICER_TO, smooth(f.arrive));
      sink.current = smooth(f.lance);
      // Kedua tangan beralih ke pipa secara bertahap setelah tiba.
      officerPose.current.hold = THREE.MathUtils.damp(officerPose.current.hold, f.arrive >= 1 ? 1 : 0, 5, dt);
    }

    // Langkah kaki mengikuti jarak yang ditempuh; badan berbelok perlahan, tidak tersentak.
    const l = last.current;
    if (you.current) {
      const want = choice === "injak" || (choice === "siram" && douseFrame(t).home === 0) ? facing(SPOT.x - at.x, SPOT.z - at.z) : look;
      you.current.rotation.y = turnToward(you.current.rotation.y, want, 6, dt);
      advanceStride(yp, at.x - l.x, at.z - l.z, you.current.rotation.y, dt);
      you.current.position.set(at.x, surfaceYAt(at.x, at.z, subsidence.fn), at.z);
    }
    l.x = at.x;
    l.z = at.z;

    const op = officerPose.current;
    if (officer.current) {
      officer.current.visible = off !== null;
      if (off) {
        officer.current.rotation.y = turnToward(officer.current.rotation.y, facing(SPOT.x - off.x, SPOT.z - off.z), 6, dt);
        advanceStride(op, off.x - l.ox, off.z - l.oz, officer.current.rotation.y, dt);
        l.ox = off.x;
        l.oz = off.z;
        officer.current.position.set(off.x, surfaceYAt(off.x, off.z, subsidence.fn), off.z);
      } else {
        l.ox = OFFICER_FROM.x;
        l.oz = OFFICER_FROM.z;
      }
    }
    if (lance.current) {
      lance.current.visible = off !== null && sink.current > 0;
      lance.current.position.set(SPOT.x + 0.12, surfaceYAt(SPOT.x, SPOT.z, subsidence.fn), SPOT.z - 0.05);
    }
    if ((off !== null) !== officerIn) setOfficerIn(off !== null);
    // Cahaya jingga dari rongga yang terbuka.
    if (glow.current) glow.current.intensity = 3.2 * st.pit * (reducedMotion ? 1 : 0.85 + 0.15 * Math.sin(t * 9));
  });

  return (
    <group>
      {/* Babak 03 tentang waktu, bukan tindakan: orangnya tidak ditampilkan. */}
      <group ref={you} position={[YOU_FROM.x, 0, YOU_FROM.z]} visible={act < 2}>
        <Person outfit={RESIDENT} pose={youPose} rightHand={choice === "siram" ? <Bucket tilt={tilt} /> : undefined} />
        {showLabels && act < 2 && <Label at={[0, 1.95, 0]}>{labels.you}</Label>}
      </group>
      <group ref={officer} visible={false}>
        <Person outfit={OFFICER} pose={officerPose} />
        {showLabels && officerIn && (
          <Label at={[0, 1.95, 0]} className={BUBBLE}>
            {labels.officer}
          </Label>
        )}
      </group>
      <group ref={lance} visible={false}>
        <Lance length={1.45} depth={0.55} sink={sink} />
      </group>
      {choice === "siram" && <PourStream stage={stage} />}
      <pointLight ref={glow} position={[SPOT.x, -0.15, SPOT.z]} color="#ff6a1a" intensity={0} distance={2.2} decay={2} />
    </group>
  );
}

function lerp2(a: { x: number; z: number }, b: { x: number; z: number }, k: number) {
  return { x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k };
}

/** Curahan air dari ember: butir-butir yang jatuh melengkung ke titik asap. */
function PourStream({ stage }: { stage: RefObject<Stage> }) {
  const COUNT = 90;
  const points = useRef<THREE.Points>(null);
  const res = useMemo(() => {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(new Float32Array(COUNT * 3), 3));
    const material = new THREE.PointsMaterial({ color: "#cfe6f7", size: 0.035, transparent: true, opacity: 0.85, depthWrite: false });
    const seeds = Array.from({ length: COUNT }, (_, i) => i / COUNT);
    return { geometry, material, seeds };
  }, []);
  useEffect(
    () => () => {
      res.geometry.dispose();
      res.material.dispose();
    },
    [res],
  );
  useFrame(() => {
    const p = points.current;
    if (!p) return;
    const t = stage.current.t;
    const pour = douseFrame(t).pour;
    p.visible = pour > 0.6;
    if (!p.visible) return;
    // Dari bibir ember di tangan kanan, melengkung turun ke celah.
    const from = new THREE.Vector3(YOU_NEAR.x + 0.32, 1.05, YOU_NEAR.z + 0.12);
    const to = new THREE.Vector3(SPOT.x, 0.02, SPOT.z);
    const pos = res.geometry.attributes.position as THREE.BufferAttribute;
    res.seeds.forEach((seed, i) => {
      const k = (seed + t * 1.6) % 1;
      const x = from.x + (to.x - from.x) * k + Math.sin(i * 12.9) * 0.025 * k;
      const z = from.z + (to.z - from.z) * k + Math.cos(i * 7.3) * 0.025 * k;
      const y = from.y + (to.y - from.y) * k * k + 0.12 * k * (1 - k);
      pos.setXYZ(i, x, y, z);
    });
    pos.needsUpdate = true;
  });
  return <points ref={points} geometry={res.geometry} material={res.material} frustumCulled={false} visible={false} />;
}

// --- Label ------------------------------------------------------------------------------

const CHIP = "pointer-events-none hidden whitespace-nowrap rounded-sm bg-black/60 px-1 text-[10px] tabular-nums leading-tight text-white/85 md:inline";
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

/** Ukuran bara bila dilaporkan sekarang, dihitung sekali dari model. */
let nowExtentCache: BurnedExtent | null = null;
function nowExtent(): BurnedExtent | null {
  if (!nowExtentCache) {
    const sim = createEmberSim();
    advanceTo(sim, DISCOVERY_HOURS);
    nowExtentCache = burnedExtent(sim);
  }
  return nowExtentCache;
}

/** Label yang mengikuti model; dipasang ulang hanya bila tahapannya berubah. */
function Labels({
  act,
  sign,
  near,
  report,
  reportedNow,
  found,
  reports,
  labels,
  stage,
}: Props & { stage: RefObject<Stage> }) {
  const [phase, setPhase] = useState({ revealed: false, done: false, later: false, extent: null as BurnedExtent | null });
  const choice = act === 0 ? (sign?.value ?? null) : act === 1 ? (near?.value ?? null) : (report?.value ?? null);
  useFrame(() => {
    const st = stage.current;
    const t = st.t;
    const revealed = act !== 0 || st.reveal >= 0.98;
    let done = false;
    let later = false;
    if (act === 1 && choice === "injak") done = stepFrame(t).back >= 1;
    if (act === 1 && choice === "siram") {
      later = douseFrame(t).later > 0;
      done = douseFrame(t).later >= 1;
    }
    if (act === 1 && choice === "menjauh") done = t > 3.6;
    if (act === 2 && report) done = st.hoursAfter >= reportHours(report.value) - DISCOVERY_HOURS - 1e-6;
    const e = st.extent;
    const moved =
      (phase.extent === null) !== (e === null) ||
      (phase.extent !== null && e !== null && (Math.abs(phase.extent.left - e.left) > 0.01 || Math.abs(phase.extent.right - e.right) > 0.01));
    if (revealed !== phase.revealed || done !== phase.done || later !== phase.later || (moved && (done || !choice || act === 0))) {
      setPhase({ revealed, done, later, extent: e });
    }
  });

  const e = phase.extent;
  const cx = e ? (e.left + e.right) / 2 : SPOT.x;
  const under = e ? -e.depth - 0.16 : -0.7;
  const left = faceBounds(-0.4).left;
  const right = faceBounds(-DRY_WATER_M).right;
  const smokeTop = 1.15;
  const now = nowExtent();

  return (
    <group>
      <Label at={[left + 0.22, -0.4, 0.03]}>{labels.depth(40)}</Label>
      <Label at={[faceBounds(-1).left + 0.24, -1, 0.03]}>{labels.depth(100)}</Label>
      <Label at={[right - 0.35, -DRY_WATER_M + 0.07, 0.03]}>
        <span className="text-[#9fd3f5]">{labels.waterLine}</span>
      </Label>

      {act < 2 && !(act === 1 && choice === "menjauh" && phase.done) && (
        <Label at={[SPOT.x + 0.45, smokeTop, SPOT.z]} className={BUBBLE}>
          {labels.smoke}
        </Label>
      )}

      {((act === 0 && choice && phase.revealed) || (act === 2 && report && phase.done)) && e && <WidthBar extent={e} />}
      {act === 1 && choice === "menjauh" && <InjectedWater stage={stage} />}
      {act === 0 && choice && phase.revealed && (
        <>
          <Label at={[cx, under, 0.03]} className={`${CHIP} text-[#ffb27a]`}>
            {labels.ember} · {labels.width(found.width)}
          </Label>
          <Label at={[e ? e.right + 0.45 : 1, -0.12, 0.03]}>{labels.opened}</Label>
        </>
      )}

      {act === 1 && choice === "injak" && phase.done && (
        <Label at={[SPOT.x + 0.75, -0.25, 0.03]} className={`${CHIP} text-[#ffb27a]`}>
          {labels.cavity}
        </Label>
      )}
      {act === 1 && choice === "siram" && !phase.later && (
        <Label at={[(e ? e.right : 0.8) + 0.5, -0.1, 0.03]} className={`${CHIP} text-[#9fd3f5]`}>
          {labels.wet}
        </Label>
      )}
      {act === 1 && choice === "siram" && phase.later && (
        <Label at={[SPOT.x + 0.45, smokeTop + 0.35, SPOT.z]} className={BUBBLE}>
          {labels.daysLater(labels.daysAfterDouse)}
        </Label>
      )}
      {act === 1 && choice === "menjauh" && phase.done && (
        <Label at={[(e ? e.right : 0.8) + 0.5, -0.3, 0.03]} className={`${CHIP} text-[#9fd3f5]`}>
          {labels.inject}
        </Label>
      )}

      {act === 2 && report && phase.done && (
        <Label at={[cx, under, 0.03]} className={`${CHIP} text-[#ffb27a]`}>
          {labels.ember} · {labels.width(reports[report.value].width)}
        </Label>
      )}
      {act === 2 && reportedNow && now && <DashedBox extent={now} />}
      {act === 2 && reportedNow && now && choice !== "sekarang" && (
        <Label at={[now.right + 0.5, -now.depth - 0.1, 0.03]} className={`${CHIP} text-[#ffc98a]`}>
          {labels.now}
        </Label>
      )}
      {act === 2 && choice === "tunggu" && phase.done && (
        <FlameLabel text={labels.flame} />
      )}
    </group>
  );
}

/** Label nyala di atas tempat bara naik ke permukaan. */
function FlameLabel({ text }: { text: string }) {
  const sim = useMemo(() => {
    const s = createEmberSim();
    advanceTo(s, reportHours("tunggu"));
    return s;
  }, []);
  const x = sim.stats.resurfaceX ?? 1;
  return (
    <Label at={[x, 1.1, -0.25]} className={BUBBLE}>
      {text}
    </Label>
  );
}

/** Garis putus jingga di bidang potong: lebar bara bila dilaporkan sekarang. */
function DashedBox({ extent }: { extent: BurnedExtent }) {
  const line = useMemo(() => {
    const pts = [
      new THREE.Vector3(extent.left, 0.02, 0),
      new THREE.Vector3(extent.left, -extent.depth, 0),
      new THREE.Vector3(extent.right, -extent.depth, 0),
      new THREE.Vector3(extent.right, 0.02, 0),
    ];
    const geometry = new THREE.BufferGeometry().setFromPoints(pts);
    const material = new THREE.LineDashedMaterial({ color: "#ffd9a8", dashSize: 0.08, gapSize: 0.05, transparent: true, opacity: 1, depthTest: false, toneMapped: false });
    const l = new THREE.Line(geometry, material);
    l.computeLineDistances();
    l.renderOrder = 6;
    return l;
  }, [extent]);
  useEffect(
    () => () => {
      line.geometry.dispose();
      (line.material as THREE.Material).dispose();
    },
    [line],
  );
  return <primitive object={line} position={[0, 0, 0.03]} />;
}

/** Garis ukur lebar bara: dari tepi kiri sampai tepi kanan daerah yang terbakar. */
function WidthBar({ extent }: { extent: BurnedExtent }) {
  const line = useMemo(() => {
    const y = -extent.depth - 0.05;
    const tick = 0.05;
    const pts = [
      [extent.left, y + tick, extent.left, y - tick],
      [extent.left, y, extent.right, y],
      [extent.right, y + tick, extent.right, y - tick],
    ].flatMap(([x0, y0, x1, y1]) => [new THREE.Vector3(x0, y0, 0), new THREE.Vector3(x1, y1, 0)]);
    const geometry = new THREE.BufferGeometry().setFromPoints(pts);
    const material = new THREE.LineBasicMaterial({ color: "#ffd9a8", transparent: true, opacity: 0.9, depthTest: false, toneMapped: false });
    const l = new THREE.LineSegments(geometry, material);
    l.renderOrder = 6;
    return l;
  }, [extent]);
  useEffect(
    () => () => {
      line.geometry.dispose();
      (line.material as THREE.Material).dispose();
    },
    [line],
  );
  return <primitive object={line} position={[0, 0, 0.03]} />;
}

/**
 * Air yang disuntikkan petugas, digambar biru tipis di bidang potong selebar
 * kolom yang disuntik, dari permukaan sampai muka air. Tepi atasnya mengikuti
 * permukaan yang melesak.
 */
function InjectedWater({ stage }: { stage: RefObject<Stage> }) {
  const COLS = 24;
  const mesh = useRef<THREE.Mesh>(null);
  const res = useMemo(() => {
    const geometry = new THREE.PlaneGeometry(1, 1, COLS, 1);
    const material = new THREE.MeshBasicMaterial({ color: "#5fb6ef", transparent: true, opacity: 0, depthWrite: false, fog: false, toneMapped: false });
    return { geometry, material };
  }, []);
  useEffect(
    () => () => {
      res.geometry.dispose();
      res.material.dispose();
    },
    [res],
  );
  const shaped = useRef(-1);
  useFrame(() => {
    const st = stage.current;
    const k = smooth(ramp(st.t, 3.1, 3.9));
    res.material.opacity = 0.32 * k;
    if (mesh.current) mesh.current.visible = k > 0.01;
    const e = nowExtent();
    if (!e || shaped.current === st.dropVersion) return;
    shaped.current = st.dropVersion;
    // Lebar suntikan sama dengan model: daerah terbakar ditambah tepi INJECT_MARGIN_M.
    const left = e.left - INJECT_MARGIN_M;
    const right = e.right + INJECT_MARGIN_M;
    const pos = res.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i <= COLS; i++) {
      const x = left + ((right - left) * i) / COLS;
      // Baris atas (indeks 0..COLS) di permukaan, baris bawah di muka air.
      pos.setXYZ(i, x, surfaceYAt(x, 0, st.drop) - 0.02, 0);
      pos.setXYZ(COLS + 1 + i, x, -DRY_WATER_M, 0);
    }
    pos.needsUpdate = true;
    res.geometry.computeBoundingSphere();
  });
  return <mesh ref={mesh} geometry={res.geometry} material={res.material} position={[0, 0, 0.02]} renderOrder={5} visible={false} />;
}
