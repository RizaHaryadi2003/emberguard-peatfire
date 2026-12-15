// Logika Modul 13 "Saat Tanah Berasap".
//
// Modul pilihan: tiap babak satu keadaan, tiga pilihan, lalu akibatnya. Berkas
// ini memutuskan akibat tiap pilihan dan mengambil lebar bara dari model Bara
// (lib/model/smolder.ts) yang sudah dikalibrasi untuk Modul Bara. Sumbernya
// dicatat di docs/md/acuan-modul/acuan-modul-tanah-berasap.md:
//   A  BNPB (2026): asap dari tanah = api di bawah permukaan; tanah di atasnya
//      rapuh dan bisa ambles; petugas menyuntikkan air ke dalam tanah.
//   B  Usup dkk. (2004): bara sulit padam walau hujan lebat dan muncul lagi.
//   C  Santoso dkk. (2022): air yang cukup banyak memadamkan bara, tetapi
//      beberapa titik panas tersisa.
//   D  Lin dkk. (2024): bara di gambut kering masuk ke tanah tanpa nyala,
//      hanya asap tipis.
//   G  Mongabay (2026): bara bisa muncul lagi berhari-hari kemudian; api yang
//      sudah besar sangat sulit dipadamkan.
// Keputusan Riza 13 Des 2026: tiga babak (Babak 03 usulan digabung ke Babak
// 02), tanah runtuh di depan kamera, pilihan yang salah boleh diulang.
//
// Berkas ini murni logika, tanpa React maupun three.js, agar bisa diuji dan
// dirujuk pada naskah skripsi.

import { CELL_H, CELL_INTACT, CELL_W, GRID_COLS, GRID_ROWS, SmolderSim } from "./smolder";

// --- Model bara bersama --------------------------------------------------------

/**
 * Muka air tanah saat kemarau (m di bawah permukaan). PENYAJIAN, sama dengan
 * gambar Modul Tanpa Api: jauh di bawah batas 40 cm, gambutnya kering.
 */
export const DRY_WATER_M = 1.1;

/** Benih acak model bara, supaya setiap pembaca melihat bara yang sama. */
export const EMBER_SEED = 3;

/**
 * Jam sejak bara tersulut sampai asapnya ditemukan pembaca. PENYAJIAN: tidak
 * ada sumber tentang kapan warga biasanya menemukan asap. Dipilih satu
 * setengah hari: pada model, bara sudah turun di bawah jangkauan siraman
 * permukaan (di semua benih yang dicoba), sesuai temuan bahwa bara masuk ke
 * tanah tanpa nyala (D). Lebih awal dari itu bara model masih dangkal dan
 * padam oleh seember air, keadaan yang tidak dibahas modul ini.
 */
export const DISCOVERY_HOURS = 36;

/** Batas waktu yang dihitung (jam): dua minggu, sesuai "berminggu-minggu" (G). */
export const MAX_HOURS = 14 * 24;

/** Keadaan bara pada satu saat. */
export type EmberSnapshot = {
  /** Jam sejak bara tersulut. */
  hours: number;
  /** Lebar daerah yang sudah terbakar di bawah tanah (m). */
  width: number;
  /** Kedalaman bara terdalam yang pernah dicapai (m). */
  depth: number;
  /** Bara sudah naik ke permukaan dan menyalakan api. */
  resurfaced: boolean;
};

/** Posisi sulutan pada lebar bongkahan model (0–1): di tengah. */
export const IGNITE_AT = 0.5;

/**
 * Model bara yang baru tersulut, sama untuk logika dan gambar 3D. `into`
 * dipakai ulang bila diberikan (gambar 3D menyimpan satu model saja).
 */
export function createEmberSim(into?: SmolderSim): SmolderSim {
  const sim = into ?? new SmolderSim(EMBER_SEED);
  if (into) sim.reset(EMBER_SEED);
  sim.setWaterTable(DRY_WATER_M);
  sim.ignite(IGNITE_AT);
  sim.collect();
  return sim;
}

/** Majukan model sampai jam ke-`hours`, per jam seperti `emberAt`, supaya hasilnya sama persis. */
export function advanceTo(sim: SmolderSim, hours: number): void {
  while (sim.stats.hours < hours - 1e-6) {
    sim.advance(Math.min(1, hours - sim.stats.hours), 400);
    sim.collect();
  }
}

/** Batas kiri, kanan (m, 0 di tengah) dan kedalaman (m) daerah yang sudah terbakar. */
export type BurnedExtent = { left: number; right: number; depth: number };

export function burnedExtent(sim: SmolderSim): BurnedExtent | null {
  let left = Infinity;
  let right = -Infinity;
  let depth = 0;
  for (let row = 0; row < GRID_ROWS; row++) {
    for (let col = 0; col < GRID_COLS; col++) {
      if (sim.state[sim.index(col, row)] === CELL_INTACT) continue;
      const x = sim.xOfCol(col);
      left = Math.min(left, x - CELL_W / 2);
      right = Math.max(right, x + CELL_W / 2);
      depth = Math.max(depth, sim.depthOfRow(row) + CELL_H / 2);
    }
  }
  return left <= right ? { left, right, depth } : null;
}

function newSim(): SmolderSim {
  return createEmberSim();
}

function snapshot(sim: SmolderSim): EmberSnapshot {
  sim.collect();
  const s = sim.stats;
  return { hours: s.hours, width: s.burnedWidth, depth: s.maxDepth, resurfaced: s.resurfaceX !== null };
}

/** Jalankan model sampai `until` mengembalikan true atau MAX_HOURS habis (per jam). */
function runUntil(sim: SmolderSim, until: (s: EmberSnapshot) => boolean): EmberSnapshot {
  let snap = snapshot(sim);
  while (snap.hours < MAX_HOURS && !until(snap)) {
    sim.advance(1, 400);
    snap = snapshot(sim);
  }
  return snap;
}

const cache = new Map<string, unknown>();
function memo<T>(key: string, make: () => T): T {
  if (!cache.has(key)) cache.set(key, make());
  return cache.get(key) as T;
}

/** Bara pada jam ke-`hours` sejak tersulut. */
export function emberAt(hours: number): EmberSnapshot {
  return memo(`at:${hours}`, () => runUntil(newSim(), (s) => s.hours >= hours));
}

/** Bara saat asapnya pertama kali ditemukan (babak 01). */
export function emberAtDiscovery(): EmberSnapshot {
  return emberAt(DISCOVERY_HOURS);
}

// --- Babak 01: asap tanpa api ----------------------------------------------------

/** Tafsiran pembaca atas asap tipis yang keluar dari tanah. */
export type SignChoice = "uap" | "bara" | "dekati";

export const SIGN_CHOICES: readonly SignChoice[] = ["uap", "bara", "dekati"];

/** Tafsiran yang tepat: asap dari tanah tanpa nyala berarti ada bara di bawahnya (A, D). */
export const SIGN_CORRECT: SignChoice = "bara";

export function signCorrect(choice: SignChoice): boolean {
  return choice === SIGN_CORRECT;
}

/**
 * Lebar titik asap yang terlihat di permukaan (m). PENYAJIAN: asap keluar dari
 * satu celah kecil, jauh lebih sempit daripada bara di bawahnya.
 */
export const SMOKE_SPOT_M = 0.3;

/** Berapa kali bara di bawah lebih lebar daripada titik asap yang terlihat. */
export function hiddenWidthRatio(): number {
  return emberAtDiscovery().width / SMOKE_SPOT_M;
}

// --- Babak 02: tanah yang rapuh, dan seember air ------------------------------------

/** Yang dilakukan pembaca di dekat titik asap. */
export type NearChoice = "injak" | "siram" | "menjauh";

export const NEAR_CHOICES: readonly NearChoice[] = ["injak", "siram", "menjauh"];

export const NEAR_CORRECT: NearChoice = "menjauh";

export type NearOutcome = {
  /** Tanah di atas rongga bara runtuh (A). */
  collapse: boolean;
  /** Asap di permukaan hilang (sesaat). */
  smokeGone: boolean;
  /** Bara di bawah tanah tetap hidup. */
  emberAlive: boolean;
  /** Hari sampai asap muncul lagi sesudah disiram; `null` bila tidak disiram. */
  returnDays: number | null;
  /** Petugas datang dan menyuntikkan air ke dalam tanah (A). */
  injected: boolean;
  correct: boolean;
};

/**
 * Jam sejak siraman ember sampai bara dari bawah menyalakan permukaan lagi,
 * menurut model Bara (siraman hanya membasahi lapisan atas, lalu menguap; B).
 * `null` bila dalam MAX_HOURS bara tidak naik lagi.
 */
export function rekindleHoursAfterDouse(): number | null {
  return memo("rekindle", () => {
    const sim = newSim();
    runUntil(sim, (s) => s.hours >= DISCOVERY_HOURS);
    sim.douseSurface();
    const start = sim.stats.hours;
    let hours: number | null = null;
    while (sim.stats.hours - start < MAX_HOURS) {
      sim.advance(1, 400);
      sim.collect();
      if (sim.stats.rekindleX !== null) {
        hours = sim.stats.hours - start;
        break;
      }
    }
    return hours;
  });
}

/**
 * Jarak tambahan di kiri-kanan daerah terbakar yang ikut disuntik air (m).
 * PENYAJIAN: petugas membasahi sedikit melewati tepi bara.
 */
export const INJECT_MARGIN_M = 0.15;

/**
 * Suntikan air petugas pada bara saat ditemukan: seluruh lebar daerah
 * terbakar ditambah `INJECT_MARGIN_M` di kedua sisi.
 */
export function injectOver(sim: SmolderSim): void {
  const e = burnedExtent(sim);
  if (e) sim.injectWater(e.left - INJECT_MARGIN_M, e.right + INJECT_MARGIN_M);
}

/** Bara masih hidup sesudah suntikan air petugas, menurut model. */
export function aliveAfterInjection(): boolean {
  return memo("inject", () => {
    const sim = newSim();
    advanceTo(sim, DISCOVERY_HOURS);
    injectOver(sim);
    sim.advance(24, 400);
    sim.collect();
    return sim.stats.alive;
  });
}

/** Akibat satu tindakan di dekat titik asap. */
export function nearOutcome(choice: NearChoice): NearOutcome {
  if (choice === "injak") {
    return { collapse: true, smokeGone: false, emberAlive: true, returnDays: null, injected: false, correct: false };
  }
  if (choice === "siram") {
    const h = rekindleHoursAfterDouse();
    return {
      collapse: false,
      smokeGone: true,
      emberAlive: true,
      returnDays: h === null ? null : Math.max(1, Math.round(h / 24)),
      injected: false,
      correct: false,
    };
  }
  // Menjauh, menahan orang lain, dan melapor: petugas yang memadamkan dengan
  // air yang cukup sampai ke dalam (A, C). Titik panas bisa tersisa (C), jadi
  // bara tidak dianggap pasti padam seluruhnya.
  return { collapse: false, smokeGone: true, emberAlive: false, returnDays: null, injected: true, correct: true };
}

// --- Babak 03: kapan melapor ------------------------------------------------------

export type ReportChoice = "sekarang" | "besok" | "tunggu";

export const REPORT_CHOICES: readonly ReportChoice[] = ["sekarang", "besok", "tunggu"];

export const REPORT_CORRECT: ReportChoice = "sekarang";

/** Jam sejak bara tersulut sampai keluar api di permukaan, menurut model. */
export function flameOutHours(): number {
  return memo("flame", () => runUntil(newSim(), (s) => s.resurfaced).hours);
}

/** Jam sejak bara tersulut saat laporan disampaikan. "Besok" = sehari sesudah asap ditemukan. */
export function reportHours(choice: ReportChoice): number {
  if (choice === "sekarang") return DISCOVERY_HOURS;
  if (choice === "besok") return DISCOVERY_HOURS + 24;
  return flameOutHours();
}

/** Bara yang harus dipadamkan petugas bila laporan disampaikan menurut `choice`. */
export function reportOutcome(choice: ReportChoice): EmberSnapshot & { daysAfterDiscovery: number } {
  const snap = emberAt(reportHours(choice));
  return { ...snap, daysAfterDiscovery: Math.round((snap.hours - DISCOVERY_HOURS) / 24) };
}

/**
 * Syarat lulus babak 03: melapor sekarang sudah dicoba dan dibandingkan
 * dengan paling sedikit satu pilihan yang lebih lambat.
 */
export function reportActDone(tried: readonly ReportChoice[]): boolean {
  return tried.includes(REPORT_CORRECT) && tried.some((c) => c !== REPORT_CORRECT);
}
