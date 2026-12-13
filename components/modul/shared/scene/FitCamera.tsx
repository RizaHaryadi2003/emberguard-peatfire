"use client";

import { useLayoutEffect, useRef } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";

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

/** Lama perpindahan antar-tata-letak (pembuka → babak), detik. PENYAJIAN. */
export const FIT_TRANSITION_S = 0.6;

/** Bingkai kamera: lebar pandang (satuan dunia) dan titik bidik. */
type Frame = { width: number; aspect: number; target: THREE.Vector3 };

/** Perhalusan ease-in-out untuk perpindahan bingkai, t di 0–1. */
export function easeInOut(t: number): number {
  const x = Math.min(1, Math.max(0, t));
  return x * x * (3 - 2 * x);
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
  const invalidate = useThree((s) => s.invalidate);
  // Bingkai yang sedang tampil, bingkai tujuan, dan saat perpindahan dimulai.
  const shown = useRef<Frame | null>(null);
  const from = useRef<Frame | null>(null);
  const goal = useRef<Frame | null>(null);
  const startedAt = useRef(0);

  const dir = new THREE.Vector3(
    Math.sin(azimuth) * Math.cos(elevation),
    Math.sin(elevation),
    Math.cos(azimuth) * Math.cos(elevation),
  );

  // Pasang bingkai ke kamera. Lebar pandang dalam satuan dunia, bukan piksel.
  const apply = (f: Frame) => {
    const cam = camera as THREE.OrthographicCamera;
    // `manual`: R3F tidak lagi menimpa frustum dengan ukuran piksel setiap kali
    // ukuran kanvas atau rasio piksel berubah. Tanpa ini, saat PerformanceGuard
    // menurunkan resolusi, frustum menjadi ±720 satuan dan bongkahan menyusut
    // menjadi titik kecil sampai tata letak berubah lagi.
    (cam as THREE.OrthographicCamera & { manual?: boolean }).manual = true;
    const height = f.width / f.aspect;
    cam.left = -f.width / 2;
    cam.right = f.width / 2;
    cam.top = height / 2;
    cam.bottom = -height / 2;
    cam.near = 1;
    cam.far = far;
    cam.zoom = 1;
    cam.position.copy(f.target).addScaledVector(dir, distance);
    cam.up.set(0, 1, 0);
    cam.lookAt(f.target);
    cam.updateProjectionMatrix();
  };

  // useLayoutEffect: bingkai sudah terpasang sebelum gambar pertama dilukis.
  useLayoutEffect(() => {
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

    // Titik bidik ditaruh sehingga pusat isi jatuh di pusat ruang kosong.
    const cx = (minX + maxX) / 2;
    const cy = (minY + maxY) / 2;
    const tx = cx - ((free.left + free.right) / 2 - 0.5) * width;
    const ty = cy - (0.5 - (free.top + free.bottom) / 2) * height;
    const next: Frame = { width, aspect, target: right.clone().multiplyScalar(tx).addScaledVector(up, ty) };

    // Kemunculan pertama dan perubahan ukuran jendela: langsung pada ukuran
    // akhirnya. Hanya pergantian tata letak (pembuka → babak) yang dihaluskan.
    const prev = shown.current;
    if (!prev || Math.abs(prev.aspect - aspect) > 1e-3) {
      shown.current = next;
      goal.current = null;
      apply(next);
    } else {
      from.current = { width: prev.width, aspect, target: prev.target.clone() };
      goal.current = next;
      startedAt.current = performance.now();
    }
    invalidate();
    // `apply` dan `dir` diturunkan dari props yang sudah ada di daftar ini.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [camera, size, box, elevation, azimuth, distance, far, hook, invalidate]);

  useFrame(() => {
    const cam = camera as THREE.OrthographicCamera & { manual?: boolean };
    const g = goal.current;
    const f = from.current;
    if (g && f) {
      const k = easeInOut((performance.now() - startedAt.current) / (FIT_TRANSITION_S * 1000));
      const now: Frame = {
        width: THREE.MathUtils.lerp(f.width, g.width, k),
        aspect: g.aspect,
        target: f.target.clone().lerp(g.target, k),
      };
      shown.current = now;
      apply(now);
      if (k >= 1) goal.current = null;
      else invalidate();
    } else if (!cam.manual && shown.current) {
      // Jaga-jaga: bila sesuatu mengembalikan kamera ke mode otomatis.
      apply(shown.current);
    }
  });

  return null;
}
