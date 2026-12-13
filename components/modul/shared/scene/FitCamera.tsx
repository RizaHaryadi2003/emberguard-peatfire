"use client";

import { useEffect } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";

// Kamera ortografik yang menaruh isi adegan tepat di ruang kosong layar,
// di antara panel kiri dan kolom kanan ActModuleShell. Mula-mula dibuat untuk
// Modul Membasahi Kembali, lalu dipakai juga oleh Modul Tanpa Api.

/** Ruang kosong di layar untuk gambar, sebagai pecahan layar. */
export type FreeArea = { left: number; right: number; top: number; bottom: number };

/**
 * Ruang kosong untuk gambar. Selama pembuka (`hook`), judul besar menempati
 * separuh kiri layar, jadi gambar ditaruh di kanannya agar tidak tertimpa.
 */
export function freeArea(width: number, hook: boolean): FreeArea {
  if (hook) return { left: Math.max(0.5, 760 / width), right: 0.97, top: 0.2, bottom: 0.86 };
  // Layar lebar: di antara kolom kiri (sampai 480 px) dan kolom kanan
  // (300 px, 320 px pada xl), sama dengan kotak gambar ActModuleShell.
  if (width >= 1024) {
    const right = width >= 1280 ? 320 : 300;
    return { left: 488 / width, right: 1 - (right + 8) / width, top: 0.11, bottom: 0.93 };
  }
  return { left: 0.37, right: 0.97, top: 0.12, bottom: 0.9 };
}

/**
 * Pasang kamera ortografik supaya `box` pas di dalam ruang kosong layar.
 * Sudut pandangnya tetap (`elevation`, `azimuth`, radian); ukurannya dihitung
 * dari proyeksi kedelapan sudut kotak isinya.
 */
export default function FitCamera({
  box,
  elevation,
  azimuth,
  distance,
  far,
  hook,
}: {
  box: THREE.Box3;
  elevation: number;
  azimuth: number;
  distance: number;
  far: number;
  hook: boolean;
}) {
  const camera = useThree((s) => s.camera);
  const size = useThree((s) => s.size);

  useEffect(() => {
    const cam = camera as THREE.OrthographicCamera;
    const dir = new THREE.Vector3(
      Math.sin(azimuth) * Math.cos(elevation),
      Math.sin(elevation),
      Math.cos(azimuth) * Math.cos(elevation),
    );
    const forward = dir.clone().negate();
    const right = new THREE.Vector3().crossVectors(forward, new THREE.Vector3(0, 1, 0)).normalize();
    const up = new THREE.Vector3().crossVectors(right, forward);

    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    for (let i = 0; i < 8; i++) {
      const c = new THREE.Vector3(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z);
      const px = c.dot(right);
      const py = c.dot(up);
      minX = Math.min(minX, px);
      maxX = Math.max(maxX, px);
      minY = Math.min(minY, py);
      maxY = Math.max(maxY, py);
    }

    const aspect = size.width / Math.max(1, size.height);
    const free = freeArea(size.width, hook);
    const shareX = free.right - free.left;
    const shareY = free.bottom - free.top;
    const width = Math.max((maxX - minX) / shareX, ((maxY - minY) / shareY) * aspect);
    const height = width / aspect;
    cam.left = -width / 2;
    cam.right = width / 2;
    cam.top = height / 2;
    cam.bottom = -height / 2;
    cam.near = 1;
    cam.far = far;

    // Titik bidik ditaruh sehingga pusat isi jatuh di pusat ruang kosong.
    const cx = (minX + maxX) / 2;
    const cy = (minY + maxY) / 2;
    const tx = cx - ((free.left + free.right) / 2 - 0.5) * width;
    const ty = cy - (0.5 - (free.top + free.bottom) / 2) * height;
    const target = right.clone().multiplyScalar(tx).addScaledVector(up, ty);
    cam.position.copy(target).addScaledVector(dir, distance);
    cam.up.set(0, 1, 0);
    cam.lookAt(target);
    cam.updateProjectionMatrix();
  }, [camera, size, box, elevation, azimuth, distance, far, hook]);

  return null;
}
