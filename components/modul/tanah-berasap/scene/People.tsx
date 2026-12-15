"use client";

import { useEffect, useMemo, useRef, type ReactNode, type RefObject } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";

// Orang, ember, dan pipa penyuntik air untuk Modul Saat Tanah Berasap.
//
// Ukurannya dalam meter, sama dengan diorama Modul Bara (bongkahan 4,4 m),
// jadi orang setinggi ±1,6 m langsung memberi patokan besar bara di bawahnya.
// Bentuknya sederhana tetapi beranggota: kaki dan lengan berayun saat
// berjalan, lengan kanan terangkat saat menuang ember.

/** Sikap orang yang diubah tiap bingkai oleh adegan. */
export type Pose = {
  /** Fase langkah (radian); bertambah selama orang berjalan. */
  stride: number;
  /** Seberapa kuat ayunan langkah (0 = berdiri diam, 1 = berjalan). */
  walking: number;
  /** Lengan kanan terangkat menuang ember (0–1). */
  pour: number;
  /** Kedua lengan menahan pipa di depan dada (0–1). */
  hold: number;
  /** Tubuh condong ke belakang karena kaget (0–1). */
  flinch: number;
};

export function createPose(): Pose {
  return { stride: 0, walking: 0, pour: 0, hold: 0, flinch: 0 };
}

export type Outfit = {
  shirt: string;
  pants: string;
  skin: string;
  hair: string;
  /** Helm petugas, bila ada. */
  helmet?: string;
  /** Garis pemantul cahaya pada baju petugas. */
  stripe?: string;
};

export const RESIDENT: Outfit = { shirt: "#3f6f8c", pants: "#2b2f36", skin: "#a8734d", hair: "#1b1512" };
export const OFFICER: Outfit = { shirt: "#c98a1c", pants: "#3b3a33", skin: "#8f5f3e", hair: "#16110e", helmet: "#e3c235", stripe: "#d9e0e3" };

/** Ukuran tubuh (m). */
const HIP_Y = 0.88;
const THIGH = 0.43;
const SHIN = 0.41;
const SHOULDER_Y = 1.37;
const UPPER_ARM = 0.29;
const FOREARM = 0.27;
const HEAD_Y = 1.52;

/** Ayunan paha (radian) pada langkah penuh. */
const SWING = 0.36;

/**
 * Berapa radian fase langkah per meter yang ditempuh. Dipilih agar telapak
 * yang menapak bergerak mundur sejauh tubuh maju (2 · panjang kaki · sin SWING
 * tiap setengah siklus), sehingga kaki tidak tampak tergelincir di tanah.
 */
export const STRIDE_PER_METER = Math.PI / (2 * (THIGH + SHIN) * Math.sin(SWING));

function useMaterials(outfit: Outfit) {
  const mats = useMemo(
    () => ({
      shirt: new THREE.MeshStandardMaterial({ color: outfit.shirt, roughness: 0.92 }),
      pants: new THREE.MeshStandardMaterial({ color: outfit.pants, roughness: 0.95 }),
      skin: new THREE.MeshStandardMaterial({ color: outfit.skin, roughness: 0.55 }),
      hair: new THREE.MeshStandardMaterial({ color: outfit.hair, roughness: 0.8 }),
      shoe: new THREE.MeshStandardMaterial({ color: "#2a2420", roughness: 0.75 }),
      helmet: new THREE.MeshStandardMaterial({ color: outfit.helmet ?? "#ffffff", roughness: 0.35, metalness: 0.05 }),
      stripe: new THREE.MeshStandardMaterial({ color: outfit.stripe ?? "#ffffff", roughness: 0.4, emissive: outfit.stripe ?? "#000000", emissiveIntensity: 0.15 }),
    }),
    [outfit],
  );
  useEffect(() => () => Object.values(mats).forEach((m) => m.dispose()), [mats]);
  return mats;
}

/**
 * Geometri bersama semua orang (dibuat sekali). Semua bagian membulat dan
 * bersegmen rapat supaya tidak ada sudut atau rusuk yang tampak lancip.
 */
const GEO = {
  thigh: new THREE.CapsuleGeometry(0.072, THIGH - 0.1, 8, 16).translate(0, -THIGH / 2, 0),
  shin: new THREE.CapsuleGeometry(0.06, SHIN - 0.08, 8, 16).translate(0, -SHIN / 2, 0),
  // Sepatu: bola yang dipipihkan, bukan kotak.
  shoe: new THREE.SphereGeometry(0.5, 20, 12).scale(0.1, 0.07, 0.24).translate(0, 0.005, 0.045),
  torso: new THREE.CapsuleGeometry(0.165, 0.32, 10, 24),
  hips: new THREE.CapsuleGeometry(0.14, 0.1, 8, 20),
  upperArm: new THREE.CapsuleGeometry(0.05, UPPER_ARM - 0.06, 8, 14).translate(0, -UPPER_ARM / 2, 0),
  forearm: new THREE.CapsuleGeometry(0.043, FOREARM - 0.05, 8, 14).translate(0, -FOREARM / 2, 0),
  hand: new THREE.SphereGeometry(0.046, 16, 12).scale(0.85, 1.15, 0.7),
  neck: new THREE.CapsuleGeometry(0.048, 0.06, 6, 14),
  head: new THREE.SphereGeometry(0.103, 28, 20).scale(0.94, 1.08, 1),
  hair: new THREE.SphereGeometry(0.111, 28, 14, 0, Math.PI * 2, 0, Math.PI * 0.45).scale(0.95, 1.06, 1.02),
  helmet: new THREE.SphereGeometry(0.128, 28, 14, 0, Math.PI * 2, 0, Math.PI * 0.5),
  // Tepi helm dari torus pipih: bibirnya membulat, tidak bersudut seperti silinder.
  brim: new THREE.TorusGeometry(0.135, 0.016, 10, 36).rotateX(Math.PI / 2).scale(1, 0.6, 1.12),
  stripe: new THREE.TorusGeometry(0.172, 0.014, 8, 36).rotateX(Math.PI / 2),
};

const lerp = THREE.MathUtils.lerp;

/**
 * Satu orang. Menghadap +z. `pose` dibaca tiap bingkai; `rightHand` dipasang
 * di tangan kanan (misalnya ember), ikut mengayun bersama lengannya.
 *
 * Gerak jalannya mengikuti siklus langkah sungguhan: paha berayun dari
 * pinggul, lutut menekuk saat kaki diayunkan ke depan lalu lurus kembali
 * sebelum menapak, telapak tetap mendatar di tanah, pinggul dan bahu berputar
 * berlawanan, dan tubuh naik-turun dua kali tiap siklus. Lengan berayun
 * berlawanan dengan kaki dengan siku sedikit menekuk.
 */
export function Person({ outfit, pose, rightHand }: { outfit: Outfit; pose: RefObject<Pose>; rightHand?: ReactNode }) {
  const m = useMaterials(outfit);
  const hipL = useRef<THREE.Group>(null);
  const hipR = useRef<THREE.Group>(null);
  const kneeL = useRef<THREE.Group>(null);
  const kneeR = useRef<THREE.Group>(null);
  const ankleL = useRef<THREE.Group>(null);
  const ankleR = useRef<THREE.Group>(null);
  const shoulderL = useRef<THREE.Group>(null);
  const shoulderR = useRef<THREE.Group>(null);
  const elbowL = useRef<THREE.Group>(null);
  const elbowR = useRef<THREE.Group>(null);
  const body = useRef<THREE.Group>(null);
  const chest = useRef<THREE.Group>(null);
  const head = useRef<THREE.Group>(null);
  // Fase napas awal berbeda per pakaian, supaya dua orang tidak bernapas serempak.
  const breath = useRef(outfit.helmet ? 2.3 : 0);

  useFrame((_, dt) => {
    const p = pose.current;
    if (!p) return;
    breath.current += Math.min(dt, 0.1);
    const w = p.walking;
    const legs = [
      { hip: hipL, knee: kneeL, ankle: ankleL, phase: p.stride },
      { hip: hipR, knee: kneeR, ankle: ankleR, phase: p.stride + Math.PI },
    ];
    for (const { hip, knee, ankle, phase } of legs) {
      // Paha: maju–mundur. Lutut menekuk hanya saat kaki diayun ke depan
      // (fase ayun), paling dalam di tengahnya.
      const thigh = -Math.sin(phase) * SWING * w;
      const swingPhase = Math.max(0, Math.cos(phase));
      const bend = (0.08 + 0.95 * swingPhase * swingPhase) * w;
      if (hip.current) hip.current.rotation.x = thigh;
      if (knee.current) knee.current.rotation.x = bend;
      // Telapak tetap sejajar tanah: batalkan putaran paha dan lutut.
      if (ankle.current) ankle.current.rotation.x = -(thigh + bend) + 0.1 * swingPhase * w;
    }

    // Tubuh naik-turun dua kali tiap siklus; lutut yang menekuk menurunkan pinggul sedikit.
    const bob = (Math.abs(Math.cos(p.stride)) - 0.6) * 0.03 * w;
    if (body.current) {
      body.current.position.y = bob - 0.01 * w;
      body.current.rotation.x = -0.22 * p.flinch + 0.06 * p.hold + 0.04 * w;
      // Bergoyang sedikit ke kiri-kanan mengikuti kaki yang menapak.
      body.current.rotation.z = Math.sin(p.stride) * 0.025 * w;
    }
    if (chest.current) {
      // Bahu berputar berlawanan dengan pinggul; napas pelan saat diam.
      chest.current.rotation.y = Math.sin(p.stride) * 0.12 * w;
      chest.current.scale.setScalar(1 + Math.sin(breath.current * 1.6) * 0.008 * (1 - w));
    }
    if (head.current) {
      // Kepala menahan putaran bahu agar pandangan tetap ke depan, sesekali menoleh saat diam.
      head.current.rotation.y = -Math.sin(p.stride) * 0.1 * w + Math.sin(breath.current * 0.37) * 0.12 * (1 - w) * (1 - p.hold);
      head.current.rotation.x = 0.06 * p.pour + 0.18 * p.hold - 0.1 * p.flinch;
    }

    const armSwing = Math.sin(p.stride) * 0.42 * w;
    // Lengan kiri: berayun, atau memegang pipa di depan dada.
    if (shoulderL.current) {
      shoulderL.current.rotation.x = lerp(armSwing, -0.75, p.hold) - 0.25 * p.flinch;
      shoulderL.current.rotation.z = lerp(-0.08, 0.32, p.hold) - 0.25 * p.flinch;
    }
    if (elbowL.current) elbowL.current.rotation.x = lerp(-0.2 - Math.max(0, armSwing) * 0.5, -1.15, p.hold);
    // Lengan kanan: berayun, mengangkat ember ke depan, atau memegang pipa.
    if (shoulderR.current) {
      const base = lerp(-armSwing * (1 - p.pour), -1.2 * p.pour, Math.min(1, p.pour * 1.5));
      shoulderR.current.rotation.x = lerp(base, -0.55, p.hold) - 0.25 * p.flinch;
      shoulderR.current.rotation.z = lerp(0.08, -0.3, p.hold) + 0.25 * p.flinch;
    }
    if (elbowR.current) {
      // Membawa ember: siku hampir lurus karena bebannya; saat menuang, siku menekuk sedikit.
      const carry = rightHand ? -0.08 : -0.2 - Math.max(0, -armSwing) * 0.5;
      elbowR.current.rotation.x = lerp(lerp(carry, -0.35, p.pour), -1.0, p.hold);
    }
  });

  const leg = (hip: RefObject<THREE.Group | null>, knee: RefObject<THREE.Group | null>, ankle: RefObject<THREE.Group | null>, x: number) => (
    <group ref={hip} position={[x, HIP_Y, 0]}>
      <mesh geometry={GEO.thigh} material={m.pants} castShadow />
      <group ref={knee} position={[0, -THIGH, 0]}>
        <mesh geometry={GEO.shin} material={m.pants} castShadow />
        <group ref={ankle} position={[0, -SHIN, 0]}>
          <mesh geometry={GEO.shoe} material={m.shoe} position={[0, -0.025, 0]} castShadow />
        </group>
      </group>
    </group>
  );

  const arm = (
    shoulder: RefObject<THREE.Group | null>,
    elbow: RefObject<THREE.Group | null>,
    x: number,
    hand?: ReactNode,
  ) => (
    <group ref={shoulder} position={[x, SHOULDER_Y, 0]}>
      <mesh geometry={GEO.upperArm} material={m.shirt} castShadow />
      <group ref={elbow} position={[0, -UPPER_ARM, 0]}>
        <mesh geometry={GEO.forearm} material={m.skin} castShadow />
        <mesh geometry={GEO.hand} material={m.skin} position={[0, -FOREARM - 0.02, 0]} />
        {hand && <group position={[0, -FOREARM - 0.03, 0]}>{hand}</group>}
      </group>
    </group>
  );

  return (
    <group ref={body}>
      {leg(hipL, kneeL, ankleL, -0.088)}
      {leg(hipR, kneeR, ankleR, 0.088)}
      <mesh geometry={GEO.hips} material={m.pants} position={[0, HIP_Y + 0.04, 0]} rotation={[0, 0, Math.PI / 2]} scale={[1, 1, 0.78]} castShadow />
      <group ref={chest} position={[0, 1.14, 0]}>
        <mesh geometry={GEO.torso} material={m.shirt} scale={[1, 1, 0.66]} castShadow />
        {outfit.stripe && <mesh geometry={GEO.stripe} material={m.stripe} position={[0, -0.09, 0]} scale={[1, 1, 0.68]} />}
        <group position={[0, -1.14, 0]}>
          {arm(shoulderL, elbowL, -0.215)}
          {arm(shoulderR, elbowR, 0.215, rightHand)}
          <mesh geometry={GEO.neck} material={m.skin} position={[0, 1.42, 0]} />
          <group ref={head} position={[0, HEAD_Y, 0.005]}>
            <mesh geometry={GEO.head} material={m.skin} castShadow />
            {outfit.helmet ? (
              <group position={[0, 0.022, 0]}>
                <mesh geometry={GEO.helmet} material={m.helmet} castShadow />
                <mesh geometry={GEO.brim} material={m.helmet} position={[0, 0.002, 0.012]} />
              </group>
            ) : (
              <mesh geometry={GEO.hair} material={m.hair} position={[0, 0.01, -0.016]} rotation={[-0.32, 0, 0]} />
            )}
          </group>
        </group>
      </group>
    </group>
  );
}

/** Ember plastik berisi air, tergantung pada pegangannya. */
export function Bucket({ tilt }: { tilt: RefObject<number> }) {
  const group = useRef<THREE.Group>(null);
  const mats = useMemo(
    () => ({
      body: new THREE.MeshStandardMaterial({ color: "#2f6fb0", roughness: 0.45, side: THREE.DoubleSide }),
      handle: new THREE.MeshStandardMaterial({ color: "#c9ced2", roughness: 0.3, metalness: 0.6 }),
      water: new THREE.MeshStandardMaterial({ color: "#6fa9cf", roughness: 0.1, transparent: true, opacity: 0.85 }),
    }),
    [],
  );
  useEffect(() => () => Object.values(mats).forEach((m) => m.dispose()), [mats]);
  useFrame(() => {
    // Ember dimiringkan ke depan saat dituang.
    if (group.current) group.current.rotation.x = 1.9 * (tilt.current ?? 0);
  });
  return (
    <group ref={group}>
      <mesh material={mats.body} position={[0, -0.17, 0]} castShadow>
        <cylinderGeometry args={[0.13, 0.1, 0.24, 28, 1, true]} />
      </mesh>
      <mesh material={mats.body} position={[0, -0.29, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.1, 28]} />
      </mesh>
      {/* Bibir ember membulat, bukan tepi tipis yang tajam. */}
      <mesh material={mats.body} position={[0, -0.05, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.13, 0.009, 8, 32]} />
      </mesh>
      <mesh material={mats.water} position={[0, -0.08, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.122, 28]} />
      </mesh>
      <mesh material={mats.handle} position={[0, -0.05, 0]} rotation={[0, Math.PI / 2, 0]}>
        <torusGeometry args={[0.13, 0.006, 8, 28, Math.PI]} />
      </mesh>
    </group>
  );
}

/**
 * Pipa penyuntik air petugas (lance): pipa logam lurus dengan pegangan,
 * disambung selang ke luar bongkahan. `sink` 0–1 seberapa dalam ujungnya
 * sudah masuk ke tanah.
 */
export function Lance({ length, sink, depth }: { length: number; sink: RefObject<number>; depth: number }) {
  const pipe = useRef<THREE.Group>(null);
  const mats = useMemo(
    () => ({
      metal: new THREE.MeshStandardMaterial({ color: "#a7afb5", roughness: 0.3, metalness: 0.85 }),
      grip: new THREE.MeshStandardMaterial({ color: "#232323", roughness: 0.8 }),
      hose: new THREE.MeshStandardMaterial({ color: "#b5462e", roughness: 0.7 }),
    }),
    [],
  );
  useEffect(() => () => Object.values(mats).forEach((m) => m.dispose()), [mats]);
  const hose = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, length - 0.05, 0),
      new THREE.Vector3(0.25, length - 0.25, -0.05),
      // Selang berbaring di tanah menuju sisi belakang bongkahan.
      new THREE.Vector3(0.45, depth + 0.06, -0.3),
      new THREE.Vector3(0.9, depth + 0.03, -0.62),
      new THREE.Vector3(1.25, depth + 0.03, -0.92),
    ]);
    return new THREE.TubeGeometry(curve, 64, 0.025, 14, false);
  }, [length, depth]);
  const hoseRef = useRef<THREE.Mesh>(null);
  useEffect(() => () => hose.dispose(), [hose]);
  useFrame(() => {
    const k = sink.current ?? 0;
    if (pipe.current) pipe.current.position.y = -depth * k;
    // Selang dibentuk untuk pipa yang sudah masuk penuh; sebelum itu disembunyikan
    // agar tidak tampak melayang di atas tanah.
    if (hoseRef.current) hoseRef.current.visible = k >= 0.99;
  });
  return (
    <group ref={pipe}>
      <mesh material={mats.metal} position={[0, length / 2, 0]} castShadow>
        <cylinderGeometry args={[0.018, 0.018, length, 16]} />
      </mesh>
      <mesh material={mats.grip} position={[0, length - 0.12, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <capsuleGeometry args={[0.024, 0.22, 6, 14]} />
      </mesh>
      <mesh ref={hoseRef} geometry={hose} material={mats.hose} visible={false} castShadow />
    </group>
  );
}
