"use client";

import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { CANAL_BED_Y, CANAL_WIDTH, xOfMeters } from "./longSection";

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
const THICKNESS = 0.8;

/** Tinggi puncak sekat di atas permukaan tanah (satuan adegan). */
const CREST = 0.6;

/** Tinggi tiang di atas puncak sekat (satuan adegan). */
const POST_RISE = 1.6;

const PLANK_COLOR = new THREE.Color("#7a5a32");
const POST_COLOR = new THREE.Color("#4a3620");

function Weir({ at, reducedMotion }: { at: number; reducedMotion: boolean }) {
  const res = useMemo(() => {
    const box = new THREE.BoxGeometry(1, 1, 1);
    box.translate(0, 0.5, 0);
    const plankMat = new THREE.MeshStandardMaterial({ color: PLANK_COLOR, roughness: 0.8 });
    const postMat = new THREE.MeshStandardMaterial({ color: POST_COLOR, roughness: 0.85 });
    return { box, plankMat, postMat };
  }, []);
  useEffect(
    () => () => {
      res.box.dispose();
      res.plankMat.dispose();
      res.postMat.dispose();
    },
    [res],
  );

  const group = useRef<THREE.Group>(null);
  const shown = useRef(reducedMotion ? 1 : 0);
  useFrame((_, delta) => {
    // Sekat tumbuh dari dasar kanal saat dipasang, seperti di Modul Kanal.
    shown.current = Math.min(1, shown.current + Math.min(delta, 0.05) * 1.6);
    if (group.current) group.current.scale.y = reducedMotion ? 1 : shown.current;
  });

  const full = CREST - CANAL_BED_Y;
  const plankH = full / PLANKS;
  const width = CANAL_WIDTH + 0.7;
  return (
    <group ref={group} position={[xOfMeters(at), CANAL_BED_Y, CANAL_WIDTH / 2]}>
      {Array.from({ length: PLANKS }, (_, i) => (
        <mesh
          key={i}
          geometry={res.box}
          material={res.plankMat}
          position={[0, i * plankH, 0]}
          // Celah tipis antarbilah supaya susunan papannya terbaca.
          scale={[THICKNESS, plankH - 0.08, width]}
          castShadow
        />
      ))}
      {[-1, 0, 1].map((k) => (
        <mesh
          key={k}
          geometry={res.box}
          material={res.postMat}
          position={[THICKNESS / 2 + 0.12, 0, k * (CANAL_WIDTH / 2 - 0.2)]}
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
  reducedMotion,
}: {
  weirs: readonly number[];
  condition: number;
  reducedMotion: boolean;
}) {
  return (
    <group>
      {weirs.map((w) => (
        <Weir key={w} at={w} reducedMotion={reducedMotion} />
      ))}
    </group>
  );
}
