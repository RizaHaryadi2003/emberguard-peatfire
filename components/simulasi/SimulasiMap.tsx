"use client";

import { useSyncExternalStore } from "react";
import dynamic from "next/dynamic";
import SeasonMap, { type SeasonMapProps } from "@/components/simulasi/SeasonMap";
import { SIM_TEXT } from "@/config/simulasi";

/**
 * Diorama 3D hanya diunduh di layar lebar (laptop). Paket three.js dan model
 * GLB tidak ikut terunduh di ponsel, yang tetap memakai papan datar 2D.
 */
const SeasonDiorama = dynamic(() => import("@/components/simulasi/diorama/SeasonDiorama"), {
  ssr: false,
  loading: () => (
    <div className="grid aspect-square w-full place-items-center rounded-[12px] bg-black/15 text-sm text-white/60">{SIM_TEXT.board.loading3d}</div>
  ),
});

/** Ambang yang sama dengan `lg` Tailwind, tempat tata letak dua kolom dimulai. */
const WIDE = "(min-width: 1024px)";

function subscribe(cb: () => void) {
  const mq = window.matchMedia(WIDE);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
}

/** Peta kawasan: diorama 3D di laptop, papan 2D di ponsel dan tablet. */
export default function SimulasiMap(props: SeasonMapProps) {
  const wide = useSyncExternalStore(
    subscribe,
    () => window.matchMedia(WIDE).matches,
    () => false,
  );
  return wide ? <SeasonDiorama {...props} /> : <SeasonMap {...props} />;
}
