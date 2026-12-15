"use client";

import { useCallback, useMemo, useRef, type PointerEvent, type ReactNode, type RefObject } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";

// Memutar bongkahan dengan menyeret tetikus, seperti Modul Anatomi, Bara, dan
// Karbon, tetapi dibatasi sempit: cukup untuk melihat sisi samping dan
// lekuk bongkahan, tidak sampai membalikkannya. Sentuhan tidak memutar,
// supaya menggeser layar di ponsel tetap menggulir.

/** Batas putaran bawaan (radian, ±). Sekitar 17°. */
export const DRAG_YAW_LIMIT = 0.3;

/** Radian per piksel seretan (sama dengan Modul Karbon). */
const RADIANS_PER_PIXEL = 0.005;

/** Keadaan putaran yang dibaca adegan tiap bingkai. */
export type DragYawState = {
  target: number;
  dragging: boolean;
  /** Minta kanvas menggambar (dipasang oleh `DragYaw`; perlu pada kanvas `demand`). */
  wake?: () => void;
};

/**
 * Penangan seretan untuk wadah kanvas. Kembalikan keadaan putarannya dan
 * properti yang dipasang pada elemen pembungkus kanvas.
 */
export function useDragYaw(limit = DRAG_YAW_LIMIT) {
  const state = useRef<DragYawState>({ target: 0, dragging: false });
  const drag = useRef<{ x: number; start: number } | null>(null);
  const onPointerDown = useCallback((e: PointerEvent) => {
    if (e.pointerType === "touch") return;
    state.current.dragging = true;
    drag.current = { x: e.clientX, start: state.current.target };
  }, []);
  const onPointerMove = useCallback(
    (e: PointerEvent) => {
      const d = drag.current;
      if (!d) return;
      const next = d.start + (e.clientX - d.x) * RADIANS_PER_PIXEL;
      state.current.target = Math.max(-limit, Math.min(limit, next));
      state.current.wake?.();
    },
    [limit],
  );
  const onPointerEnd = useCallback(() => {
    drag.current = null;
    state.current.dragging = false;
  }, []);
  const handlers = useMemo(
    () => ({ onPointerDown, onPointerMove, onPointerUp: onPointerEnd, onPointerCancel: onPointerEnd, onPointerLeave: onPointerEnd }),
    [onPointerDown, onPointerMove, onPointerEnd],
  );
  return { state, handlers };
}

/** Kelas wadah kanvas yang bisa diseret. */
export const DRAG_SURFACE = "h-full w-full cursor-grab active:cursor-grabbing";

/**
 * Kelompok yang berputar mengikuti seretan, di sekitar `pivot`. Putarannya
 * disusul pelan supaya gerak terasa berat seperti benda sungguhan. Pada
 * kanvas yang hanya menggambar bila diminta, ia meminta gambar selama masih
 * bergerak.
 */
export function DragYaw({ state, pivot, children }: { state: RefObject<DragYawState>; pivot: [number, number, number]; children: ReactNode }) {
  const group = useRef<THREE.Group>(null);
  const invalidate = useThree((s) => s.invalidate);
  useFrame((_, delta) => {
    const g = group.current;
    const s = state.current;
    if (!g || !s) return;
    s.wake = invalidate;
    const dt = Math.min(delta, 0.05);
    const next = THREE.MathUtils.damp(g.rotation.y, s.target, 6, dt);
    if (Math.abs(next - s.target) > 1e-4 || s.dragging) invalidate();
    g.rotation.y = Math.abs(next - s.target) < 1e-4 ? s.target : next;
  });
  return (
    <group position={pivot}>
      <group ref={group}>
        <group position={[-pivot[0], -pivot[1], -pivot[2]]}>{children}</group>
      </group>
    </group>
  );
}
