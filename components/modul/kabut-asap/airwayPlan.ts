// Lintasan butir asap Babak 03 di atas render paru-paru Blender.
//
// Gambar latar dan jalur saluran napas diekspor dari proyek Blender
// ~/proyek-blender/kabut-asap-napas (alat/ekspor_web.py): jalur dihitung dari
// pohon bronkus yang sama dengan gambarnya, lalu diproyeksikan ke koordinat
// gambar 0–1 (x ke kanan, y ke bawah). Nasib tiap butir tetap dari model
// (lib/model/haze.ts, Kodros dkk. 2021); berkas ini hanya menentukan ke mana
// butir itu bergerak di layar.

import routesData from "./airwayRoutes.json";
import { MASKS, type Fate, type Mask } from "@/lib/model/haze";

export type Pt = { x: number; y: number };

type RoutesFile = {
  image: { w: number; h: number };
  larynxTop: [number, number];
  larynxHalfWidth: number;
  routes: { side: number; pts: [number, number][] }[];
};

const DATA = routesData as RoutesFile;

/** Render paru-paru (lihat public/images/kabut-asap/SUMBER.md). */
export const AIRWAY_IMAGE = {
  src: "/images/kabut-asap/napas-babak03.webp",
  w: DATA.image.w,
  h: DATA.image.h,
};

/** Lebar ÷ tinggi gambar, untuk mengubah ukuran mendatar ke tegak. */
const ASPECT = DATA.image.w / DATA.image.h;

/** Pintu laring: tempat udara masuk ke saluran napas. */
export const LARYNX: Pt = { x: DATA.larynxTop[0], y: DATA.larynxTop[1] };

/** Jalur saluran napas: dari atas laring sampai ujung ranting. */
export const ROUTES: readonly Pt[][] = DATA.routes.map((r) => r.pts.map(([x, y]) => ({ x, y })));

/**
 * Masker digambar sebagai lapisan penyaring melengkung di depan pintu laring
 * (tanpa wajah: gambar ini hanya saluran napas). rx dalam satuan lebar gambar,
 * ry dalam satuan tinggi gambar.
 */
export const MEMBRANE = {
  cx: LARYNX.x,
  cy: LARYNX.y - 0.05,
  rx: DATA.larynxHalfWidth * 2.6,
  ry: DATA.larynxHalfWidth * 2.6 * ASPECT * 0.3,
};

/** Udara berasap di atas masker, tempat butir melayang sebelum napas. */
export const AIR = {
  x0: LARYNX.x - 0.3,
  x1: LARYNX.x + 0.3,
  y0: 0.025,
  y1: MEMBRANE.cy - MEMBRANE.ry - 0.035,
};

/** Bagian tepi masker yang tidak menempel, sebagai porsi dari tiap ujung (ilustratif, sebanding kebocoran bawaan). */
export function gapOf(mask: Mask): number {
  return mask === "tanpa" ? 0 : Math.min(0.32, MASKS[mask].leak * 0.6);
}

/** Bilangan semu 0–1 yang tetap untuk masukan yang sama. */
export function hash(n: number): number {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

export type ParticlePlan = {
  /** Posisi melayang sebelum napas. */
  home: Pt;
  /** Titik pertama yang dituju saat napas: permukaan masker atau celah tepinya. */
  meet: Pt;
  /** Lintasan sesudah `meet` sampai ujung ranting; null bila tertahan di masker. */
  path: Pt[] | null;
  /** Jeda mulai (porsi dari satu napas). */
  delay: number;
  /** Pengali ukuran butir. */
  size: number;
};

/** Titik pada tepi elips masker untuk u = −1 (ujung kiri) … 1 (ujung kanan). */
function onMembrane(u: number, lift: number): Pt {
  const { cx, cy, rx, ry } = MEMBRANE;
  return { x: cx + u * rx, y: cy - ry * Math.sqrt(Math.max(0, 1 - u * u)) * lift };
}

/**
 * Rencana gerak tiap butir untuk satu masker. Butir "tertahan" berhenti di
 * permukaan masker; "kain" menembus badan masker; "celah" lewat tepi yang
 * renggang. Butir yang lolos masuk pintu laring lalu menyusuri satu jalur
 * saluran napas sampai ujung ranting.
 */
export function planBreath(fates: readonly Fate[], mask: Mask): ParticlePlan[] {
  const gap = gapOf(mask);
  const body = Math.max(0.2, 1 - gap - 0.06);
  return fates.map((fate, i) => {
    const home = {
      x: AIR.x0 + hash(i * 1.3) * (AIR.x1 - AIR.x0),
      y: AIR.y0 + hash(i * 2.7) * (AIR.y1 - AIR.y0),
    };
    const sign = hash(i * 4.1) < 0.5 ? -1 : 1;
    const route = ROUTES[Math.floor(hash(i * 6.6) * ROUTES.length) % ROUTES.length];
    const delay = hash(i * 9.1) * 0.14;
    const size = 0.8 + hash(i * 4.6) * 0.5;
    const entry = { x: LARYNX.x + (hash(i * 3.3) - 0.5) * 0.02, y: LARYNX.y + 0.01 };

    if (fate === "celah" && mask !== "tanpa") {
      // Lewat tepi yang renggang: menyusup di bawah ujung masker.
      const u = sign * (1 - hash(i * 5.3) * gap * 0.8);
      const meet = { x: MEMBRANE.cx + u * MEMBRANE.rx * 1.06, y: MEMBRANE.cy };
      const under = { x: MEMBRANE.cx + u * MEMBRANE.rx * 0.55, y: MEMBRANE.cy + MEMBRANE.ry * 1.6 };
      return { home, meet, path: [under, entry, ...route], delay, size };
    }
    const u = sign * hash(i * 5.3) * body;
    const meet = onMembrane(u, 0.9);
    if (fate === "tertahan" && mask !== "tanpa") return { home, meet, path: null, delay, size };
    // Menembus kain (atau tanpa masker: langsung masuk).
    const through = { x: MEMBRANE.cx + u * MEMBRANE.rx * 0.8, y: MEMBRANE.cy + MEMBRANE.ry * 1.2 };
    return { home, meet, path: [through, entry, ...route], delay, size };
  });
}
