"use client";

import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { createBoreWell } from "@/components/modul/shared/scene/props/structures";
import { createWoodTexture } from "@/components/modul/shared/scene/props/textures";
import { useFrame } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import { EMBERS, WELL_REACH_M, WELL_SLOTS } from "@/lib/model/rewet";
import { seeded } from "@/lib/random";
import { PLAN_SCALE, xOfMeters, zOfMeters } from "./longSection";

// Sumur bor dan bara di penampang memanjang (babak 03).
//
// Bara memakai warna yang sama dengan Modul Bara (faceMaterial.ts): merah tua
// seperti arang di dalam abu, naik ke jingga, tidak pernah sampai putih,
// dan berdenyut pelan seperti bernapas, bukan berkedip seperti nyala api.

/** Warna bara Modul Bara, dari redup ke paling panas. */
const EMBER_DIM = new THREE.Color(0.42, 0.045, 0.006);
const EMBER_MID = new THREE.Color(0.95, 0.3, 0.03);
const EMBER_HOT = new THREE.Color(1.0, 0.54, 0.14);
const ASH = new THREE.Color("#4a4a46");

/** Lama semburan air sekali pompa (detik). PENYAJIAN. */
const SPRAY_SEC = 2.6;

/** Lama bara meredup sampai padam (detik). PENYAJIAN. */
const QUENCH_SEC = 1.4;

const REACH = WELL_REACH_M * PLAN_SCALE;
const DROPS = 220;

function Ember({ index, out, reducedMotion }: { index: number; out: boolean; reducedMotion: boolean }) {
  const e = EMBERS[index];
  const res = useMemo(() => {
    const rand = seeded(31 + index);
    const geom = new THREE.DodecahedronGeometry(1, 0);
    const mat = new THREE.MeshStandardMaterial({ color: "#1a0a04", roughness: 0.9, emissive: EMBER_MID.clone(), emissiveIntensity: 1.6 });
    const glowGeom = new THREE.CircleGeometry(3.4, 32);
    glowGeom.rotateX(-Math.PI / 2);
    const glowMat = new THREE.MeshBasicMaterial({
      color: "#ff5a14",
      transparent: true,
      opacity: 0.35,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    // Beberapa bongkah setengah terbenam: gambut yang membara di bawah permukaan.
    const lumps = Array.from({ length: 6 }, () => ({
      x: (rand() - 0.5) * 3,
      z: (rand() - 0.5) * 2.2,
      r: 0.5 + rand() * 0.45,
    }));
    return { geom, mat, glowGeom, glowMat, lumps };
  }, [index]);
  useEffect(
    () => () => {
      res.geom.dispose();
      res.mat.dispose();
      res.glowGeom.dispose();
      res.glowMat.dispose();
    },
    [res],
  );

  const heat = useRef(out ? 0 : 1);
  const clock = useRef(index * 1.7);
  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    clock.current += dt;
    const want = out ? 0 : 1;
    heat.current = reducedMotion ? want : heat.current + Math.sign(want - heat.current) * Math.min(Math.abs(want - heat.current), dt / QUENCH_SEC);
    // Napas bara: lambat, sekitar sekali dalam tiga detik.
    const breathe = reducedMotion ? 1 : 0.8 + 0.2 * Math.sin(clock.current * 2.1);
    const glow = heat.current * breathe;
    const c = new THREE.Color().copy(EMBER_DIM).lerp(EMBER_MID, Math.min(1, glow * 1.4));
    if (glow > 0.75) c.lerp(EMBER_HOT, (glow - 0.75) * 4 * 0.6);
    res.mat.emissive.copy(c);
    res.mat.emissiveIntensity = 1.8 * heat.current;
    res.mat.color.copy(ASH).lerp(new THREE.Color("#1a0a04"), heat.current);
    res.glowMat.opacity = 0.4 * glow;
  });

  return (
    <group position={[xOfMeters(e.x), 0, zOfMeters(e.y)]}>
      <mesh geometry={res.glowGeom} material={res.glowMat} position={[0, 0.06, 0]} renderOrder={2} />
      {res.lumps.map((l, i) => (
        <mesh key={i} geometry={res.geom} material={res.mat} position={[l.x, -l.r * 0.35, l.z]} scale={l.r} castShadow />
      ))}
    </group>
  );
}

/** Pipa sumur bor dengan kepala pompa. */
function WellPipe({ slot, pumpKey, reducedMotion }: { slot: number; pumpKey: number; reducedMotion: boolean }) {
  const w = WELL_SLOTS[slot];
  const res = useMemo(() => {
    // Sumur bor prosedural: pipa paralon dengan sambungan, siku, pompa mesin
    // di atas rangka kayu, dan selang (props/structures.ts).
    const well = createBoreWell();
    const pipe = well.pvc;
    const box = mergeGeometries([well.pump, well.hose], false);
    well.pump.dispose();
    well.hose.dispose();
    const frame = well.frame;
    const grain = createWoodTexture(11);
    const pipeMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.32, metalness: 0.05 });
    const pumpMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.15 });
    const frameMat = new THREE.MeshStandardMaterial({ vertexColors: true, map: grain, roughness: 0.9 });
    const ringGeom = new THREE.RingGeometry(REACH - 0.25, REACH, 64);
    ringGeom.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({ color: "#9fe0ff", transparent: true, opacity: 0.7, depthWrite: false });
    const wetGeom = new THREE.CircleGeometry(REACH, 64);
    wetGeom.rotateX(-Math.PI / 2);
    const wetMat = new THREE.MeshBasicMaterial({ color: "#5fb4e0", transparent: true, opacity: 0, depthWrite: false });
    // Butir air semburan.
    const dropGeom = new THREE.BufferGeometry();
    dropGeom.setAttribute("position", new THREE.BufferAttribute(new Float32Array(DROPS * 3), 3));
    const dropMat = new THREE.PointsMaterial({ color: "#cfeeff", size: 3, sizeAttenuation: false, transparent: true, opacity: 0.9, depthWrite: false });
    const rand = seeded(5);
    const drops = Array.from({ length: DROPS }, () => ({
      angle: rand() * Math.PI * 2,
      reach: Math.sqrt(rand()) * REACH,
      delay: rand() * 0.9,
    }));
    return { pipe, box, frame, grain, pipeMat, pumpMat, frameMat, ringGeom, ringMat, wetGeom, wetMat, dropGeom, dropMat, drops };
  }, []);
  useEffect(
    () => () => {
      for (const g of [res.pipe, res.box, res.frame, res.ringGeom, res.wetGeom, res.dropGeom]) g.dispose();
      for (const m of [res.pipeMat, res.pumpMat, res.frameMat, res.ringMat, res.wetMat, res.dropMat]) m.dispose();
      res.grain.dispose();
    },
    [res],
  );

  const sprayT = useRef(Infinity);
  const wet = useRef(0);
  const points = useRef<THREE.Points>(null);
  useEffect(() => {
    if (pumpKey > 0) sprayT.current = 0;
  }, [pumpKey]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    // Lahan di sekitar sumur menjadi basah setelah dipompa.
    const wantWet = pumpKey > 0 ? 0.28 : 0;
    wet.current = reducedMotion ? wantWet : THREE.MathUtils.damp(wet.current, wantWet, 1.5, dt);
    res.wetMat.opacity = wet.current;

    const p = points.current;
    if (!p) return;
    sprayT.current += dt;
    const t = sprayT.current;
    p.visible = !reducedMotion && t < SPRAY_SEC + 1;
    if (!p.visible) return;
    const arr = (res.dropGeom.attributes.position as THREE.BufferAttribute).array as Float32Array;
    const top = 3.4;
    res.drops.forEach((d, i) => {
      // Tiap butir terbang melengkung dari mulut pipa ke tanah, berulang selama semburan.
      const life = t - d.delay;
      const k = life < 0 || t > SPRAY_SEC + d.delay ? -1 : (life % 1) / 1;
      if (k < 0) {
        arr.set([0, -50, 0], i * 3);
        return;
      }
      const r = d.reach * k;
      arr.set([Math.cos(d.angle) * r, top + 4 * k * (1 - k) * 2.2 - top * k, Math.sin(d.angle) * r], i * 3);
    });
    res.dropGeom.attributes.position.needsUpdate = true;
  });

  return (
    <group position={[xOfMeters(w.x), 0, zOfMeters(w.y)]}>
      <mesh geometry={res.wetGeom} material={res.wetMat} position={[0, 0.07, 0]} renderOrder={2} />
      <mesh geometry={res.ringGeom} material={res.ringMat} position={[0, 0.08, 0]} renderOrder={2} />
      <group scale={[2.6, 3.4, 2.6]}>
        <mesh geometry={res.pipe} material={res.pipeMat} castShadow />
        <mesh geometry={res.box} material={res.pumpMat} castShadow />
        <mesh geometry={res.frame} material={res.frameMat} castShadow />
      </group>
      <points ref={points} geometry={res.dropGeom} material={res.dropMat} visible={false} renderOrder={4} />
    </group>
  );
}

/** Patok tempat sumur yang belum dipilih. */
function WellStake({ slot, name, showLabels }: { slot: number; name: string; showLabels: boolean }) {
  const w = WELL_SLOTS[slot];
  return (
    <group position={[xOfMeters(w.x), 0, zOfMeters(w.y)]}>
      <mesh position={[0, 0.9, 0]}>
        <cylinderGeometry args={[0.1, 0.1, 1.8, 6]} />
        <meshStandardMaterial color="#e8eef2" roughness={0.6} />
      </mesh>
      {showLabels && (
        <group position={[0, 2.8, 0]}>
          <Html center zIndexRange={[10, 0]}>
            <span className="pointer-events-none hidden rounded-full border border-[#9fe0ff]/60 bg-black/60 px-1.5 text-[10px] font-semibold text-[#cfeeff] md:inline">
              {name}
            </span>
          </Html>
        </group>
      )}
    </group>
  );
}

export default function WellsEmbers({
  well,
  quenched,
  pumpKey,
  names,
  showLabels,
  reducedMotion,
}: {
  well: number | null;
  quenched: readonly number[];
  pumpKey: number;
  names: readonly string[];
  showLabels: boolean;
  reducedMotion: boolean;
}) {
  return (
    <group>
      {EMBERS.map((_, i) => (
        <Ember key={i} index={i} out={quenched.includes(i)} reducedMotion={reducedMotion} />
      ))}
      {WELL_SLOTS.map((_, i) =>
        i === well ? (
          <group key={i}>
            <WellPipe key={`p${i}`} slot={i} pumpKey={pumpKey} reducedMotion={reducedMotion} />
            {showLabels && (
              <group position={[xOfMeters(WELL_SLOTS[i].x), 5.6, zOfMeters(WELL_SLOTS[i].y)]}>
                <Html center zIndexRange={[10, 0]}>
                  <span className="pointer-events-none hidden rounded-full bg-[#9fe0ff] px-1.5 text-[10px] font-semibold text-[#08202e] md:inline">
                    {names[i]}
                  </span>
                </Html>
              </group>
            )}
          </group>
        ) : (
          <WellStake key={i} slot={i} name={names[i]} showLabels={showLabels} />
        ),
      )}
    </group>
  );
}
