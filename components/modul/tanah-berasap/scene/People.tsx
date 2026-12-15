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
  /** Caping anyaman (rupa rinci saja). */
  hat?: string;
  /** Warna sepatu bot karet (rupa rinci saja). */
  boots?: string;
};

export const RESIDENT: Outfit = { shirt: "#3f6f8c", pants: "#2b2f36", skin: "#a8734d", hair: "#1b1512" };
export const OFFICER: Outfit = { shirt: "#c98a1c", pants: "#3b3a33", skin: "#8f5f3e", hair: "#16110e", helmet: "#e3c235", stripe: "#d9e0e3" };

/**
 * Pakaian rupa rinci (Modul Saat Tanah Berasap): warga desa gambut dengan
 * kemeja kerja lengan panjang, celana panjang, sepatu bot karet, dan caping;
 * petugas dengan seragam lapangan, helm, dan sepatu bot. Kulit sawo matang.
 */
// Warna dipilih lebih gelap daripada yang tampak: cahaya diorama memucatkannya.
export const VILLAGER: Outfit = { shirt: "#34402c", pants: "#26231f", skin: "#4f301e", hair: "#0d0b0a", hat: "#a88a52", boots: "#171c15" };
export const FIELD_OFFICER: Outfit = { shirt: "#a0661a", pants: "#2a2a25", skin: "#4a2c1b", hair: "#0d0b0a", helmet: "#d6b22a", stripe: "#d9e0e3", boots: "#151514" };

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

/** Anggota tubuh yang mengecil ke ujung (bubut), panjang `len` ke arah −y. */
function taper(r0: number, r1: number, len: number, round = true): THREE.BufferGeometry {
  const pts: THREE.Vector2[] = [];
  const n = 10;
  // Ujung atas dan bawah dibulatkan seperempat lingkaran agar sambungan sendi tidak bersudut.
  if (round) for (let i = 0; i <= 4; i++) pts.push(new THREE.Vector2(r0 * Math.sin((i / 4) * Math.PI / 2), r0 * (1 - Math.cos(((4 - i) / 4) * Math.PI / 2)) * 0.6));
  for (let i = 0; i <= n; i++) {
    const k = i / n;
    // Sedikit menggembung di sepertiga atas, seperti otot.
    pts.push(new THREE.Vector2(lerp(r0, r1, k) * (1 + 0.08 * Math.sin(Math.PI * Math.min(1, k * 1.5))), -len * k));
  }
  if (round) for (let i = 1; i <= 4; i++) pts.push(new THREE.Vector2(r1 * Math.cos((i / 4) * Math.PI / 2), -len - r1 * Math.sin((i / 4) * Math.PI / 2) * 0.6));
  // Dibalik menjadi dari bawah ke atas (y naik) supaya normalnya menghadap keluar.
  return new THREE.LatheGeometry(pts.reverse(), 20);
}

/** Badan dari profil bubut: pinggang ramping, dada dan bahu lebih lebar, lalu dipipihkan. */
function torsoGeometry(): THREE.BufferGeometry {
  // Bahu melebar sampai pangkal lengan lalu melandai ke leher, sehingga
  // ujung atas lengan tertanam di bahu dan tidak menonjol seperti bantalan.
  const prof: [number, number][] = [
    [0.0, -0.27],
    [0.128, -0.26],
    [0.136, -0.18],
    [0.142, -0.08],
    [0.158, 0.03],
    [0.175, 0.12],
    [0.198, 0.2],
    [0.185, 0.238],
    [0.12, 0.258],
    [0.05, 0.266],
    [0.0, 0.268],
  ];
  // Titik profil dari bawah ke atas (y naik) supaya normalnya menghadap keluar.
  return new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), 28).scale(1, 1, 0.6);
}

/**
 * Geometri rupa rinci (dibuat sekali). Ukuran mengikuti orang dewasa ±1,63 m:
 * kepala ±0,22 m (sekitar 1/7,5 tinggi badan), leher, bahu bulat, tangan
 * dengan ibu jari, sepatu bot setinggi betis, dan caping kerucut.
 */
const DETAIL = {
  thigh: taper(0.08, 0.06, THIGH),
  shin: taper(0.058, 0.045, SHIN * 0.42, false),
  bootShaft: taper(0.064, 0.058, SHIN * 0.62, false).translate(0, -SHIN * 0.38, 0),
  bootFoot: new THREE.SphereGeometry(0.5, 22, 14).scale(0.105, 0.085, 0.27).translate(0, 0.02, 0.05),
  sole: new THREE.CylinderGeometry(0.5, 0.5, 1, 22).scale(0.11, 0.022, 0.28).translate(0, -0.012, 0.05),
  torso: torsoGeometry(),
  collar: new THREE.TorusGeometry(0.058, 0.014, 8, 24).rotateX(Math.PI / 2).scale(1, 1, 0.85),
  belt: new THREE.TorusGeometry(0.13, 0.016, 8, 32).rotateX(Math.PI / 2).scale(1, 1, 0.64),
  hips: new THREE.SphereGeometry(0.14, 22, 14).scale(1, 0.75, 0.66),
  upperArm: taper(0.05, 0.043, UPPER_ARM),
  forearm: taper(0.045, 0.036, FOREARM),
  cuff: new THREE.TorusGeometry(0.037, 0.008, 6, 18).rotateX(Math.PI / 2),
  palm: new THREE.SphereGeometry(0.5, 16, 12).scale(0.07, 0.095, 0.035),
  thumb: new THREE.CapsuleGeometry(0.012, 0.035, 4, 8),
  neck: new THREE.CylinderGeometry(0.046, 0.052, 0.1, 16),
  cranium: new THREE.SphereGeometry(0.098, 28, 20).scale(0.9, 1.02, 1),
  jaw: new THREE.SphereGeometry(0.07, 20, 14).scale(1, 0.85, 0.95),
  nose: new THREE.CapsuleGeometry(0.012, 0.022, 4, 8).rotateX(0.35),
  ear: new THREE.SphereGeometry(0.022, 10, 8).scale(0.45, 1, 0.75),
  hair: new THREE.SphereGeometry(0.104, 28, 14, 0, Math.PI * 2, 0, Math.PI * 0.42).scale(0.92, 1.04, 1.02),
  hat: new THREE.ConeGeometry(0.26, 0.12, 36, 1, true),
  hatTop: new THREE.SphereGeometry(0.018, 10, 8),
  hatBand: new THREE.TorusGeometry(0.085, 0.008, 6, 24).rotateX(Math.PI / 2),
};

/** Bayang lunak di tanah di bawah kaki: memastikan orang tampak menapak walau bayang matahari jatuh ke samping. */
function createContactShadowTexture(): THREE.CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const ctx = c.getContext("2d");
  if (!ctx) return null;
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, "rgba(0,0,0,0.55)");
  g.addColorStop(0.6, "rgba(0,0,0,0.22)");
  g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

function useDetailMaterials(outfit: Outfit) {
  const mats = useMemo(
    () => ({
      // Kain dan kulit tidak mengilap: kekasaran hampir penuh, tanpa logam.
      shirt: new THREE.MeshStandardMaterial({ color: outfit.shirt, roughness: 1 }),
      pants: new THREE.MeshStandardMaterial({ color: outfit.pants, roughness: 1 }),
      skin: new THREE.MeshStandardMaterial({ color: outfit.skin, roughness: 0.88 }),
      hair: new THREE.MeshStandardMaterial({ color: outfit.hair, roughness: 0.9 }),
      boot: new THREE.MeshStandardMaterial({ color: outfit.boots ?? "#222", roughness: 0.62 }),
      belt: new THREE.MeshStandardMaterial({ color: "#2a1f17", roughness: 0.8 }),
      hat: new THREE.MeshStandardMaterial({ color: outfit.hat ?? "#c7a66b", roughness: 1, side: THREE.DoubleSide }),
      helmet: new THREE.MeshStandardMaterial({ color: outfit.helmet ?? "#ffffff", roughness: 0.5 }),
      stripe: new THREE.MeshStandardMaterial({ color: outfit.stripe ?? "#ffffff", roughness: 0.4, emissive: outfit.stripe ?? "#000000", emissiveIntensity: 0.15 }),
      contact: new THREE.MeshBasicMaterial({ map: createContactShadowTexture(), transparent: true, depthWrite: false }),
    }),
    [outfit],
  );
  useEffect(
    () => () =>
      Object.values(mats).forEach((m) => {
        if ("map" in m && m.map) m.map.dispose();
        m.dispose();
      }),
    [mats],
  );
  return mats;
}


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
export function Person({ outfit, pose, rightHand, detail = false }: { outfit: Outfit; pose: RefObject<Pose>; rightHand?: ReactNode; detail?: boolean }) {
  const m = useMaterials(outfit);
  const d = useDetailMaterials(outfit);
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
    // Rupa rinci: saat berdiri diam, berat badan bergeser pelan dari kaki ke kaki.
    const idle = detail ? (1 - w) * (1 - p.hold) * (1 - p.pour) * (1 - p.flinch) : 0;
    const shift = Math.sin(breath.current * 0.45) * idle;
    if (body.current) {
      body.current.position.y = bob - 0.01 * w - 0.006 * Math.abs(shift);
      body.current.position.x = 0.014 * shift;
      body.current.rotation.x = -0.22 * p.flinch + 0.06 * p.hold + 0.04 * w;
      // Bergoyang sedikit ke kiri-kanan mengikuti kaki yang menapak.
      body.current.rotation.z = Math.sin(p.stride) * 0.025 * w + 0.018 * shift;
    }
    if (idle > 0) {
      // Lutut kaki yang tidak menumpu sedikit menekuk.
      if (kneeL.current) kneeL.current.rotation.x += 0.07 * Math.max(0, shift);
      if (kneeR.current) kneeR.current.rotation.x += 0.07 * Math.max(0, -shift);
      if (ankleL.current) ankleL.current.rotation.x -= 0.07 * Math.max(0, shift);
      if (ankleR.current) ankleR.current.rotation.x -= 0.07 * Math.max(0, -shift);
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
    // Sikap menahan pipa. Rupa rinci memegang lebih rendah dan lebih ke depan,
    // tepat pada pegangan pipa yang sudah masuk ke tanah.
    const holdArm = detail ? { sl: -0.55, zl: 0.22, el: -0.6, sr: -0.5, zr: -0.2, er: -0.6 } : { sl: -0.75, zl: 0.32, el: -1.15, sr: -0.55, zr: -0.3, er: -1.0 };
    // Lengan kiri: berayun, atau memegang pipa di depan dada.
    if (shoulderL.current) {
      shoulderL.current.rotation.x = lerp(armSwing, holdArm.sl, p.hold) - 0.25 * p.flinch;
      shoulderL.current.rotation.z = lerp(-0.08, holdArm.zl, p.hold) - 0.25 * p.flinch;
    }
    if (elbowL.current) elbowL.current.rotation.x = lerp(-0.2 - Math.max(0, armSwing) * 0.5, holdArm.el, p.hold);
    // Lengan kanan: berayun, mengangkat ember ke depan, atau memegang pipa.
    if (shoulderR.current) {
      const base = lerp(-armSwing * (1 - p.pour), -1.2 * p.pour, Math.min(1, p.pour * 1.5));
      shoulderR.current.rotation.x = lerp(base, holdArm.sr, p.hold) - 0.25 * p.flinch;
      shoulderR.current.rotation.z = lerp(0.08, holdArm.zr, p.hold) + 0.25 * p.flinch;
    }
    if (elbowR.current) {
      // Membawa ember: siku hampir lurus karena bebannya; saat menuang, siku menekuk sedikit.
      const carry = rightHand ? -0.08 : -0.2 - Math.max(0, -armSwing) * 0.5;
      elbowR.current.rotation.x = lerp(lerp(carry, -0.35, p.pour), holdArm.er, p.hold);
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

  if (detail) {
    const dLeg = (hip: RefObject<THREE.Group | null>, knee: RefObject<THREE.Group | null>, ankle: RefObject<THREE.Group | null>, x: number) => (
      <group ref={hip} position={[x, HIP_Y, 0]}>
        <mesh geometry={DETAIL.thigh} material={d.pants} castShadow />
        <group ref={knee} position={[0, -THIGH, 0]}>
          <mesh geometry={DETAIL.shin} material={d.pants} castShadow />
          {/* Sepatu bot karet setinggi betis. */}
          <mesh geometry={DETAIL.bootShaft} material={d.boot} castShadow />
          <group ref={ankle} position={[0, -SHIN, 0]}>
            <mesh geometry={DETAIL.bootFoot} material={d.boot} castShadow />
            <mesh geometry={DETAIL.sole} material={d.belt} />
          </group>
        </group>
      </group>
    );
    const dArm = (shoulder: RefObject<THREE.Group | null>, elbow: RefObject<THREE.Group | null>, x: number, side: 1 | -1, hand?: ReactNode) => (
      <group ref={shoulder} position={[x, SHOULDER_Y, 0]}>
        <mesh geometry={DETAIL.upperArm} material={d.shirt} castShadow />
        <group ref={elbow} position={[0, -UPPER_ARM, 0]}>
          {/* Kemeja lengan panjang sampai pergelangan, dengan manset. */}
          <mesh geometry={DETAIL.forearm} material={d.shirt} castShadow />
          <mesh geometry={DETAIL.cuff} material={d.shirt} position={[0, -FOREARM + 0.012, 0]} />
          <mesh geometry={DETAIL.palm} material={d.skin} position={[0, -FOREARM - 0.045, 0]} castShadow />
          <mesh geometry={DETAIL.thumb} material={d.skin} position={[-0.03 * side, -FOREARM - 0.035, 0.018]} rotation={[0.3, 0, 0.5 * side]} />
          {hand && <group position={[0, -FOREARM - 0.03, 0]}>{hand}</group>}
        </group>
      </group>
    );
    return (
      <group>
        {/* Bayang kontak di tanah, di luar tubuh supaya tidak ikut bergoyang. */}
        <mesh material={d.contact} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, 0.02]} renderOrder={2}>
          <planeGeometry args={[0.62, 0.5]} />
        </mesh>
        <group ref={body}>
          {dLeg(hipL, kneeL, ankleL, -0.09)}
          {dLeg(hipR, kneeR, ankleR, 0.09)}
          <mesh geometry={DETAIL.hips} material={d.pants} position={[0, HIP_Y + 0.03, 0]} castShadow />
          <mesh geometry={DETAIL.belt} material={d.belt} position={[0, HIP_Y + 0.1, 0]} />
          <group ref={chest} position={[0, 1.14, 0]}>
            <mesh geometry={DETAIL.torso} material={d.shirt} castShadow />
            <mesh geometry={DETAIL.collar} material={d.shirt} position={[0, 0.262, 0.004]} />
            {/* Garis pemantul menempel di badan (jari-jari badan ±0,145 m di ketinggian ini). */}
            {outfit.stripe && <mesh geometry={GEO.stripe} material={d.stripe} position={[0, -0.09, 0]} scale={[0.8, 1, 0.47]} />}
            <group position={[0, -1.14, 0]}>
              {dArm(shoulderL, elbowL, -0.2, -1)}
              {dArm(shoulderR, elbowR, 0.2, 1, rightHand)}
              <mesh geometry={DETAIL.neck} material={d.skin} position={[0, 1.42, 0]} castShadow />
              <group ref={head} position={[0, HEAD_Y, 0.005]}>
                <mesh geometry={DETAIL.cranium} material={d.skin} position={[0, 0.02, -0.005]} castShadow />
                <mesh geometry={DETAIL.jaw} material={d.skin} position={[0, -0.035, 0.02]} />
                <mesh geometry={DETAIL.nose} material={d.skin} position={[0, -0.004, 0.096]} />
                <mesh geometry={DETAIL.ear} material={d.skin} position={[-0.088, 0.0, -0.005]} />
                <mesh geometry={DETAIL.ear} material={d.skin} position={[0.088, 0.0, -0.005]} />
                <mesh geometry={DETAIL.hair} material={d.hair} position={[0, 0.03, -0.018]} rotation={[-0.3, 0, 0]} />
                {outfit.helmet ? (
                  <group position={[0, 0.045, 0]}>
                    <mesh geometry={GEO.helmet} material={d.helmet} castShadow />
                    <mesh geometry={GEO.brim} material={d.helmet} position={[0, 0.002, 0.012]} />
                  </group>
                ) : outfit.hat ? (
                  // Caping anyaman: kerucut lebar dan rendah, bertali di dagu tidak digambar.
                  <group position={[0, 0.115, 0]}>
                    <mesh geometry={DETAIL.hat} material={d.hat} castShadow />
                    <mesh geometry={DETAIL.hatTop} material={d.hat} position={[0, 0.06, 0]} />
                    <mesh geometry={DETAIL.hatBand} material={d.belt} position={[0, -0.03, 0]} />
                  </group>
                ) : null}
              </group>
            </group>
          </group>
        </group>
      </group>
    );
  }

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
