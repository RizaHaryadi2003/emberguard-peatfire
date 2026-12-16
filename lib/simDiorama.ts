/**
 * Bentuk diorama 3D Simulasi (tampilan laptop): tinggi tanah, alur sungai dan
 * kanal, warna tanah per petak, dan letak tanaman/rumah per petak.
 *
 * Semua di sini murni (tanpa three.js) supaya bisa diuji. Satuan dunia:
 * 1 petak = 1 satuan; petak (x, y) berpusat di (x − 11,5 ; y − 11,5) pada
 * bidang X–Z, sumbu Y ke atas. Aturan simulasi tidak berubah: diorama hanya
 * menggambar keadaan yang dihitung lib/model/seasonSim.ts.
 */
import { BURN_CM, HIGH_DANGER_CM } from "@/lib/model/fireSeason";
import {
  CANAL_Y,
  FIRE_ASH,
  FIRE_BURNING,
  FIRE_HIDDEN,
  FIRE_OUT,
  GRID,
  burnable,
  landAt,
  type CanalDepth,
  type Land,
} from "@/lib/model/seasonSim";

export type RGB = readonly [number, number, number];

const HALF = GRID / 2;

/** Pusat petak (x, y) di dunia: [wx, wz]. */
export function cellCenter(x: number, y: number): [number, number] {
  return [x - HALF + 0.5, y - HALF + 0.5];
}

/** Petak yang memuat titik dunia (wx, wz), atau null di luar kawasan. */
export function cellAt(wx: number, wz: number): { x: number; y: number } | null {
  const x = Math.floor(wx + HALF);
  const y = Math.floor(wz + HALF);
  return x >= 0 && y >= 0 && x < GRID && y < GRID ? { x, y } : null;
}

/* ----------------------------------------------------------------------------
 *  Tinggi tanah dan air
 * -------------------------------------------------------------------------- */

/** Permukaan air sungai (tepi kiri). */
export const RIVER_WATER_Y = -0.07;

/** Dasar alur sungai dan kanal. */
const BED_Y = -0.38;

/**
 * Setengah lebar kanal per kedalaman (satuan petak). Sama dengan pita kanal
 * di papan 2D: 0,32 / 0,46 / 0,62 petak.
 */
export const CANAL_HALF_WIDTH: Record<CanalDepth, number> = { dangkal: 0.16, sedang: 0.23, dalam: 0.31 };

/**
 * Permukaan air kanal. Makin dalam kanal digali, makin rendah airnya di bawah
 * tepian — gambaran yang sama dengan Modul Kanal (parit menyedot air gambut).
 */
export const CANAL_WATER_Y: Record<CanalDepth, number> = { dangkal: -0.05, sedang: -0.13, dalam: -0.24 };

/** Garis tengah kanal (z dunia) dan ujung timurnya (x dunia). */
export const CANAL_Z = CANAL_Y - HALF + 0.5;
export const CANAL_END_X = (() => {
  let end = 0;
  for (let x = 0; x < GRID; x++) if (landAt(x, CANAL_Y) === "kanal") end = x;
  return end - HALF + 0.9;
})();

/** Tepi timur alur sungai (x dunia); sungai = kolom petak paling kiri. */
const RIVER_EDGE_X = -HALF + 0.9;

function smooth(e0: number, e1: number, x: number): number {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
}

function hash2(ix: number, iz: number): number {
  const s = Math.sin(ix * 127.1 + iz * 311.7) * 43758.5453;
  return s - Math.floor(s);
}

/** Derau nilai halus 0–1, tetap untuk koordinat yang sama. */
export function valueNoise(x: number, z: number): number {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx);
  const uz = fz * fz * (3 - 2 * fz);
  const a = hash2(ix, iz);
  const b = hash2(ix + 1, iz);
  const c = hash2(ix, iz + 1);
  const d = hash2(ix + 1, iz + 1);
  return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
}

/**
 * Tinggi tanah di titik dunia (wx, wz). Gambut membentuk kubah landai yang
 * naik dari sungai (barat) ke hutan (timur); sungai dan kanal dipahat sebagai
 * alur bertebing. Selisih tingginya dibesarkan agar terlihat, bukan skala.
 */
export function groundHeight(wx: number, wz: number, canal: CanalDepth): number {
  const u = (wx + HALF) / GRID;
  const dome = 0.08 + 0.3 * smooth(0.04, 1, u);
  const bumps = 0.04 * (valueNoise(wx * 0.8 + 3.1, wz * 0.8 - 1.7) - 0.5);
  const land = dome + bumps;

  const river = smooth(-0.05, 0.22, wx - RIVER_EDGE_X);
  const across = Math.abs(wz - CANAL_Z) - CANAL_HALF_WIDTH[canal];
  const canalDist = Math.max(across, wx - CANAL_END_X);
  const canalBank = smooth(-0.04, 0.2, canalDist);
  const bank = Math.min(river, canalBank);
  return BED_Y + (land - BED_Y) * bank;
}

/* ----------------------------------------------------------------------------
 *  Warna tanah per petak
 * -------------------------------------------------------------------------- */

/** Warna alami tanah per jenis lahan (sRGB 0–255), selaras gambar acuan. */
export const GROUND_RGB: Record<Land, RGB> = {
  semak: [190, 172, 116],
  kebun: [148, 146, 84],
  hutan: [96, 102, 58],
  pakis: [158, 146, 78],
  kampung: [206, 192, 156],
  jalan: [184, 166, 130],
  sungai: [112, 88, 60],
  kanal: [112, 88, 60],
};

/** Warna keadaan; sama dengan legenda papan (Basah, Rawan, Mudah terbakar, Api, Bekas terbakar). */
export const STATE_RGB = {
  wet: [104, 150, 170],
  danger: [214, 176, 92],
  burn: [196, 110, 70],
  fire: [238, 104, 44],
  ash: [45, 38, 33],
  out: [70, 66, 62],
  ember: [70, 44, 32],
  firebreak: [200, 180, 142],
} as const satisfies Record<string, RGB>;

export const mixRGB = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

/**
 * Warna tanah satu petak: warna alami dicampur warna muka air (ambang 40 dan
 * 60 cm, Taufik dkk. 2022) atau diganti warna api/bekas terbakar. Campuran
 * muka air sedikit lebih kuat dari papan 2D karena di 3D sebagian tanah
 * tertutup tanaman.
 */
/** Biru "lebih basah karena persiapanmu" (tahap Bersiap). */
export const WETTED_RGB: RGB = [38, 132, 228];

/** Kenaikan muka air (cm) yang membuat warna biru persiapan penuh: setinggi naiknya sumur bor. */
export const WET_GAIN_FULL_CM = 20;

/**
 * Campurkan biru persiapan ke warna petak menurut kenaikan muka air karena
 * sekat dan sumur (`gainCm`, dari model). Pita warna basah/rawan/mudah
 * terbakar memakai batas 40 dan 60 cm, sehingga kenaikan 20 cm di lahan yang
 * sangat kering tidak mengubah pita. Biru ini membuat pengaruhnya terlihat.
 */
export function wettedColor(c: RGB, gainCm: number): RGB {
  if (gainCm <= 0) return c;
  return mixRGB(c, WETTED_RGB, 0.78 * Math.min(1, gainCm / WET_GAIN_FULL_CM));
}

export function cellColor(land: Land, depthCm: number, fire: number, firebreak: boolean): RGB {
  if (fire === FIRE_BURNING) return STATE_RGB.fire;
  if (fire === FIRE_ASH) return STATE_RGB.ash;
  if (fire === FIRE_OUT) return STATE_RGB.out;
  if (fire === FIRE_HIDDEN) return STATE_RGB.ember;
  if (firebreak) return STATE_RGB.firebreak;
  const base = GROUND_RGB[land];
  if (!burnable(land)) return base;
  if (depthCm < HIGH_DANGER_CM) return mixRGB(base, STATE_RGB.wet, 0.45 * (1 - depthCm / HIGH_DANGER_CM));
  if (depthCm < BURN_CM) return mixRGB(base, STATE_RGB.danger, 0.45);
  return mixRGB(base, STATE_RGB.burn, 0.42 + 0.18 * Math.min(1, (depthCm - BURN_CM) / 40));
}

/* ----------------------------------------------------------------------------
 *  Letak tanaman dan rumah
 * -------------------------------------------------------------------------- */

/** Nama objek di public/models/simulasi/{alam,diorama}.glb. */
export type AssetKey =
  | "Q_CommonTree_1"
  | "Q_CommonTree_2"
  | "Q_CommonTree_4"
  | "Q_CommonTree_5"
  | "Q_DeadTree_2"
  | "Q_DeadTree_4"
  | "Q_Bush_Common_Flowers"
  | "Q_Plant_1_Big"
  | "Q_Fern_1"
  | "Q_Grass_Common_Tall"
  | "Q_Grass_Wispy_Tall"
  | "Q_Grass_Common_Short"
  | "Q_Rock_Medium_1"
  | "K_tree_palmDetailedTall"
  | "K_tree_palmBend"
  | "Rumah_A"
  | "Rumah_B"
  | "Rumah_C"
  | "Rumah_D"
  | "Kelapa"
  | "Tunggul"
  | "Teratai"
  | "Sampan"
  | "Dermaga";

/**
 * Satu benda di diorama. `when` menentukan kapan ia tampak:
 * - "alive": selama petaknya belum terbakar dan bukan jalur sekat bakar,
 * - "dead": setelah petaknya terbakar (pohon mati, tunggul),
 * - "always": tidak pernah terbakar (rumah, perahu, teratai).
 */
export type Placement = {
  key: AssetKey;
  /** Petak tempatnya (untuk membaca keadaan api); -1 bila di air. */
  cell: number;
  wx: number;
  wz: number;
  rot: number;
  scale: number;
  when: "alive" | "dead" | "always";
  /** Benda di permukaan air, bukan di tanah. */
  onWater?: boolean;
};

const TREES: AssetKey[] = ["Q_CommonTree_1", "Q_CommonTree_2", "Q_CommonTree_4", "Q_CommonTree_5"];
const DEAD_TREES: AssetKey[] = ["Q_DeadTree_2", "Q_DeadTree_4"];
const SHRUBS: AssetKey[] = ["Q_Bush_Common_Flowers", "Q_Plant_1_Big", "Q_Grass_Common_Tall", "Q_Grass_Wispy_Tall"];
const HOUSES: AssetKey[] = ["Rumah_A", "Rumah_B", "Rumah_C", "Rumah_D"];

/** Bilangan semu-acak tetap per petak dan urutan. */
function rnd(x: number, y: number, k: number): number {
  return hash2(x * 7.13 + k * 1.31, y * 3.71 - k * 2.17);
}

const pick = <T,>(list: readonly T[], r: number): T => list[Math.min(list.length - 1, Math.floor(r * list.length))];

/**
 * Semua benda diorama untuk satu kondisi. Tetap (deterministik): kondisi yang
 * sama selalu menghasilkan susunan yang sama, supaya percobaan bisa
 * dibandingkan.
 */
export function layout(burnedBefore: boolean): Placement[] {
  const out: Placement[] = [];
  for (let y = 0; y < GRID; y++)
    for (let x = 0; x < GRID; x++) {
      const land = landAt(x, y, burnedBefore);
      const [cx, cz] = cellCenter(x, y);
      const cell = y * GRID + x;
      const at = (k: number, spread: number) => [cx + (rnd(x, y, k) - 0.5) * spread, cz + (rnd(x, y, k + 9) - 0.5) * spread] as const;
      const rot = (k: number) => rnd(x, y, k + 20) * Math.PI * 2;

      if (land === "hutan") {
        const [wx, wz] = at(1, 0.35);
        out.push({ key: pick(TREES, rnd(x, y, 2)), cell, wx, wz, rot: rot(1), scale: 1.3 + rnd(x, y, 3) * 0.35, when: "alive" });
        out.push({ key: pick(DEAD_TREES, rnd(x, y, 4)), cell, wx, wz, rot: rot(1), scale: 1.1 + rnd(x, y, 5) * 0.2, when: "dead" });
        if (rnd(x, y, 6) > 0.55) {
          const [bx, bz] = at(7, 0.8);
          out.push({ key: pick(SHRUBS, rnd(x, y, 8)), cell, wx: bx, wz: bz, rot: rot(7), scale: 2.2, when: "alive" });
        }
      } else if (land === "kebun") {
        // Kebun ditanam berbaris: satu batang per petak, sedikit bergeser.
        const [wx, wz] = at(1, 0.12);
        out.push({ key: pick(["K_tree_palmDetailedTall", "K_tree_palmBend"] as const, rnd(x, y, 2) * 0.7), cell, wx, wz, rot: rot(1), scale: 0.85 + rnd(x, y, 3) * 0.15, when: "alive" });
        out.push({ key: "Tunggul", cell, wx, wz, rot: rot(1), scale: 2.2, when: "dead" });
      } else if (land === "semak") {
        const n = rnd(x, y, 1) > 0.5 ? 2 : 1;
        for (let k = 0; k < n; k++) {
          const [wx, wz] = at(2 + k * 3, 0.75);
          out.push({ key: pick(SHRUBS, rnd(x, y, 3 + k)), cell, wx, wz, rot: rot(k), scale: 2.0 + rnd(x, y, 4 + k) * 0.6, when: "alive" });
        }
      } else if (land === "pakis") {
        for (let k = 0; k < 3; k++) {
          const [wx, wz] = at(2 + k * 3, 0.7);
          out.push({ key: "Q_Fern_1", cell, wx, wz, rot: rot(k), scale: 2.4 + rnd(x, y, 4 + k) * 0.6, when: "alive" });
        }
      } else if (land === "kampung") {
        if (rnd(x, y, 1) < 0.78) {
          // Rumah menghadap sungai (barat), sedikit miring supaya tidak kaku.
          out.push({ key: pick(HOUSES, rnd(x, y, 2)), cell, wx: cx, wz: cz, rot: Math.PI / 2 + (rnd(x, y, 3) - 0.5) * 0.4, scale: 1.45, when: "always" });
        } else {
          out.push({ key: "Kelapa", cell, wx: cx, wz: cz, rot: rot(1), scale: 1.1, when: "always" });
        }
      } else if (land === "jalan" && rnd(x, y, 1) > 0.7) {
        const [wx, wz] = at(2, 0.8);
        out.push({ key: "Q_Grass_Common_Short", cell, wx, wz, rot: rot(1), scale: 2.5, when: "always" });
      } else if (land === "sungai") {
        if (rnd(x, y, 1) > 0.72) {
          const [wx, wz] = at(2, 0.4);
          out.push({ key: "Teratai", cell: -1, wx, wz, rot: rot(1), scale: 1.4, when: "always", onWater: true });
        }
      }
    }

  // Dermaga dan sampan di depan kampung.
  const [dx, dz] = cellCenter(0, 9);
  out.push({ key: "Dermaga", cell: -1, wx: dx + 0.05, wz: dz, rot: 0, scale: 1.5, when: "always", onWater: true });
  for (const [y, r] of [
    [8, 0.1],
    [13, -0.2],
  ] as const) {
    const [sx, sz] = cellCenter(0, y);
    out.push({ key: "Sampan", cell: -1, wx: sx - 0.05, wz: sz, rot: Math.PI / 2 + r, scale: 1.3, when: "always", onWater: true });
  }
  return out;
}

/** Apakah benda tampak untuk keadaan api petaknya. */
export function visibleFor(p: Placement, fire: number, firebreak: boolean): boolean {
  if (p.when === "always") return true;
  const burnt = fire === FIRE_ASH || fire === FIRE_OUT || fire === FIRE_HIDDEN;
  if (p.when === "dead") return burnt;
  return !burnt && !firebreak;
}
