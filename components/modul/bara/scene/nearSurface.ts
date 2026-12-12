// Klik di dekat tepi permukaan (Babak 01): pembaca sering mengklik sedikit di
// luar permukaan gambut, mis. di langit tepat di atasnya atau di dinding samping
// bongkahan. Klik seperti itu menyulut titik permukaan terdekat, selama jaraknya
// di layar masih wajar. Di luar batas itu klik tidak menyulut apa pun.

import { radiusAt } from "@/components/modul/shared/scene/terrain";
import { BLOCK_WIDTH } from "@/components/modul/shared/scene/dioramaConstants";

/** Batas jarak klik dari permukaan (piksel layar): tetikus, dan sentuhan yang lebih kasar. */
export const NEAR_SURFACE_PX = { mouse: 40, touch: 48 } as const;

/** Satu titik permukaan di layar: letaknya (piksel) dan posisi sulutnya (0–1 lebar bongkahan). */
export type ScreenPoint = { x: number; y: number; fraction: number };

/**
 * Titik permukaan yang paling dekat dengan klik, atau null bila semuanya lebih
 * jauh dari `maxPx`. Jarak sama persis: titik yang lebih dulu di daftar menang.
 */
export function nearestWithin(points: readonly ScreenPoint[], px: number, py: number, maxPx: number): number | null {
  let best: number | null = null;
  let bestD = maxPx * maxPx;
  for (const p of points) {
    const d = (p.x - px) ** 2 + (p.y - py) ** 2;
    if (d <= bestD && (best === null || d < bestD)) {
      bestD = d;
      best = p.fraction;
    }
  }
  return best;
}

/**
 * Titik-titik contoh pada permukaan atas bongkahan, dalam koordinat bongkahan
 * (x, z; tingginya dihitung pemanggil karena permukaan bisa melesak). Bongkahan
 * berbentuk setengah kubah di belakang bidang potong (z ≤ 0), jadi titiknya
 * disebar pada setengah lingkaran: beberapa cincin dari tepi sampai ke tengah,
 * ditambah tepi depan di bidang potong. Tepi luar paling rapat, karena klik
 * yang meleset hampir selalu jatuh di dekat tepi.
 */
export function surfaceSamples(): { x: number; z: number; fraction: number }[] {
  const out: { x: number; z: number; fraction: number }[] = [];
  const push = (x: number, z: number) => out.push({ x, z, fraction: (x + BLOCK_WIDTH / 2) / BLOCK_WIDTH });
  for (const ring of [1, 0.8, 0.55, 0.3]) {
    const steps = Math.round(48 * ring);
    for (let i = 0; i <= steps; i++) {
      const theta = Math.PI + (i / steps) * Math.PI;
      const r = radiusAt(theta, 0) * ring;
      push(Math.cos(theta) * r, Math.sin(theta) * r);
    }
  }
  // Tepi depan: garis permukaan tepat di atas bidang potong.
  for (let i = 0; i <= 40; i++) push(-BLOCK_WIDTH / 2 + (i / 40) * BLOCK_WIDTH, 0);
  return out;
}
