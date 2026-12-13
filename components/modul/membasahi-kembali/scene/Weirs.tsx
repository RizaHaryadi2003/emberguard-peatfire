"use client";

import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { CANAL_BED_Y, CANAL_WIDTH, xOfMeters } from "./longSection";
import { grainUV } from "@/components/modul/shared/scene/props/structures";
import { createWoodTexture } from "@/components/modul/shared/scene/props/textures";

// Sekat kanal di penampang memanjang.
//
// Bentuknya mengikuti sekat Modul Kanal (weir.ts): papan kayu yang dipancang
// melintang kanal dengan tiang di atasnya, karena begitulah sekat yang
// dibangun kelompok masyarakat. Bedanya, di sini papannya disusun dari
// beberapa bilah, supaya babak 02 dapat memperlihatkan bilah yang retak dan
// lepas satu per satu.

/** Jumlah bilah papan dari dasar sampai bibir kanal. */
export const PLANKS = 5;

/** Tebal sekat ke arah memanjang kanal (satuan adegan). */
const THICKNESS = 1.3;

/** Tinggi puncak sekat di atas permukaan tanah (satuan adegan). */
const CREST = 0.6;

/** Tinggi tiang di atas puncak sekat (satuan adegan). */
const POST_RISE = 1.6;

const PLANK_COLOR = new THREE.Color("#7a5a32");
const POST_COLOR = new THREE.Color("#4a3620");
/** Kayu yang lapuk dan retak: lebih gelap. */
const ROTTEN_COLOR = new THREE.Color("#3e2c18");

/**
 * Jumlah bilah yang sudah lepas pada keadaan sekat `condition` (0-1).
 * Sekat utuh tidak kehilangan apa pun; sekat jebol tinggal dua bilah
 * terbawah, sehingga air lewat di atasnya. PENYAJIAN.
 */
export function missingPlanks(condition: number): number {
  if (condition >= 0.999) return 0;
  return Math.min(PLANKS - 2, Math.max(1, Math.round((1 - condition) * 3)));
}

function Weir({ at, condition, reducedMotion }: { at: number; condition: number; reducedMotion: boolean }) {
  const res = useMemo(() => {
    const box = new THREE.BoxGeometry(1, 1, 1);
    box.translate(0, 0.5, 0);
    // Papan berserat memanjang (melintang kanal) dan tiang berserat tegak:
    // tekstur serat kayu prosedural, tanpa berkas gambar.
    const plank = grainUV(box.clone(), "z");
    const post = grainUV(box.clone(), "y");
    const grain = createWoodTexture(7);
    const plankMat = new THREE.MeshStandardMaterial({ color: PLANK_COLOR, map: grain, roughness: 0.82 });
    const rottenMat = new THREE.MeshStandardMaterial({ color: ROTTEN_COLOR, map: grain, roughness: 0.92 });
    const postMat = new THREE.MeshStandardMaterial({ color: POST_COLOR, map: grain, roughness: 0.85 });
    const crackMat = new THREE.MeshBasicMaterial({ color: "#120a04" });
    // Air yang merembes lewat sekat yang rusak: tirai air tipis yang berdenyut.
    const seepMat = new THREE.MeshStandardMaterial({
      color: "#d6f1ff",
      emissive: "#2a7fb8",
      emissiveIntensity: 0.9,
      transparent: true,
      opacity: 0.7,
      depthWrite: false,
    });
    return { box, plank, post, grain, plankMat, rottenMat, postMat, crackMat, seepMat };
  }, []);
  useEffect(
    () => () => {
      for (const g of [res.box, res.plank, res.post]) g.dispose();
      res.grain.dispose();
      for (const m of [res.plankMat, res.rottenMat, res.postMat, res.crackMat, res.seepMat]) m.dispose();
    },
    [res],
  );

  const group = useRef<THREE.Group>(null);
  const seep = useRef<THREE.Mesh>(null);
  const shown = useRef(reducedMotion ? 1 : 0);
  const clock = useRef(0);
  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    // Sekat tumbuh dari dasar kanal saat dipasang, seperti di Modul Kanal.
    shown.current = Math.min(1, shown.current + dt * 1.6);
    if (group.current) group.current.scale.y = reducedMotion ? 1 : shown.current;
    clock.current += dt;
    if (seep.current && !reducedMotion) {
      const m = seep.current.material as THREE.MeshStandardMaterial;
      m.opacity = 0.55 + 0.2 * Math.sin(clock.current * 5);
    }
  });

  const full = CREST - CANAL_BED_Y;
  const plankH = full / PLANKS;
  const width = CANAL_WIDTH + 0.7;
  const missing = missingPlanks(condition);
  const standing = PLANKS - missing;
  const cracked = condition < 0.999;
  // Tiang ikut miring saat sekatnya jebol.
  const lean = (1 - condition) * 0.22;
  const topY = standing * plankH;
  return (
    <group ref={group} position={[xOfMeters(at), CANAL_BED_Y, CANAL_WIDTH / 2]}>
      {Array.from({ length: standing }, (_, i) => (
        <mesh
          key={i}
          geometry={res.plank}
          // Bilah teratas yang masih berdiri lapuk dan retak.
          material={cracked && i === standing - 1 ? res.rottenMat : res.plankMat}
          position={[0, i * plankH, 0]}
          // Bilah tidak pernah terpasang lurus sempurna.
          rotation={[((i * 37) % 5) * 0.004 - 0.008, 0, 0]}
          // Celah tipis antarbilah supaya susunan papannya terbaca.
          scale={[THICKNESS, plankH - 0.08, width]}
          castShadow
        />
      ))}
      {/* Retakan di bilah teratas: garis gelap yang zig-zag. */}
      {cracked &&
        [-0.3, 0.05, 0.3].map((z, k) => (
          <mesh
            key={`c${k}`}
            geometry={res.box}
            material={res.crackMat}
            position={[THICKNESS / 2 + 0.01, topY - plankH + 0.15, z * CANAL_WIDTH]}
            rotation={[0.5 - k * 0.45, 0, 0]}
            scale={[0.03, plankH * 0.85, 0.08]}
          />
        ))}
      {/* Bilah yang lepas, tergeletak di dasar kanal di hilir sekat. */}
      {Array.from({ length: missing }, (_, i) => (
        <mesh
          key={`f${i}`}
          geometry={res.plank}
          material={res.rottenMat}
          position={[1.6 + i * 1.3, 0.05, (i % 2 ? -0.6 : 0.5)]}
          rotation={[0, 0.35 - i * 0.5, Math.PI / 2 - 0.15]}
          scale={[THICKNESS, plankH - 0.08, width * 0.9]}
        />
      ))}
      {/* Air merembes lewat celah sekat yang rusak. */}
      {cracked && (
        <mesh
          ref={seep}
          geometry={res.box}
          material={res.seepMat}
          position={[THICKNESS / 2 + 0.08, 0, 0]}
          scale={[0.12, topY + 0.1, width * (0.25 + (1 - condition) * 0.55)]}
          renderOrder={3}
        />
      )}
      {[-1, 0, 1].map((k) => (
        <mesh
          key={k}
          geometry={res.post}
          material={res.postMat}
          position={[THICKNESS / 2 + 0.12, 0, k * (CANAL_WIDTH / 2 - 0.2)]}
          rotation={[0, 0, -lean * (k === 0 ? 1.4 : 1)]}
          scale={[0.34, full + POST_RISE, 0.34]}
          castShadow
        />
      ))}
    </group>
  );
}

/** Semua sekat yang terpasang. */
export default function Weirs({
  weirs,
  condition,
  reducedMotion,
}: {
  weirs: readonly number[];
  condition: number;
  reducedMotion: boolean;
}) {
  return (
    <group>
      {weirs.map((w) => (
        <Weir key={w} at={w} condition={condition} reducedMotion={reducedMotion} />
      ))}
    </group>
  );
}
