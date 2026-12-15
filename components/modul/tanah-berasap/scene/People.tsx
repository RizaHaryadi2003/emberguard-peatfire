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
const HIP_Y = 0.86;
const LEG_LEN = 0.82;
const SHOULDER_Y = 1.36;
const ARM_LEN = 0.6;
const HEAD_Y = 1.5;

function useMaterials(outfit: Outfit) {
  const mats = useMemo(
    () => ({
      shirt: new THREE.MeshStandardMaterial({ color: outfit.shirt, roughness: 0.85 }),
      pants: new THREE.MeshStandardMaterial({ color: outfit.pants, roughness: 0.9 }),
      skin: new THREE.MeshStandardMaterial({ color: outfit.skin, roughness: 0.6 }),
      hair: new THREE.MeshStandardMaterial({ color: outfit.hair, roughness: 0.75 }),
      shoe: new THREE.MeshStandardMaterial({ color: "#1d1b19", roughness: 0.7 }),
      helmet: new THREE.MeshStandardMaterial({ color: outfit.helmet ?? "#ffffff", roughness: 0.35, metalness: 0.05 }),
      stripe: new THREE.MeshStandardMaterial({ color: outfit.stripe ?? "#ffffff", roughness: 0.4, emissive: outfit.stripe ?? "#000000", emissiveIntensity: 0.15 }),
    }),
    [outfit],
  );
  useEffect(() => () => Object.values(mats).forEach((m) => m.dispose()), [mats]);
  return mats;
}

/** Geometri bersama semua orang (dibuat sekali). */
const GEO = {
  leg: new THREE.CapsuleGeometry(0.068, LEG_LEN - 0.14, 4, 10).translate(0, -LEG_LEN / 2, 0),
  shoe: new THREE.BoxGeometry(0.11, 0.07, 0.24).translate(0, 0, 0.04),
  torso: new THREE.CapsuleGeometry(0.17, 0.34, 4, 12),
  hips: new THREE.CapsuleGeometry(0.15, 0.08, 4, 12),
  arm: new THREE.CapsuleGeometry(0.048, ARM_LEN - 0.1, 4, 8).translate(0, -ARM_LEN / 2, 0),
  hand: new THREE.SphereGeometry(0.05, 10, 8),
  neck: new THREE.CylinderGeometry(0.05, 0.055, 0.1, 8),
  head: new THREE.SphereGeometry(0.105, 18, 14),
  hair: new THREE.SphereGeometry(0.112, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.42),
  helmet: new THREE.SphereGeometry(0.13, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.5),
  brim: new THREE.CylinderGeometry(0.17, 0.17, 0.015, 20),
  stripe: new THREE.CylinderGeometry(0.175, 0.175, 0.035, 16, 1, true),
};

/**
 * Satu orang. Menghadap +z. `pose` dibaca tiap bingkai; `rightHand` dipasang
 * di tangan kanan (misalnya ember), ikut mengayun bersama lengannya.
 */
export function Person({ outfit, pose, rightHand }: { outfit: Outfit; pose: RefObject<Pose>; rightHand?: ReactNode }) {
  const m = useMaterials(outfit);
  const legL = useRef<THREE.Group>(null);
  const legR = useRef<THREE.Group>(null);
  const armL = useRef<THREE.Group>(null);
  const armR = useRef<THREE.Group>(null);
  const body = useRef<THREE.Group>(null);

  useFrame(() => {
    const p = pose.current;
    if (!p) return;
    const swing = Math.sin(p.stride) * 0.5 * p.walking;
    if (legL.current) legL.current.rotation.x = swing;
    if (legR.current) legR.current.rotation.x = -swing;
    // Lengan berayun berlawanan dengan kaki; menuang dan menahan pipa mengangkat lengan ke depan.
    const lift = -1.25 * p.pour;
    const hold = -0.95 * p.hold;
    if (armL.current) {
      armL.current.rotation.x = -swing * 0.8 * (1 - p.hold) + hold;
      armL.current.rotation.z = -0.12 + 0.25 * p.hold;
    }
    if (armR.current) {
      armR.current.rotation.x = swing * 0.8 * (1 - p.pour) * (1 - p.hold) + lift + hold;
      armR.current.rotation.z = 0.12 - 0.25 * p.hold;
    }
    if (body.current) {
      body.current.rotation.x = -0.22 * p.flinch + 0.05 * p.hold;
      // Tubuh naik-turun sedikit di tiap langkah.
      body.current.position.y = Math.abs(Math.cos(p.stride)) * 0.025 * p.walking;
    }
  });

  return (
    <group ref={body}>
      {[
        { ref: legL, x: -0.09 },
        { ref: legR, x: 0.09 },
      ].map(({ ref, x }) => (
        <group key={x} ref={ref} position={[x, HIP_Y, 0]}>
          <mesh geometry={GEO.leg} material={m.pants} castShadow />
          <mesh geometry={GEO.shoe} material={m.shoe} position={[0, -LEG_LEN + 0.02, 0]} castShadow />
        </group>
      ))}
      <mesh geometry={GEO.hips} material={m.pants} position={[0, HIP_Y + 0.02, 0]} rotation={[0, 0, Math.PI / 2]} scale={[1, 1, 0.8]} castShadow />
      <mesh geometry={GEO.torso} material={m.shirt} position={[0, 1.13, 0]} scale={[1, 1, 0.68]} castShadow />
      {outfit.stripe && <mesh geometry={GEO.stripe} material={m.stripe} position={[0, 1.04, 0]} scale={[1, 1, 0.7]} />}
      {[
        { ref: armL, x: -0.215 },
        { ref: armR, x: 0.215 },
      ].map(({ ref, x }) => (
        <group key={x} ref={ref} position={[x, SHOULDER_Y, 0]}>
          <mesh geometry={GEO.arm} material={m.shirt} castShadow />
          <mesh geometry={GEO.hand} material={m.skin} position={[0, -ARM_LEN + 0.02, 0]} />
          {x > 0 && rightHand && <group position={[0, -ARM_LEN, 0]}>{rightHand}</group>}
        </group>
      ))}
      <mesh geometry={GEO.neck} material={m.skin} position={[0, 1.4, 0]} />
      <mesh geometry={GEO.head} material={m.skin} position={[0, HEAD_Y, 0.005]} castShadow />
      {outfit.helmet ? (
        <group position={[0, HEAD_Y + 0.02, 0]}>
          <mesh geometry={GEO.helmet} material={m.helmet} castShadow />
          <mesh geometry={GEO.brim} material={m.helmet} position={[0, 0, 0.02]} />
        </group>
      ) : (
        <mesh geometry={GEO.hair} material={m.hair} position={[0, HEAD_Y + 0.008, -0.014]} rotation={[-0.35, 0, 0]} />
      )}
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
        <cylinderGeometry args={[0.13, 0.1, 0.24, 18, 1, true]} />
      </mesh>
      <mesh material={mats.body} position={[0, -0.29, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.1, 18]} />
      </mesh>
      <mesh material={mats.water} position={[0, -0.08, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.122, 18]} />
      </mesh>
      <mesh material={mats.handle} position={[0, -0.05, 0]} rotation={[0, Math.PI / 2, 0]}>
        <torusGeometry args={[0.13, 0.006, 6, 20, Math.PI]} />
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
    return new THREE.TubeGeometry(curve, 40, 0.025, 8, false);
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
        <cylinderGeometry args={[0.018, 0.018, length, 10]} />
      </mesh>
      <mesh material={mats.grip} position={[0, length - 0.12, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.022, 0.022, 0.26, 8]} />
      </mesh>
      <mesh ref={hoseRef} geometry={hose} material={mats.hose} visible={false} castShadow />
    </group>
  );
}
