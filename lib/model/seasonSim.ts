/**
 * ============================================================================
 *  MODEL SIMULASI "SATU MUSIM KEMARAU"
 * ============================================================================
 *  Acuan: docs/md/simulasi/acuan-simulasi.md (§4–§6).
 *
 *  Model ini KONSEPTUAL: ia menggabungkan aturan yang sudah bersumber di
 *  modul lain, lalu menjalankannya di satu kawasan 1 × 1 km selama satu musim.
 *  Ia bukan alat prediksi kebakaran.
 *
 *  Yang bersumber:
 *    - turun-naiknya muka air sepanjang tahun, tahun biasa dan El Niño
 *      (lib/model/fireSeason.ts: Putra dkk. 2021, Hirano dkk. 2015, BMKG 2026);
 *    - ambang rawan 40 cm dan ambang terbakar 60 cm (Taufik dkk., 2022);
 *    - bentuk penurunan muka air di sekitar kanal (lib/model/drainage.ts);
 *    - jangkauan sekat ± 400 m (Ritzema dkk., 2014);
 *    - api di gambut berhenti merambat saat muka air naik (Usup dkk., 2004);
 *    - bara yang tampak padam muncul lagi (Usup dkk., 2004);
 *    - kehilangan gambut 8,3 kg/m² per kebakaran (Usup dkk., 2004);
 *    - pakis di lahan bekas terbakar lebih mudah terbakar lagi (Page dkk., 2008;
 *      acuan Modul Suksesi Gagal);
 *    - angin searah perambatan mempercepat bara gambut sampai 101 %, angin
 *      menyamping 21 %, angin berlawanan hampir tidak berpengaruh (Christensen
 *      dkk., 2021, percobaan laboratorium);
 *    - angin kemarau di Pontianak bertiup dari tenggara dan membawa asap ke
 *      Kubu Raya dan kota (BMKG Supadio dalam RRI, 5 Agustus 2026);
 *    - sekat bakar hanya menghentikan bara bila gambutnya cukup basah atau
 *      tinggal sangat tipis (Lin dkk., 2021, percobaan laboratorium);
 *    - kategori ISPU (Permen LHK P.14/2020, lib/model/haze.ts).
 *
 *  Yang ILUSTRATIF (diberi tanda di setiap tetapan): besar kenaikan air oleh
 *  sekat dan sumur, jangkauan selang sumur, jeda bantuan, lama bara muncul
 *  lagi, lama satu petak menyala, dan peluang api menyeberang.
 *
 *  Semua acak memakai hash petak-hari, bukan urutan bilangan acak. Akibatnya
 *  keputusan pembaca di satu tempat tidak mengubah "nasib acak" di tempat
 *  lain, sehingga dua percobaan hanya berbeda karena keputusannya.
 * ============================================================================
 */

import { waterDepthAt } from "./drainage";
import {
  BURN_CM,
  HIGH_DANGER_CM,
  MAX_DEPTH_CM,
  MONTH_START_DAY,
  fireLevel,
  simulateYear,
  type YearKind,
} from "./fireSeason";
import { CARBON_FRACTION } from "./carbon";

/* ============================================================================
 *  KAWASAN
 * ========================================================================== */

/** Jumlah petak per sisi. */
export const GRID = 24;

/** Panjang sisi kawasan (m): 1 × 1 km (keputusan pengguna, 29 November 2026). */
export const AREA_SIDE_M = 1000;

/** Panjang sisi satu petak (m), ± 42 m. */
export const CELL_M = AREA_SIDE_M / GRID;

/** Luas satu petak (ha). */
export const CELL_HA = (CELL_M * CELL_M) / 10_000;

export type Land = "sungai" | "kanal" | "kampung" | "jalan" | "kebun" | "semak" | "hutan" | "pakis";

/** Kolom sungai di tepi kiri; kanal bermuara ke sini. */
const RIVER_X = 0;

/** Baris kanal yang membelah kawasan dari sungai ke arah hutan. */
export const CANAL_Y = 11;
const CANAL_TO_X = 22;

/** Baris jalan desa di bagian atas. */
const ROAD_Y = 3;
const ROAD_TO_X = 14;

/** Batas hutan di kanan, dibuat berkelok supaya tidak tampak lurus. */
function forestEdge(y: number): number {
  return 18 + ((y * 5) % 4) - 1;
}

/**
 * Bekas kebakaran tahun lalu (kondisi "lahan pernah terbakar"): pojok timur
 * laut kawasan, sebagian hutan dan semak yang kini ditumbuhi pakis.
 */
export function inOldBurn(x: number, y: number): boolean {
  return x >= 14 && y >= 1 && y <= 9 && x <= forestEdge(y) + 2;
}

/**
 * Jenis lahan di petak (x, y). Tata letaknya ilustratif, bukan peta sungguhan.
 * Bila `burnedBefore`, hutan dan semak di bekas kebakaran tahun lalu berganti
 * pakis: pohon tidak kembali, pakis yang tumbuh (acuan Suksesi Gagal).
 */
export function landAt(x: number, y: number, burnedBefore = false): Land {
  const land = naturalLand(x, y);
  if (burnedBefore && (land === "hutan" || land === "semak") && inOldBurn(x, y)) return "pakis";
  return land;
}

function naturalLand(x: number, y: number): Land {
  if (x === RIVER_X) return "sungai";
  if (y === CANAL_Y && x <= CANAL_TO_X) return "kanal";
  if (y === ROAD_Y && x <= ROAD_TO_X) return "jalan";
  if (x >= 1 && x <= 3 && y >= 7 && y <= 15) return "kampung";
  if (x >= 4 && x <= 9 && y >= 8 && y <= 15) return "kebun";
  if (x >= forestEdge(y)) return "hutan";
  return "semak";
}

/** Apakah petak jenis ini dapat terbakar. */
export function burnable(land: Land): boolean {
  return land === "kebun" || land === "semak" || land === "hutan" || land === "pakis";
}

/**
 * Pengali peluang api menyeberang per jenis lahan. **Ilustratif**: hanya
 * urutannya yang bersumber, yakni hutan paling sulit terbakar (Cattau dkk.,
 * 2016, lihat acuan Forensik Api).
 */
const LAND_SPREAD: Record<Land, number> = {
  /** Lebih mudah dari semak: pakis kering cepat menyala lagi (acuan Suksesi Gagal). Besarnya ilustratif. */
  pakis: 1.3,
  semak: 1,
  kebun: 0.9,
  hutan: 0.5,
  kampung: 0,
  jalan: 0,
  kanal: 0,
  sungai: 0,
};

/* ============================================================================
 *  KONDISI AWAL (dipilih pembaca sebelum musim)
 * ========================================================================== */

export type CanalDepth = "dangkal" | "sedang" | "dalam";

/** Kedalaman kanal (m). Rentang Modul Kanal 0–3 m; tiga pilihan di dalamnya. */
export const CANAL_DEPTH_M: Record<CanalDepth, number> = { dangkal: 0.5, sedang: 1, dalam: 2 };

export type Wind = "tenang" | "tenggara" | "baratLaut";

/**
 * Arah tiup angin (ke mana ia bertiup) dalam koordinat peta: x ke kanan,
 * y ke bawah. Kota Pontianak ada di kiri atas (barat laut).
 */
const WIND_TO: Record<Wind, readonly [number, number] | null> = {
  tenang: null,
  tenggara: [-Math.SQRT1_2, -Math.SQRT1_2],
  baratLaut: [Math.SQRT1_2, Math.SQRT1_2],
};

/**
 * Bagian asap yang sampai ke kota. Angin tenggara meniup asap ke kota (BMKG
 * Supadio, 2026); tanpa angin asap mengendap di sekitar; angin barat laut
 * menjauhkannya. Besarnya **ilustratif**.
 */
export const SMOKE_TO_CITY: Record<Wind, number> = { tenggara: 1, tenang: 0.4, baratLaut: 0.1 };

export type Conditions = {
  year: YearKind;
  canal: CanalDepth;
  /** Sebagian lahan pernah terbakar tahun lalu dan kini ditumbuhi pakis. */
  burnedBefore: boolean;
  wind: Wind;
};

export const DEFAULT_CONDITIONS: Conditions = { year: "elnino", canal: "sedang", burnedBefore: false, wind: "tenggara" };

/** Jenis lahan seluruh kawasan untuk satu kondisi. */
export function landGrid(burnedBefore: boolean): Land[] {
  const out: Land[] = [];
  for (let y = 0; y < GRID; y++) for (let x = 0; x < GRID; x++) out.push(landAt(x, y, burnedBefore));
  return out;
}

/**
 * Pengali perambatan bara oleh angin untuk satu langkah petak (dx, dy).
 * Christensen dkk. (2021): searah +101 %, menyamping +21 %, berlawanan ± 0.
 * Di antaranya ditarik lurus menurut sudut langkah terhadap arah angin.
 */
export function windFactor(wind: Wind, dx: number, dy: number): number {
  const to = WIND_TO[wind];
  if (!to) return 1;
  const cos = (dx * to[0] + dy * to[1]) / Math.hypot(dx, dy);
  return 1 + 1.01 * Math.max(0, cos) + 0.21 * (1 - Math.abs(cos));
}

/** Indeks petak dalam larik datar. */
export function idx(x: number, y: number): number {
  return y * GRID + x;
}

/** Jarak tegak lurus dari pusat petak ke kanal (m). */
export function canalDistanceM(y: number): number {
  return Math.max(0, Math.abs(y - CANAL_Y) - 0.5) * CELL_M + CELL_M / 2;
}

/* ============================================================================
 *  TEMPAT YANG BISA DIPILIH PEMBACA
 * ========================================================================== */

export type Site = { id: number; x: number; y: number };

/** Tiga titik sekat di sepanjang kanal. */
export const BLOCK_SITES: readonly Site[] = [
  { id: 0, x: 6, y: CANAL_Y },
  { id: 1, x: 12, y: CANAL_Y },
  { id: 2, x: 18, y: CANAL_Y },
];

/** Tiga titik sumur bor di lahan. */
export const WELL_SITES: readonly Site[] = [
  { id: 0, x: 8, y: 14 },
  { id: 1, x: 14, y: 7 },
  { id: 2, x: 15, y: 16 },
];

/** Sekat bakar: jalur selebar satu petak yang dibersihkan dari semak. */
export type FirebreakSite = Site & { cells: readonly (readonly [number, number])[] };

function line(x0: number, y0: number, x1: number, y1: number): [number, number][] {
  const out: [number, number][] = [];
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) out.push([x, y]);
  return out;
}

/**
 * Dua jalur sekat bakar: satu memisahkan lahan utara dari hutan di timur,
 * satu memisahkan ladang selatan dari kanal dan kebun. `x, y` = letak tombolnya.
 */
export const FIREBREAK_SITES: readonly FirebreakSite[] = [
  { id: 0, x: 15, y: 5, cells: line(15, 0, 15, 10) },
  { id: 1, x: 14, y: 15, cells: line(10, 15, 19, 15) },
];

/** Hari ke- (0–364) untuk tanggal `date` bulan `month` (0–11). */
export function dayOf(month: number, date: number): number {
  return MONTH_START_DAY[month] + date - 1;
}

/** Nama tetangga yang tampil di layar ada di config/i18n/{id,en}/simulasi.ts. */
export type NeighborSite = Site & { burnDay: number };

/**
 * Dua tetangga yang berencana membakar sisa tebasan. Tanggalnya ilustratif,
 * dipilih di masa kering tiap tahun (Agustus–September).
 */
export const NEIGHBOR_SITES: readonly NeighborSite[] = [
  { id: 0, x: 12, y: 9, burnDay: dayOf(7, 14) },
  { id: 1, x: 13, y: 17, burnDay: dayOf(8, 5) },
];

/** Puntung di semak tepi jalan: kejadian tetap yang tidak bisa dicegah pembaca. */
export const STUB = { x: 9, y: ROAD_Y + 1, day: dayOf(8, 20) } as const;

/**
 * Sisa pembakaran lahan di ujung timur kanal, dekat hutan, yang dikira sudah
 * padam lalu ditinggalkan: kejadian tetap kedua yang tidak bisa dicegah
 * pembaca. Pola ini disebut Deputi BNPB di Kubu Raya (Metro TV, 8 Agustus
 * 2026): lahan yang selesai dibakar dikira padam, bara masih hidup di dalam
 * gambut, lalu membesar tertiup angin. Aturan menyalanya sama dengan
 * puntung (trySpark): hanya bila muka air di petak itu sudah lewat 40 cm.
 *
 * Tempat dan tanggal **ilustratif**, dipilih dengan model:
 * - (22, 10) adalah petak yang cukup kering untuk menyala di ketiga skenario,
 *   juga di Kemarau biasa (petak dekat kanal lebih dulu kering);
 * - tidak ada sumur yang terjangkau selang dari sana; air hanya ada bila
 *   sekat kanal dekat hutan dipasang, dan sekat itu juga membasahi petaknya;
 * - 25 Agustus adalah hari paling lambat yang masih cukup kering di Kemarau
 *   biasa, dan berjarak dari kejadian lain (14 Agustus, 5 dan 20 September).
 * Akibatnya sebagian besar pembaca sekali menghadapi "Padamkan" yang terkunci.
 */
export const LEFTOVER = { x: 22, y: 10, day: dayOf(7, 25) } as const;

/** Jatah gotong royong (keputusan pengguna, 29 November 2026). */
export const BUDGET = 4;

/** Rencana pembaca: id tempat yang dipilih untuk tiap tindakan. */
export type Plan = {
  blocks: readonly number[];
  wells: readonly number[];
  neighbors: readonly number[];
  firebreaks: readonly number[];
};

export const EMPTY_PLAN: Plan = { blocks: [], wells: [], neighbors: [], firebreaks: [] };

/** Jatah yang terpakai. Setiap tempat berharga sama: 1 jatah. */
export function planCost(plan: Plan): number {
  return plan.blocks.length + plan.wells.length + plan.neighbors.length + plan.firebreaks.length;
}

/** Penanda petak sekat bakar dalam rencana (1 = jalur bersih). */
export function firebreakMask(plan: Plan): Uint8Array {
  const m = new Uint8Array(GRID * GRID);
  for (const id of plan.firebreaks) for (const [x, y] of FIREBREAK_SITES[id].cells) if (burnable(landAt(x, y))) m[idx(x, y)] = 1;
  return m;
}

/* ============================================================================
 *  MUSIM
 * ========================================================================== */

/** Musim dimulai 1 Juni (fase Bersiap) dan berakhir 31 Oktober. */
export const SEASON_START_DAY = dayOf(5, 1);
export const FIRE_SEASON_START_DAY = dayOf(7, 1);
export const SEASON_END_DAY = dayOf(9, 31);

/* ============================================================================
 *  MUKA AIR
 * ========================================================================== */

/**
 * Jarak acuan (m): seri muka air Musim Api berlaku di lahan berparit pada
 * umumnya, jadi kanal di sini hanya menambah kedalaman di petak yang lebih
 * dekat daripada jarak ini. 400 m dipilih karena di situ penurunan oleh kanal
 * sudah tinggal ± seperlima dari penurunan di tepinya.
 */
const REFERENCE_DISTANCE_M = 400;

/** Kanal acuan untuk seri Musim Api: sedalam 1 m. */
const REFERENCE_CANAL_M = 1;

/**
 * Tambahan kedalaman oleh kanal (cm) di petak berjarak `distanceM`.
 *
 * Pada musim hujan air ada di mana-mana dan kanal ikut penuh, jadi
 * tambahannya diperkecil separuh; penuh kembali saat lahan sudah kering.
 * Penyederhanaan ini **ilustratif**.
 */
function canalExtraCm(distanceM: number, baseCm: number, canalM: number): number {
  const extra = (waterDepthAt(distanceM, canalM) - waterDepthAt(REFERENCE_DISTANCE_M, REFERENCE_CANAL_M)) * 100;
  const dryness = 0.5 + 0.5 * Math.min(1, baseCm / HIGH_DANGER_CM);
  return Math.max(0, extra) * dryness;
}

/**
 * Kenaikan muka air oleh satu sekat (cm). **Ilustratif**, di bawah selisih
 * 40–50 cm antara tepi kanal dan jarak 1 km yang diukur Ritzema dkk. (2014):
 * sekat mengembalikan sebagian air, tidak semuanya.
 */
export const BLOCK_RAISE_CM = 30;

/** Jangkauan sekat ke kiri-kanan kanal (m): ± 400 m (Ritzema dkk., 2014). */
export const BLOCK_REACH_M = 400;

/** Sepanjang kanal, sekat bekerja penuh sampai 3 petak dan habis di 9 petak (ilustratif). */
const BLOCK_ALONG_FULL = 3;
const BLOCK_ALONG_ZERO = 9;

/** Kenaikan muka air oleh sumur bor (cm) di titiknya. **Ilustratif.** */
export const WELL_RAISE_CM = 20;

/**
 * Jangkauan pembasahan sumur bor (petak), ± 125 m. **Ilustratif**: angka 3 ha
 * per sumur yang beredar belum terbaca dari dokumen BRG aslinya.
 */
export const WELL_WET_CELLS = 3;

/** Bobot linear 1 → 0 antara `full` dan `zero`. */
function ramp(v: number, full: number, zero: number): number {
  if (v <= full) return 1;
  if (v >= zero) return 0;
  return 1 - (v - full) / (zero - full);
}

/** Kenaikan muka air di petak (x, y) oleh sekat dan sumur dalam rencana (cm). */
function reliefCm(x: number, y: number, plan: Plan): number {
  let raise = 0;
  const lateral = canalDistanceM(y);
  for (const id of plan.blocks) {
    const s = BLOCK_SITES[id];
    const along = ramp(Math.abs(x - s.x), BLOCK_ALONG_FULL, BLOCK_ALONG_ZERO);
    const across = ramp(lateral, 100, BLOCK_REACH_M);
    raise = Math.max(raise, BLOCK_RAISE_CM * along * across);
  }
  let well = 0;
  for (const id of plan.wells) {
    const s = WELL_SITES[id];
    well = Math.max(well, WELL_RAISE_CM * ramp(Math.hypot(x - s.x, y - s.y), 0, WELL_WET_CELLS + 1));
  }
  return raise + well;
}

const seriesCache = new Map<YearKind, Float32Array>();

/** Seri muka air harian Musim Api (cm), disimpan supaya tidak dihitung ulang. */
export function baseSeries(kind: YearKind): Float32Array {
  let s = seriesCache.get(kind);
  if (!s) {
    s = simulateYear(kind);
    seriesCache.set(kind, s);
  }
  return s;
}

/** Kedalaman muka air (cm di bawah permukaan) tiap petak pada hari `day`. */
export function waterDepthGrid(cond: Conditions, plan: Plan, day: number, out = new Float32Array(GRID * GRID)): Float32Array {
  const base = baseSeries(cond.year)[day];
  const canalM = CANAL_DEPTH_M[cond.canal];
  for (let y = 0; y < GRID; y++) {
    const extra = canalExtraCm(canalDistanceM(y), base, canalM);
    for (let x = 0; x < GRID; x++) {
      const land = landAt(x, y);
      const i = idx(x, y);
      if (land === "sungai" || land === "kanal") {
        out[i] = 0;
        continue;
      }
      // Batas 1 m dikenakan sebelum sekat dan sumur bekerja, supaya keduanya
      // tetap terasa di tahun terkering.
      out[i] = Math.max(0, Math.min(MAX_DEPTH_CM, base + extra) - reliefCm(x, y, plan));
    }
  }
  return out;
}

/**
 * Akhir rentang pratinjau: 15 September. Di tahun El Niño puncak keringnya
 * (Oktober) membuat seluruh peta sama merahnya, sehingga pembaca tidak bisa
 * melihat bagian mana yang lebih dulu rawan. Pratinjau karena itu memakai
 * awal masa berbahaya, saat beda tepi kanal dan lahan jauh masih terbaca.
 */
const PREVIEW_TO_DAY = dayOf(8, 15);

/** Hari pratinjau peta rawan di fase Bersiap: hari terkering 1 Agustus – 15 September. */
export function previewDay(kind: YearKind): number {
  const s = baseSeries(kind);
  let best = FIRE_SEASON_START_DAY;
  for (let d = FIRE_SEASON_START_DAY; d <= PREVIEW_TO_DAY; d++) if (s[d] > s[best]) best = d;
  return best;
}

/** Kedalaman rata-rata muka air seluruh lahan yang bisa terbakar (cm). */
export function meanDepth(depth: Float32Array): number {
  let sum = 0;
  let n = 0;
  for (let y = 0; y < GRID; y++)
    for (let x = 0; x < GRID; x++)
      if (burnable(landAt(x, y))) {
        sum += depth[idx(x, y)];
        n++;
      }
  return n ? sum / n : 0;
}

/* ============================================================================
 *  API DAN TINDAKAN
 * ========================================================================== */

/** Keadaan api satu petak. */
export const FIRE_NONE = 0;
/** Menyala: tampak dari atas, berasap, merambat. */
export const FIRE_BURNING = 1;
/** Disiram: permukaan padam, tetapi bara masih hidup di bawah. */
export const FIRE_HIDDEN = 2;
/** Habis terbakar. */
export const FIRE_ASH = 3;
/** Dipadamkan sampai ke dalam. */
export const FIRE_OUT = 4;

/**
 * Lama satu petak menyala sebelum habis (hari). **Ilustratif**, di bawah
 * rata-rata 6,7 hari kebakaran yang lolos (Cattau dkk., 2016), karena satu
 * kebakaran terdiri atas banyak petak yang menyala bergantian.
 */
export const BURN_DAYS = 5;

/**
 * Peluang harian api menyeberang ke petak tetangga pada gambut terkering.
 * **Ilustratif**, disetel (29 November 2026) supaya kondisi awal yang berbeda
 * menghasilkan musim yang berbeda pula: pada nilai lebih tinggi, tahun El Niño
 * menghabiskan hampir seluruh kawasan apa pun kondisinya.
 */
export const SPREAD_MAX = 0.2;

/** Jeda bantuan sesudah melapor (hari). **Penyajian**, tidak ada acuan kuantitatif. */
export const REPORT_DELAY_DAYS = 3;

/** Bara yang disiram muncul lagi sesudah sekian hari. **Penyajian** ("3 hari kemudian"). */
export const REKINDLE_DAYS = 3;

/**
 * Generasi bara terakhir yang masih menghentikan musim untuk meminta keputusan:
 * pembaca diberi satu kesempatan memilih ulang setelah melihat bara muncul lagi.
 */
export const LAST_ASKED_GENERATION = 1;

/**
 * Jangkauan selang dari sumur bor (petak), ± 250 m. **Ilustratif.** Di dalam
 * jangkauan ini air cukup untuk membasahi tanah sampai ke bara (Santoso dkk.,
 * 2022: semprotan ± 26,5 mm memadamkan bara di petak percobaan).
 */
export const WELL_HOSE_CELLS = 6;

/**
 * Sepanjang kanal, air yang ditahan sekat cukup untuk dipompa sampai 3 petak
 * (± 125 m) dari sekatnya. Lebih jauh dari itu kanal sudah surut di musim
 * kering. **Ilustratif**, sama dengan rentang kerja penuh sekat di sepanjang
 * kanal (BLOCK_ALONG_FULL).
 */
export const CANAL_WET_CELLS = 3;

/**
 * Api dianggap sudah melebar bila di sekitar titik asap (radius 2 petak)
 * sudah menyala sekian petak, ± 0,7 ha. Memadamkan sendiri api sebesar itu
 * berbahaya; yang tepat melapor lalu menjauh. **Ilustratif.**
 */
export const LARGE_FIRE_CELLS = 4;

/** Radius (petak) tempat nyala di sekitar titik asap dihitung. */
const LARGE_FIRE_RADIUS = 2;

/**
 * Karbon yang lepas per hektare terbakar (t C/ha): kehilangan gambut rata-rata
 * 8,3 kg/m² (Usup dkk., 2004) × kandungan karbon 0,55 (lib/model/carbon.ts).
 */
export const CARBON_T_PER_HA = ((8.3 * 10_000) / 1000) * CARBON_FRACTION;

/**
 * Peluang bara menyeberang di bawah sekat bakar, dibanding merambat biasa.
 * Lin dkk. (2021): sekat bakar menghentikan bara hanya bila gambut di bawahnya
 * cukup basah atau tinggal sangat tipis. Jalur di sini hanya dibersihkan
 * permukaannya, jadi syaratnya kebasahan: di gambut yang sudah melewati ambang
 * rawan (40 cm) bara bisa lewat. Besarnya **ilustratif**.
 */
export const UNDERGROUND_CROSS = 0.5;

/** ISPU kota tanpa asap dari kawasan ini (kategori baik). **Ilustratif.** */
export const ISPU_BASE = 35;

/**
 * Tambahan ISPU kota per petak yang menyala saat angin menuju kota.
 * **Ilustratif**, disetel agar ± 40 petak menyala (± 7 ha) memberi ISPU
 * ± 275, sekelas hari berasap Pontianak yang dicatat acuan Kabut Asap.
 */
export const ISPU_PER_CELL = 6;

/** Batas atas ISPU (Permen LHK P.14/2020 menulis ">300" sampai 500). */
export const ISPU_CAP = 500;

/** Batas "tidak sehat": ISPU di atas 100 (Permen LHK P.14/2020). */
export const UNHEALTHY_ISPU = 100;

/**
 * Tindakan saat asap muncul.
 * - `lapor`: lapor lalu jaga jarak. Selalu benar; bantuan tiba REPORT_DELAY_DAYS kemudian.
 * - `padamkan`: lapor dan padamkan sendiri sampai tanahnya basah. Hanya bisa bila
 *   ada sumber air di dekatnya, apinya masih kecil, dan baranya belum dalam.
 * - `siram`: siram nyala yang terlihat saja, tanpa melapor.
 */
export type Action = "lapor" | "padamkan" | "siram";

/** Sumber air untuk memadamkan sendiri: sumur bor, atau kanal yang airnya ditahan sekat. */
export type WaterSource = { kind: "well" | "canal"; id: number };

/** Mengapa memadamkan sendiri tidak bisa dipilih. */
export type DouseBlock = "tooWide" | "noWater" | "tooDeep";

/** Penilaian keadaan di titik asap pada saat pembaca harus memilih. */
export type Assessment = {
  /** Sumber air terdekat yang terjangkau selang, atau null. */
  water: WaterSource | null;
  /** Petak yang menyala di sekitar titik asap. */
  burningNear: number;
  /** Kedalaman muka air di titik asap (cm). */
  depthCm: number;
  /** null = memadamkan sendiri bisa dan aman. */
  blocked: DouseBlock | null;
};

export type IncidentOrigin = "tetangga" | "puntung" | "sisa" | "bara";

export type Incident = {
  id: number;
  origin: IncidentOrigin;
  /** Id tetangga bila asalnya tetangga. */
  neighborId?: number;
  x: number;
  y: number;
  day: number;
  action?: Action;
  /** Hari bantuan tiba, bila melapor. */
  helpDay?: number;
  /** Penilaian keadaan saat pembaca memilih (diisi oleh respond). */
  assessment?: Assessment;
  /** Insiden asal bila ini bara yang muncul lagi. */
  parentId?: number;
  /**
   * Keturunan bara: 0 = percikan pertama, 1 = bara yang muncul lagi sekali.
   * Pembaca diberi kesempatan memilih ulang satu kali (generasi 1); bara yang
   * muncul sesudahnya merambat sendiri tanpa menghentikan musim.
   */
  generation: number;
};

export type SeasonEvent =
  | { type: "threshold"; day: number }
  | { type: "neighborBurn"; day: number; neighborId: number; ignited: boolean }
  | { type: "neighborCleared"; day: number; neighborId: number }
  | { type: "stub"; day: number; ignited: boolean }
  | { type: "leftover"; day: number; ignited: boolean }
  | { type: "incident"; day: number; incident: Incident }
  | { type: "outcome"; day: number; incident: Incident }
  | { type: "rekindle"; day: number; asked: boolean; incident: Incident; fromIncident: number; distanceM: number }
  | { type: "baraOut"; day: number; incidentId: number }
  | {
      type: "help";
      day: number;
      incidentId: number;
      burnedHa: number;
      deepCells: number;
      /** Pembaca sudah memadamkannya sendiri sebelum petugas tiba. */
      selfDoused: boolean;
      /** Kunjungan kedua: petugas kembali ke bara yang muncul lagi tanpa laporan baru. */
      followUp: boolean;
    }
  | { type: "firebreakHeld"; day: number }
  | { type: "firebreakCrossed"; day: number }
  | { type: "end"; day: number };

/** Hash 32-bit yang tetap untuk satu petak, satu hari, dan satu tujuan. */
function chance(x: number, y: number, day: number, salt: number): number {
  let h = Math.imul(x + 1, 0x9e3779b1) ^ Math.imul(y + 1, 0x85ebca77) ^ Math.imul(day + 1, 0xc2b2ae3d) ^ Math.imul(salt + 1, 0x27d4eb2f);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
  h ^= h >>> 15;
  return (h >>> 0) / 4294967296;
}

const NEIGHBORS4 = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
] as const;

export type SeasonResult = {
  conditions: Conditions;
  plan: Plan;
  burnedHa: number;
  /** Hari udara kota tidak sehat (ISPU > 100) karena asap dari kawasan ini. */
  smokeDays: number;
  /** ISPU kota per hari, 1 Agustus – 31 Oktober. */
  ispu: number[];
  peakIspu: number;
  /** Petak pakis (bekas kebakaran tahun lalu) yang terbakar lagi. */
  burnedPakis: number;
  /** Berapa kali sekat bakar menahan api permukaan, dan berapa kali bara lewat di bawahnya. */
  firebreakHeld: number;
  firebreakCrossed: number;
  carbonT: number;
  /** Petak terbakar per asal kebakaran. */
  burnedByOrigin: Record<IncidentOrigin, number>;
  incidents: Incident[];
  rekindles: number;
  /** Berapa kali pembaca memadamkan sendiri sampai ke dalam. */
  douseSaves: number;
  /** Berapa kali bantuan petugas tiba, dan petak yang baranya masih tersisa sesudahnya. */
  helps: number;
  helpDeepCells: number;
  /** Bara di bawah petak yang disiram yang padam sendiri karena muka air naik lagi. */
  baraOuts: number;
};

/**
 * Satu musim yang berjalan hari demi hari. Saat api baru muncul, musim
 * berhenti (`pending`) sampai pembaca memilih tindakan lewat `respond()`.
 */
export class SeasonSim {
  readonly cond: Conditions;
  readonly plan: Plan;
  /** Jenis lahan tiap petak untuk kondisi ini. */
  readonly lands: Land[];
  /** 1 = petak jalur sekat bakar. */
  readonly breaks: Uint8Array;
  day = SEASON_START_DAY;
  readonly depth = new Float32Array(GRID * GRID);
  readonly fire = new Uint8Array(GRID * GRID);
  /** Insiden pemilik tiap petak yang pernah menyala (-1 = belum). */
  readonly owner = new Int16Array(GRID * GRID).fill(-1);
  /** Hari petak mulai menyala. */
  private readonly timer = new Int16Array(GRID * GRID);
  /** Hari bara di petak tersembunyi (FIRE_HIDDEN) muncul lagi ke permukaan. */
  private readonly surfaceAt = new Int16Array(GRID * GRID);
  /** 1 bila bara tersembunyi di petak ini akan menghentikan musim saat muncul lagi. */
  private readonly askOnRekindle = new Uint8Array(GRID * GRID);
  readonly incidents: Incident[] = [];
  /** Insiden yang menunggu keputusan pembaca, urut kemunculannya. */
  readonly queue: Incident[] = [];
  readonly log: SeasonEvent[] = [];
  private everBurned = new Uint8Array(GRID * GRID);
  private smokeDays = 0;
  private readonly ispu: number[] = [];
  private firebreakHeld = 0;
  private firebreakCrossed = 0;
  private thresholdSeen = false;
  private rekindles = 0;
  private douseSaves = 0;
  private helps = 0;
  private helpDeepCells = 0;
  private baraOuts = 0;
  done = false;

  constructor(cond: Conditions, plan: Plan) {
    this.cond = cond;
    this.plan = plan;
    this.lands = landGrid(cond.burnedBefore);
    this.breaks = firebreakMask(plan);
    waterDepthGrid(cond, plan, this.day, this.depth);
  }

  /** ISPU kota hari ini, dari asap kawasan ini. */
  get cityIspu(): number {
    return this.ispu.length ? this.ispu[this.ispu.length - 1] : ISPU_BASE;
  }

  /** Insiden yang sedang menunggu keputusan, atau null. */
  get pending(): Incident | null {
    return this.queue[0] ?? null;
  }

  /** Maju satu hari. Tidak berbuat apa-apa selama ada keputusan yang tertunda. */
  advance(): SeasonEvent[] {
    if (this.done || this.pending) return [];
    const events: SeasonEvent[] = [];
    this.day++;
    const day = this.day;
    waterDepthGrid(this.cond, this.plan, day, this.depth);

    if (!this.thresholdSeen && day >= FIRE_SEASON_START_DAY && this.anyBurnableBelow(HIGH_DANGER_CM)) {
      this.thresholdSeen = true;
      events.push({ type: "threshold", day });
    }

    // Bantuan tiba dan bara tersembunyi muncul lagi atau padam.
    for (const inc of this.incidents) {
      if (inc.helpDay === day) {
        // Petugas memadamkan semua nyala. Di petak yang muka airnya sudah
        // lebih dalam dari 60 cm (ambang lahan terbakar, Taufik dkk. 2022),
        // bara sudah turun terlalu dalam untuk air yang dibawa: ia tersisa.
        // Kunjungan kedua: bara yang tertinggal muncul lagi dan petugas kembali
        // tanpa menunggu laporan (insiden tanpa pilihan pembaca, lihat
        // resolveHidden). Tempatnya sudah diketahui dan mereka datang dengan
        // perlengkapan untuk gambut dalam, jadi semuanya padam. **Ilustratif.**
        const followUp = inc.action === undefined;
        let deep = 0;
        for (const i of this.cellsOf(inc.id, [FIRE_BURNING, FIRE_HIDDEN])) {
          if (!followUp && this.depth[i] >= BURN_CM) {
            this.hide(i, day, false);
            deep++;
          } else this.fire[i] = FIRE_OUT;
        }
        this.helps++;
        this.helpDeepCells += deep;
        events.push({
          type: "help",
          day,
          incidentId: inc.id,
          burnedHa: this.burnedCellsOf(inc.id) * CELL_HA,
          deepCells: deep,
          selfDoused: inc.action === "padamkan",
          followUp,
        });
      }
    }
    // Petak yang menyala: merambat, padam karena air naik, atau habis.
    // Petak yang tampak padam karena disiram (FIRE_HIDDEN) diperlakukan sama:
    // siraman hanya memadamkan nyala di permukaan, bara di bawahnya tetap
    // merambat di gambut kering dengan laju yang sama dan habis pada waktunya.
    // Bedanya, bara itu merambat tanpa terlihat, dan tidak ada yang melapor.
    const lit: number[] = [];
    for (let i = 0; i < this.fire.length; i++) if (this.fire[i] === FIRE_BURNING || this.fire[i] === FIRE_HIDDEN) lit.push(i);
    const baraOutSeen = new Set<number>();
    for (const i of lit) {
      const x = i % GRID;
      const y = (i / GRID) | 0;
      const hidden = this.fire[i] === FIRE_HIDDEN;
      if (this.depth[i] < HIGH_DANGER_CM) {
        if (hidden) {
          // Bara di bawah petak yang disiram padam sendiri karena muka air naik lagi.
          this.fire[i] = FIRE_OUT;
          this.baraOuts++;
          if (!baraOutSeen.has(this.owner[i])) {
            baraOutSeen.add(this.owner[i]);
            events.push({ type: "baraOut", day, incidentId: this.owner[i] });
          }
        } else this.fire[i] = FIRE_ASH;
        continue;
      }
      for (const [dx, dy] of NEIGHBORS4) {
        const nx = x + dx;
        const ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= GRID || ny >= GRID) continue;
        const j = idx(nx, ny);
        if (this.fire[j] !== FIRE_NONE || this.depth[j] < HIGH_DANGER_CM) continue;
        const wind = windFactor(this.cond.wind, dx, dy);
        if (this.breaks[j]) {
          this.tryCross(i, j, dx, dy, wind, day, events);
          continue;
        }
        const p = SPREAD_MAX * fireLevel(this.depth[j]) * LAND_SPREAD[this.lands[j]] * wind;
        if (chance(nx, ny, day, 1) >= p) continue;
        this.ignite(j, this.owner[i], day);
        // Dari bara tersembunyi, api merambat di bawah tanah dan keluar bersama-sama.
        if (hidden) {
          this.fire[j] = FIRE_HIDDEN;
          this.surfaceAt[j] = this.surfaceAt[i];
          this.askOnRekindle[j] = this.askOnRekindle[i];
        }
      }
      if (day - this.timer[i] >= BURN_DAYS) this.fire[i] = FIRE_ASH;
    }

    // Bara tersembunyi diperiksa sesudah perambatan, supaya bara yang baru
    // muncul belum sempat merambat sebelum pembaca memutuskan.
    this.resolveHidden(day, events);

    // Kejadian tetap: tetangga membakar, sisa pembakaran yang ditinggalkan, puntung.
    for (const n of NEIGHBOR_SITES) {
      if (n.burnDay !== day) continue;
      if (this.plan.neighbors.includes(n.id)) {
        events.push({ type: "neighborCleared", day, neighborId: n.id });
        continue;
      }
      const ignited = this.trySpark(n.x, n.y, day, "tetangga", n.id, events);
      events.splice(events.length - (ignited ? 1 : 0), 0, { type: "neighborBurn", day, neighborId: n.id, ignited });
    }
    if (LEFTOVER.day === day) {
      const ignited = this.trySpark(LEFTOVER.x, LEFTOVER.y, day, "sisa", undefined, events);
      events.splice(events.length - (ignited ? 1 : 0), 0, { type: "leftover", day, ignited });
    }
    if (STUB.day === day) {
      const ignited = this.trySpark(STUB.x, STUB.y, day, "puntung", undefined, events);
      events.splice(events.length - (ignited ? 1 : 0), 0, { type: "stub", day, ignited });
    }

    // Asap ke kota: petak menyala penuh, bara tersembunyi berasap tipis.
    if (day >= FIRE_SEASON_START_DAY) {
      let smoking = 0;
      for (let i = 0; i < this.fire.length; i++) {
        if (this.fire[i] === FIRE_BURNING) smoking += 1;
        else if (this.fire[i] === FIRE_HIDDEN) smoking += 0.3;
      }
      const ispu = Math.min(ISPU_CAP, ISPU_BASE + ISPU_PER_CELL * smoking * SMOKE_TO_CITY[this.cond.wind]);
      this.ispu.push(Math.round(ispu));
      if (ispu > UNHEALTHY_ISPU) this.smokeDays++;
    }

    if (day >= SEASON_END_DAY) {
      this.done = true;
      this.queue.length = 0;
      events.push({ type: "end", day });
    }
    this.log.push(...events);
    return events;
  }

  /** Jawaban pembaca untuk insiden yang tertunda. */
  respond(action: Action): SeasonEvent[] {
    const inc = this.queue.shift();
    if (!inc) return [];
    const assessment = this.assess(inc);
    inc.assessment = assessment;
    // Memadamkan sendiri yang tidak mungkin (tombolnya terkunci di layar)
    // diperlakukan sebagai melapor, supaya model tetap aman dipanggil.
    const act: Action = action === "padamkan" && assessment.blocked ? "lapor" : action;
    inc.action = act;
    const day = this.day;
    const cells = this.cellsOf(inc.id, [FIRE_BURNING]);
    // Melapor dan memadamkan sendiri sama-sama mengabari petugas.
    if (act === "lapor" || act === "padamkan") inc.helpDay = day + REPORT_DELAY_DAYS;
    if (act === "padamkan") {
      for (const i of cells) this.fire[i] = FIRE_OUT;
      this.douseSaves++;
    } else if (act === "siram") {
      // Hanya permukaan yang basah; bara di bawahnya menunggu.
      for (const i of cells) this.hide(i, day, inc.generation < LAST_ASKED_GENERATION);
    }
    const events: SeasonEvent[] = [{ type: "outcome", day, incident: inc }];
    this.log.push(...events);
    return events;
  }

  /** Jalankan sampai akhir musim dengan satu aturan tindakan. Untuk uji dan pratinjau. */
  runToEnd(policy: (inc: Incident, sim: SeasonSim) => Action): SeasonResult {
    let guard = 0;
    while (!this.done && guard++ < 1000) {
      while (this.pending) this.respond(policy(this.pending, this));
      this.advance();
    }
    return this.result();
  }

  result(): SeasonResult {
    const burnedByOrigin: Record<IncidentOrigin, number> = { tetangga: 0, puntung: 0, sisa: 0, bara: 0 };
    let burned = 0;
    for (let i = 0; i < this.everBurned.length; i++) {
      if (!this.everBurned[i]) continue;
      burned++;
      burnedByOrigin[this.rootOrigin(this.owner[i])]++;
    }
    const burnedHa = burned * CELL_HA;
    return {
      conditions: this.cond,
      plan: this.plan,
      burnedHa,
      smokeDays: this.smokeDays,
      ispu: [...this.ispu],
      peakIspu: this.ispu.reduce((a, b) => Math.max(a, b), ISPU_BASE),
      burnedPakis: this.countBurned("pakis"),
      firebreakHeld: this.firebreakHeld,
      firebreakCrossed: this.firebreakCrossed,
      carbonT: burnedHa * CARBON_T_PER_HA,
      burnedByOrigin,
      incidents: this.incidents.map((i) => ({ ...i })),
      rekindles: this.rekindles,
      douseSaves: this.douseSaves,
      helps: this.helps,
      helpDeepCells: this.helpDeepCells,
      baraOuts: this.baraOuts,
    };
  }

  /* ---------------------------------------------------------------- */

  private anyBurnableBelow(cm: number): boolean {
    for (let y = 0; y < GRID; y++)
      for (let x = 0; x < GRID; x++) if (burnable(this.lands[idx(x, y)]) && this.depth[idx(x, y)] >= cm) return true;
    return false;
  }

  /**
   * Api sampai di tepi sekat bakar. Nyala permukaan tertahan karena semaknya
   * sudah dibersihkan; bara di gambut yang kering bisa lewat di bawahnya dan
   * keluar di seberang jalur (Lin dkk., 2021).
   */
  private tryCross(from: number, j: number, dx: number, dy: number, wind: number, day: number, events: SeasonEvent[]) {
    const x = (j % GRID) + dx;
    const y = ((j / GRID) | 0) + dy;
    const jx = j % GRID;
    const jy = (j / GRID) | 0;
    const surfaceP = SPREAD_MAX * fireLevel(this.depth[j]) * LAND_SPREAD.semak * wind;
    const r = chance(jx, jy, day, 3);
    if (r >= surfaceP) return; // api memang belum akan merambat ke sini hari ini
    const beyond = x >= 0 && y >= 0 && x < GRID && y < GRID ? idx(x, y) : -1;
    const canPass =
      beyond >= 0 && this.fire[beyond] === FIRE_NONE && burnable(this.lands[beyond]) && !this.breaks[beyond] && this.depth[beyond] >= HIGH_DANGER_CM;
    if (canPass && r < surfaceP * UNDERGROUND_CROSS) {
      this.ignite(beyond, this.owner[from], day);
      if (this.firebreakCrossed++ === 0) events.push({ type: "firebreakCrossed", day });
      return;
    }
    if (this.firebreakHeld++ === 0) events.push({ type: "firebreakHeld", day });
  }

  private countBurned(land: Land): number {
    let n = 0;
    for (let i = 0; i < this.everBurned.length; i++) if (this.everBurned[i] && this.lands[i] === land) n++;
    return n;
  }

  /** Percikan di (x, y): menyala bila gambutnya sudah melewati ambang rawan. */
  private trySpark(x: number, y: number, day: number, origin: IncidentOrigin, neighborId: number | undefined, events: SeasonEvent[]): boolean {
    const i = idx(x, y);
    if (this.fire[i] !== FIRE_NONE || this.depth[i] < HIGH_DANGER_CM) return false;
    const inc: Incident = { id: this.incidents.length, origin, neighborId, x, y, day, generation: 0 };
    this.incidents.push(inc);
    this.ignite(i, inc.id, day);
    this.queue.push(inc);
    events.push({ type: "incident", day, incident: inc });
    return true;
  }

  /** Padamkan nyala di permukaan; bara di bawahnya muncul lagi sesudah beberapa hari. */
  private hide(i: number, day: number, ask: boolean) {
    this.fire[i] = FIRE_HIDDEN;
    this.surfaceAt[i] = day + REKINDLE_DAYS;
    this.askOnRekindle[i] = ask ? 1 : 0;
  }

  private ignite(i: number, owner: number, day: number) {
    this.fire[i] = FIRE_BURNING;
    this.owner[i] = owner;
    this.timer[i] = day;
    this.everBurned[i] = 1;
  }

  /**
   * Bara tersembunyi yang sampai waktunya muncul lagi ke permukaan. Semua petak
   * tersembunyi milik satu insiden muncul bersama sebagai satu api baru (bara
   * yang muncul lagi), di petak terjauh yang dicapai baranya. Api lama yang
   * masih menyala ikut menjadi milik api baru ini, karena itu api yang sama.
   */
  private resolveHidden(day: number, events: SeasonEvent[]) {
    const groups = new Map<number, number[]>();
    for (let i = 0; i < this.fire.length; i++) {
      if (this.fire[i] !== FIRE_HIDDEN || this.surfaceAt[i] > day) continue;
      const g = groups.get(this.owner[i]);
      if (g) g.push(i);
      else groups.set(this.owner[i], [i]);
    }
    for (const [from, cells] of groups) {
      const parent = this.incidents[from];
      const px = parent?.x ?? cells[0] % GRID;
      const py = parent?.y ?? (cells[0] / GRID) | 0;
      // Tempat asap keluar: petak terjauh dari titik asal (urutan petak menentukan bila sama jauh).
      let at = cells[0];
      let atD = -1;
      for (const i of cells) {
        const d = Math.hypot((i % GRID) - px, ((i / GRID) | 0) - py);
        if (d > atD) {
          at = i;
          atD = d;
        }
      }
      const asked = cells.some((i) => this.askOnRekindle[i] === 1);
      const generation = (parent?.generation ?? 0) + 1;
      const jx = at % GRID;
      const jy = (at / GRID) | 0;
      const inc: Incident = { id: this.incidents.length, origin: "bara", x: jx, y: jy, day, generation, parentId: from };
      this.incidents.push(inc);
      for (const k of this.cellsOf(from, [FIRE_BURNING])) this.owner[k] = inc.id;
      for (const i of cells) {
        // Bara yang keluar lagi menyala baru di gambut yang belum habis.
        this.fire[i] = FIRE_BURNING;
        this.timer[i] = day;
        this.owner[i] = inc.id;
        this.askOnRekindle[i] = 0;
      }
      // Bara yang tertinggal dari api yang sudah dilaporkan: petugas sudah tahu
      // tempatnya, jadi mereka kembali menanganinya tanpa menunggu laporan baru.
      if (parent?.helpDay !== undefined) inc.helpDay = day + REPORT_DELAY_DAYS;
      this.rekindleParent.set(inc.id, from);
      this.rekindles++;
      if (asked) this.queue.push(inc);
      events.push({
        type: "rekindle",
        day,
        asked,
        incident: inc,
        fromIncident: from,
        distanceM: Math.round(Math.hypot(jx - px, jy - py) * CELL_M),
      });
    }
  }

  /** Insiden asal bara yang muncul lagi. */
  private readonly rekindleParent = new Map<number, number>();

  /** Asal mula sebuah insiden, menelusuri bara yang muncul lagi sampai ke percikan pertamanya. */
  rootOrigin(id: number): IncidentOrigin {
    let cur = id;
    for (let n = 0; n < 100 && this.rekindleParent.has(cur); n++) cur = this.rekindleParent.get(cur)!;
    return this.incidents[cur]?.origin ?? "bara";
  }

  /** Id tetangga asal mula insiden, bila ada. */
  rootNeighbor(id: number): number | undefined {
    let cur = id;
    for (let n = 0; n < 100 && this.rekindleParent.has(cur); n++) cur = this.rekindleParent.get(cur)!;
    return this.incidents[cur]?.neighborId;
  }

  private cellsOf(id: number, states: readonly number[]): number[] {
    const out: number[] = [];
    for (let i = 0; i < this.fire.length; i++) if (this.owner[i] === id && states.includes(this.fire[i])) out.push(i);
    return out;
  }

  private burnedCellsOf(id: number): number {
    let n = 0;
    for (let i = 0; i < this.everBurned.length; i++) if (this.everBurned[i] && this.owner[i] === id) n++;
    return n;
  }

  /**
   * Penilaian titik asap: adakah air terdekat, sudah melebarkah apinya, sudah
   * dalamkah baranya. Urutan sebabnya: keselamatan dulu (api melebar), lalu
   * air, lalu kedalaman bara.
   */
  assess(inc: Incident): Assessment {
    const water = waterSourceNear(this.plan, inc.x, inc.y);
    let burningNear = 0;
    for (let dy = -LARGE_FIRE_RADIUS; dy <= LARGE_FIRE_RADIUS; dy++)
      for (let dx = -LARGE_FIRE_RADIUS; dx <= LARGE_FIRE_RADIUS; dx++) {
        const x = inc.x + dx;
        const y = inc.y + dy;
        if (x < 0 || y < 0 || x >= GRID || y >= GRID) continue;
        if (this.fire[idx(x, y)] === FIRE_BURNING) burningNear++;
      }
    const depthCm = this.depth[idx(inc.x, inc.y)];
    // Bara yang muncul lagi dari bawah tanah sudah turun mengikuti gambut yang
    // kering. Bila muka airnya lebih dalam dari 60 cm (ambang lahan terbakar,
    // Taufik dkk. 2022), air selang tidak sampai, sama seperti air yang dibawa
    // petugas. Api yang baru tersulut masih di permukaan, jadi tidak kena aturan ini.
    const deep = inc.origin === "bara" && depthCm >= BURN_CM;
    const blocked: DouseBlock | null = burningNear >= LARGE_FIRE_CELLS ? "tooWide" : !water ? "noWater" : deep ? "tooDeep" : null;
    return { water, burningNear, depthCm, blocked };
  }
}

/** Jalankan satu musim penuh tanpa tampilan. */
/**
 * Sumber air terdekat dari (x, y) yang terjangkau selang (WELL_HOSE_CELLS):
 * sumur bor dalam rencana, atau petak kanal sampai CANAL_WET_CELLS dari sekat.
 * Yang lebih dekat dipilih; sumur didahulukan bila sama dekat.
 */
export function waterSourceNear(plan: Plan, x: number, y: number): WaterSource | null {
  let best: WaterSource | null = null;
  let bestD = Infinity;
  for (const id of plan.wells) {
    const d = Math.hypot(WELL_SITES[id].x - x, WELL_SITES[id].y - y);
    if (d <= WELL_HOSE_CELLS && d < bestD) {
      best = { kind: "well", id };
      bestD = d;
    }
  }
  for (const id of plan.blocks) {
    const s = BLOCK_SITES[id];
    // Titik kanal berair yang paling dekat ke (x, y).
    const cx = Math.max(s.x - CANAL_WET_CELLS, Math.min(s.x + CANAL_WET_CELLS, x));
    const d = Math.hypot(cx - x, CANAL_Y - y);
    if (d <= WELL_HOSE_CELLS && d < bestD) {
      best = { kind: "canal", id };
      bestD = d;
    }
  }
  return best;
}

export function runSeason(cond: Conditions, plan: Plan, policy: (inc: Incident, sim: SeasonSim) => Action): SeasonResult {
  return new SeasonSim(cond, plan).runToEnd(policy);
}
