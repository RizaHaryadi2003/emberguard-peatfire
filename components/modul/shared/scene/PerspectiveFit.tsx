"use client";

import { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import { freeArea } from "./FitCamera";

// Kamera perspektif yang memuat isi diorama tepat di ruang kosong layar di
// antara panel teks. Arah pandangnya tetap; yang dihitung hanya jaraknya
// (ukuran gambar sebanding dengan 1/jarak) dan geseran pandangan
// (`setViewOffset`) supaya pusat isi jatuh di tengah ruang kosong itu.
//
// Dipakai Modul Saat Tanah Berasap dan Tanpa Api, dengan sudut dan bidang
// pandang Modul Bara, sehingga ketiganya tampak sebagai diorama yang sama.

type Fit = { distance: number; offsetX: number; offsetY: number };

export default function PerspectiveFit({
  corners,
  target,
  direction,
  fov,
  hook,
  startDistance = 14,
}: {
  /** Titik-titik dunia yang harus masuk ke gambar (biasanya delapan sudut kotak isi). */
  corners: readonly THREE.Vector3[];
  /** Titik bidik kamera. */
  target: THREE.Vector3;
  /** Arah dari titik bidik ke kamera (satuan). */
  direction: THREE.Vector3;
  fov: number;
  hook: boolean;
  /** Tebakan awal jarak kamera; hanya mempercepat hitungan. */
  startDistance?: number;
}) {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const size = useThree((s) => s.size);
  const invalidate = useThree((s) => s.invalidate);

  const goal = useMemo<Fit>(() => {
    const probe = new THREE.PerspectiveCamera(fov, size.width / Math.max(1, size.height), 0.1, 1e5);
    const free = freeArea(size.width, hook);
    const margin = 0.03;
    const fw = (free.right - free.left - margin * 2) * size.width;
    const fh = (free.bottom - free.top - margin * 2) * size.height;
    let distance = startDistance;
    let bounds = { x0: 0, x1: 0, y0: 0, y1: 0 };
    const v = new THREE.Vector3();
    for (let pass = 0; pass < 5; pass++) {
      probe.position.copy(target).addScaledVector(direction, distance);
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
  }, [size.width, size.height, hook, corners, target, direction, fov, startDistance]);

  const shown = useRef<Fit | null>(null);
  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const s = shown.current ?? { ...goal };
    // Pergantian tata letak (pembuka → babak) dihaluskan.
    s.distance = THREE.MathUtils.damp(s.distance, goal.distance, 4, dt);
    s.offsetX = THREE.MathUtils.damp(s.offsetX, goal.offsetX, 4, dt);
    s.offsetY = THREE.MathUtils.damp(s.offsetY, goal.offsetY, 4, dt);
    shown.current = s;
    // Kanvas yang hanya menggambar bila diminta tetap digambar sampai kamera tiba.
    if (Math.abs(s.distance - goal.distance) > goal.distance * 1e-4 || Math.abs(s.offsetX - goal.offsetX) > 0.5 || Math.abs(s.offsetY - goal.offsetY) > 0.5) invalidate();
    camera.fov = fov;
    camera.position.copy(target).addScaledVector(direction, s.distance);
    camera.lookAt(target);
    camera.setViewOffset(size.width, size.height, s.offsetX, s.offsetY, size.width, size.height);
  });
  return null;
}
