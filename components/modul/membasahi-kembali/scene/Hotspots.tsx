"use client";

import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { xOfMeters, zOfMeters } from "./longSection";

// Titik panas babak 04: api yang menyala di permukaan lahan selama kemarau.
// Letak dan jumlahnya dari lib/model/rewet.ts (compareHotspots); di sini
// hanya digambar. Titik yang baru muncul membesar sebentar, supaya pembaca
// melihatnya bertambah satu per satu.

/** Lama titik baru membesar sampai ukuran tetapnya (detik). PENYAJIAN. */
const POP_SEC = 0.45;

export default function Hotspots({
  points,
  shown,
  reducedMotion,
}: {
  points: readonly { x: number; y: number }[];
  shown: number;
  reducedMotion: boolean;
}) {
  const res = useMemo(() => {
    const n = Math.max(1, points.length);
    const coreGeom = new THREE.SphereGeometry(1, 12, 8);
    const coreMat = new THREE.MeshStandardMaterial({ color: "#2a0a02", emissive: "#ff6a2a", emissiveIntensity: 2.2, roughness: 0.6 });
    const glowGeom = new THREE.CircleGeometry(1, 24);
    glowGeom.rotateX(-Math.PI / 2);
    const glowMat = new THREE.MeshBasicMaterial({
      color: "#ff4a14",
      transparent: true,
      opacity: 0.5,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const cores = new THREE.InstancedMesh(coreGeom, coreMat, n);
    const glows = new THREE.InstancedMesh(glowGeom, glowMat, n);
    glows.renderOrder = 3;
    // Jumlah tampilnya berubah-ubah; jangan sampai terpotong oleh batas pandang yang usang.
    cores.frustumCulled = false;
    glows.frustumCulled = false;
    cores.count = 0;
    glows.count = 0;
    return { coreGeom, coreMat, glowGeom, glowMat, cores, glows };
  }, [points.length]);
  useEffect(
    () => () => {
      res.coreGeom.dispose();
      res.coreMat.dispose();
      res.glowGeom.dispose();
      res.glowMat.dispose();
    },
    [res],
  );

  /** Waktu tiap titik mulai tampil, untuk efek muncul. */
  const born = useRef<number[]>([]);
  const clock = useRef(0);
  useFrame((_, delta) => {
    clock.current += Math.min(delta, 0.05);
    const now = clock.current;
    const count = Math.min(shown, points.length);
    while (born.current.length < count) born.current.push(now);
    born.current.length = count;
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    for (let i = 0; i < count; i++) {
      const p = points[i];
      const age = reducedMotion ? 1 : Math.min(1, (now - born.current[i]) / POP_SEC);
      const pop = 1 + (1 - age) * 1.2;
      const pos = new THREE.Vector3(xOfMeters(p.x), 0.9, zOfMeters(p.y));
      m.compose(pos, q, new THREE.Vector3(1.3, 1.3, 1.3).multiplyScalar(pop));
      res.cores.setMatrixAt(i, m);
      m.compose(pos.setY(0.1), q, new THREE.Vector3(3.8, 1, 3.8).multiplyScalar(pop));
      res.glows.setMatrixAt(i, m);
    }
    res.cores.count = count;
    res.glows.count = count;
    res.cores.instanceMatrix.needsUpdate = true;
    res.glows.instanceMatrix.needsUpdate = true;
    res.glowMat.opacity = reducedMotion ? 0.5 : 0.42 + 0.12 * Math.sin(now * 2.4);
  });

  return (
    <group>
      <primitive object={res.glows} />
      <primitive object={res.cores} />
    </group>
  );
}
