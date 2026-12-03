// Lintasan butir asap Babak 03 di atas render paru-paru Blender yang bisa
// diputar.
//
// Gambar dan jalur saluran napas diekspor dari proyek Blender
// ~/proyek-blender/kabut-asap-napas (alat/ekspor_putar.py). Paru-paru
// dirender berputar penuh 360° pada sumbu tegak (tiap 3°; ponsel tiap 12°
// dengan setengah ukuran) dengan latar transparan. Jalur saluran napas disimpan dalam koordinat dunia 3D beserta
// matriks kamera, supaya tiap sudut putar bisa diproyeksikan ulang ke
// koordinat gambar 0–1 (x ke kanan, y ke bawah) dengan rumus yang sama
// dengan Blender. Nasib tiap butir tetap dari model (lib/model/haze.ts,
// Kodros dkk. 2021); berkas ini hanya menentukan ke mana butir bergerak.

import routesData from "./airwayRoutes.json";
import { MASKS, type Fate, type Mask } from "@/lib/model/haze";

export type Pt = { x: number; y: number };
type P3 = [number, number, number];

type RoutesFile = {
  image: { w: number; h: number };
  /** Jarak sudut antarbingkai (derajat), layar lebar dan ponsel. */
  step: number;
  smallStep: number;
  pivot: [number, number];
  /** Baris 0–2 matriks dunia → kamera (Blender: kamera menghadap −z). */
  view: number[][];
  /** Panjang fokus ÷ tinggi sensor. */
  focal: number;
  larynxTop: P3;
  /** Setengah lebar laring dalam satuan dunia. */
  larynxHalfWidth: number;
  routes: { side: number; pts: P3[] }[];
};

const DATA = routesData as RoutesFile;

/** Ukuran render paru-paru (lihat public/images/kabut-asap/SUMBER.md). */
export const AIRWAY_IMAGE = { w: DATA.image.w, h: DATA.image.h };

/** Jarak sudut antarbingkai render (derajat). */
export const TURN_STEP = DATA.step;
export const TURN_STEP_SMALL = DATA.smallStep;

/** Sudut 0 ≤ a < 360. */
export function wrapDeg(a: number): number {
  return ((a % 360) + 360) % 360;
}

/** Berkas gambar untuk satu sudut, mis. 27° → paru_027.webp. */
export function frameSrc(deg: number, small = false): string {
  const tag = String(wrapDeg(deg)).padStart(3, "0");
  return `/images/kabut-asap/${small ? "putar-hp" : "putar"}/paru_${tag}.webp`;
}

/** Lebar ÷ tinggi gambar, untuk mengubah ukuran mendatar ke tegak. */
const ASPECT = DATA.image.w / DATA.image.h;

/**
 * Proyeksi titik dunia ke koordinat gambar 0–1 setelah paru-paru diputar
 * `deg` derajat pada sumbu tegak lewat poros (sama arah dengan Blender:
 * positif = berlawanan jarum jam dilihat dari atas).
 */
export function project(p: P3, deg: number): Pt {
  const a = (deg * Math.PI) / 180;
  const [px, py] = DATA.pivot;
  const dx = p[0] - px;
  const dy = p[1] - py;
  const x = px + dx * Math.cos(a) - dy * Math.sin(a);
  const y = py + dx * Math.sin(a) + dy * Math.cos(a);
  const z = p[2];
  const v = DATA.view;
  const cx = v[0][0] * x + v[0][1] * y + v[0][2] * z + v[0][3];
  const cy = v[1][0] * x + v[1][1] * y + v[1][2] * z + v[1][3];
  const cz = v[2][0] * x + v[2][1] * y + v[2][2] * z + v[2][3];
  return {
    x: 0.5 + (cx / -cz) * (DATA.focal / ASPECT),
    y: 1 - (0.5 + (cy / -cz) * DATA.focal),
  };
}

/** Koordinat Blender (z ke atas) → three.js/glTF (y ke atas). */
export function toThree([x, y, z]: P3): P3 {
  return [x, z, -y];
}

/**
 * Kamera render Blender dalam koordinat three.js, diturunkan langsung dari
 * matriks dunia → kamera ekspor: posisi = −Rᵀt, arah pandang = −baris 2,
 * atas = baris 1. Bidang pandang tegak dari panjang fokus ÷ tinggi sensor.
 * Dengan kamera ini model 3D jatuh tepat di titik yang sama dengan `project`.
 */
export const LUNG_CAMERA = (() => {
  const v = DATA.view;
  const t = [v[0][3], v[1][3], v[2][3]];
  const pos: P3 = [0, 1, 2].map((j) => -(v[0][j] * t[0] + v[1][j] * t[1] + v[2][j] * t[2])) as P3;
  const fwd: P3 = [-v[2][0], -v[2][1], -v[2][2]];
  const up: P3 = [v[1][0], v[1][1], v[1][2]];
  return {
    position: toThree(pos),
    target: toThree([pos[0] + fwd[0], pos[1] + fwd[1], pos[2] + fwd[2]]),
    up: toThree(up),
    fovDeg: (2 * Math.atan(0.5 / DATA.focal) * 180) / Math.PI,
    aspect: ASPECT,
  };
})();

/** Jalur saluran napas (3D) dari atas laring sampai ujung ranting. */
const ROUTES_3D: readonly P3[][] = DATA.routes.map((r) => r.pts);
export const ROUTE_COUNT = ROUTES_3D.length;

/** Semua jalur diproyeksikan untuk satu sudut putar. */
export function routesAt(deg: number): Pt[][] {
  return ROUTES_3D.map((r) => r.map((p) => project(p, deg)));
}

/**
 * Pintu laring di layar. Poros putar hampir tepat di garis tengah trakea,
 * jadi letaknya praktis tetap untuk semua sudut; masker dan udara luar
 * diletakkan dari sudut 0°.
 */
export const LARYNX: Pt = project(DATA.larynxTop, 0);

/**
 * Geser mendatar pintu laring pada sudut `deg` terhadap 0°. Pangkal trakea
 * sedikit di depan poros, jadi saat diputar ia berayun ±0,02 lebar gambar;
 * masker dan jalan masuk butir ikut digeser sebesar ini.
 */
export function larynxShift(deg: number): number {
  return project(DATA.larynxTop, deg).x - LARYNX.x;
}
const LARYNX_HALF_WIDTH = (() => {
  const [x, y, z] = DATA.larynxTop;
  const h = DATA.larynxHalfWidth;
  return Math.abs(project([x + h, y, z], 0).x - project([x - h, y, z], 0).x) / 2;
})();

/**
 * Masker digambar sebagai lapisan penyaring melengkung di depan pintu laring
 * (tanpa wajah: gambar ini hanya saluran napas). rx dalam satuan lebar gambar,
 * ry dalam satuan tinggi gambar.
 */
export const MEMBRANE = {
  cx: LARYNX.x,
  cy: LARYNX.y - 0.05,
  rx: LARYNX_HALF_WIDTH * 2.6,
  ry: LARYNX_HALF_WIDTH * 2.6 * ASPECT * 0.3,
};

/** Udara di atas masker (letak label "Udara luar"). */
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

/** Bidang tempat udara berasap melayang, dalam koordinat gambar (boleh di luar 0–1). */
export type Field = { x0: number; x1: number; y0: number; y1: number };

/** Bawaan: seluas gambar. */
export const IMAGE_FIELD: Field = { x0: 0.02, x1: 0.98, y0: 0.02, y1: 0.98 };

/** Lajur masker dan pangkal trakea dibiarkan kosong supaya masker tetap terbaca. */
export function isClearZone(p: Pt): boolean {
  return Math.abs(p.x - MEMBRANE.cx) < MEMBRANE.rx * 1.25 && p.y > MEMBRANE.cy - MEMBRANE.ry * 2.5 && p.y < LARYNX.y + 0.12;
}

/** Titik semu yang tersebar di seluruh bidang, di luar lajur masker. */
export function scatter(i: number, field: Field): Pt {
  for (let k = 0; k < 12; k++) {
    const p = {
      x: field.x0 + hash(i * 1.3 + k * 17.1) * (field.x1 - field.x0),
      y: field.y0 + hash(i * 2.7 + k * 23.9) * (field.y1 - field.y0),
    };
    if (!isClearZone(p)) return p;
  }
  return { x: field.x0, y: field.y0 + hash(i * 2.7) * (field.y1 - field.y0) };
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
  /** Titik layar sesudah `meet` menuju pintu laring (posisi 0°); null bila tertahan di masker. */
  lead: Pt[] | null;
  /** Nomor jalur saluran napas yang disusuri sesudah `lead`. */
  route: number;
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
export function planBreath(fates: readonly Fate[], mask: Mask, field: Field = IMAGE_FIELD): ParticlePlan[] {
  const gap = gapOf(mask);
  const body = Math.max(0.2, 1 - gap - 0.06);
  return fates.map((fate, i) => {
    const home = scatter(i, field);
    const sign = hash(i * 4.1) < 0.5 ? -1 : 1;
    const route = Math.floor(hash(i * 6.6) * ROUTE_COUNT) % ROUTE_COUNT;
    const delay = hash(i * 9.1) * 0.12;
    const size = 0.8 + hash(i * 4.6) * 0.5;

    if (fate === "celah" && mask !== "tanpa") {
      // Lewat tepi yang renggang: menyusup di bawah ujung masker.
      const u = sign * (1 - hash(i * 5.3) * gap * 0.8);
      const meet = { x: MEMBRANE.cx + u * MEMBRANE.rx * 1.06, y: MEMBRANE.cy };
      const under = { x: MEMBRANE.cx + u * MEMBRANE.rx * 0.55, y: MEMBRANE.cy + MEMBRANE.ry * 1.6 };
      return { home, meet, lead: [under], route, delay, size };
    }
    const u = sign * hash(i * 5.3) * body;
    const meet = onMembrane(u, 0.9);
    if (fate === "tertahan" && mask !== "tanpa") return { home, meet, lead: null, route, delay, size };
    // Menembus kain (atau tanpa masker: langsung masuk).
    const through = { x: MEMBRANE.cx + u * MEMBRANE.rx * 0.8, y: MEMBRANE.cy + MEMBRANE.ry * 1.2 };
    return { home, meet, lead: [through], route, delay, size };
  });
}
