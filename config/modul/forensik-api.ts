/**
 * ============================================================================
 *  DATA MODUL 06 — FORENSIK API
 * ============================================================================
 *  Setiap angka berasal dari docs/md/acuan-modul/acuan-modul-forensik-api.md:
 *    Lin dkk. (2024)    — satu bara kecil menyulut gambut kering (babak 01)
 *    Usup dkk. (2004)   — pembukaan lahan dengan api penyulut utama
 *    Cattau dkk. (2016) — titik sulut di lahan terbuka, api yang lolos
 *    InfoPublik (2026)  — kebakaran lahan Pontianak Agustus 2026 (hook)
 *    Perwa Pontianak 55/2018 jo. 114/2021 — larangan membakar lahan
 *  Angka dari model (jarak, hari) dibaca langsung dari lib/model/ignition.ts
 *  supaya teks dan gambar tidak pernah berselisih.
 *
 *  Teks layar (Indonesia dan Inggris) ada di kamus config/i18n/<bahasa>/modul/
 *  forensik-api.ts; berkas ini menyimpan angka, pemilih kalimat, dan aturan
 *  tuntunan.
 * ============================================================================
 */

import { guideLevel as sharedGuideLevel, type GuideRule } from "@/lib/guide";
import {
  BURNS,
  CASE_IGNITION,
  ESCAPED_DAYS,
  IGNITION_DENSITY,
  STAYED_DAYS,
  kmFromVillage,
  landAt,
  spreadFire,
  type Land,
  type SparkResult,
  type Wetness,
  type Wind,
} from "@/lib/model/ignition";

/** Jalannya kebakaran kasus babak 02 (tetap, berbenih). */
export const CASE_FIRE = spreadFire();

/** Jarak titik sulut kasus dari kampung terdekat (km). */
export const CASE_KM = Math.round(kmFromVillage(CASE_IGNITION.x, CASE_IGNITION.y));

/** Hari pertama api kasus masuk ke hutan. */
export const CASE_FOREST_DAY = Math.min(
  ...CASE_FIRE.filter((d) => landAt(d.x, d.y) === "hutan").map((d) => d.day),
);

/** Hari terakhir kasus, tempat babak 02 dimulai (lahan sudah hangus). */
export const CASE_LAST_DAY = Math.max(...CASE_FIRE.map((d) => d.day));

/** Berapa kali lebih lama api yang lolos menyala (Cattau dkk., 2016, Tabel 4). */
export const ESCAPE_TIMES = Math.round(ESCAPED_DAYS / STAYED_DAYS);

/** Berapa kali lebih sering lahan terbuka tersulut daripada hutan, per km². */
export const OPEN_VS_FOREST = Math.round(IGNITION_DENSITY.terbuka / IGNITION_DENSITY.hutan);

/** Api pembersih lahan ke berapa yang lolos (1 = pertama). */
export const ESCAPED_BURN_NO = BURNS.findIndex((b) => b.escaped) + 1;

/* ============================================================================
 *  LABEL PANEL KENDALI DAN KOLOM KANAN
 * ========================================================================== */

/** Pilihan tebakan babak 02, berurutan seperti di layar. */
export const GUESS_OPTIONS: readonly Exclude<Land, "sungai">[] = ["hutan", "kebun", "kampung", "terbuka"];

/** Kalimat penjelasan hasil bara; teksnya di kamus (spark). */
export type SparkKey = "wet" | "dampLit" | "dampOut" | "dryWindy" | "dryCalm";

/**
 * Pilih kalimat yang menjelaskan hasil bara yang baru dijatuhkan. Dipilih
 * menurut keadaan, bukan menurut babak, supaya tiap percobaan langsung
 * diberi alasannya.
 */
export function sparkKey(wetness: Wetness, wind: Wind, result: SparkResult): SparkKey {
  if (wetness === "basah") return "wet";
  if (wetness === "lembap") return result === "menyala" ? "dampLit" : "dampOut";
  return wind === "berangin" ? "dryWindy" : "dryCalm";
}

/** Bagian peta yang bisa diklik pembaca (jenis lahan, ditambah kanal). */
export type InspectPart = Land | "kanal";

/* ============================================================================
 *  TUNTUNAN LANGKAH DEMI LANGKAH
 * ============================================================================
 *  Sama seperti modul lain: tiap arahan menunjuk satu bagian layar dan
 *  menunggu aksi pembaca (`done`) atau waktu bacanya habis.
 * ========================================================================== */

/** Bagian layar yang bisa ditunjuk arahan (atribut `data-guide`). */
export type GuideTarget =
  | "wetness"
  | "wind"
  | "drop"
  | "table"
  | "guess"
  | "rewind"
  | "map"
  | "share"
  | "burn"
  | "tally"
  | "why"
  | "next";

/** Keadaan yang dibaca untuk memutuskan apakah satu arahan sudah dikerjakan. */
export type GuideState = {
  /** Pasangan (keadaan gambut, angin) yang sudah dicoba, misalnya "kering-tenang". */
  tried: ReadonlySet<string>;
  guessed: boolean;
  /** Hari terkecil yang pernah dicapai saat memutar waktu mundur. */
  minDay: number;
  burnsLit: number;
  inspected: boolean;
};

export type GuideStep = GuideRule<GuideState> & { target: GuideTarget };

const triedWetness = (s: GuideState, w: Wetness) => [...s.tried].some((k) => k.startsWith(`${w}-`));

/** Letak dan syarat tiap arahan; teksnya di kamus (guide), urutannya sama. */
export const FORENSIK_GUIDE_RULES: readonly (readonly GuideStep[])[] = [
  [
    { target: "drop", done: (s) => triedWetness(s, "basah") },
    { target: "wetness", done: (s) => triedWetness(s, "kering") },
    { target: "wetness", done: (s) => triedWetness(s, "lembap") },
    { target: "wind", done: (s) => s.tried.has("lembap-berangin") },
    { target: "table" },
    { target: "why" },
    { target: "next" },
  ],
  [
    { target: "map" },
    { target: "guess", done: (s) => s.guessed },
    { target: "rewind", done: (s) => s.minDay <= Math.floor(CASE_LAST_DAY / 2) },
    { target: "rewind", done: (s) => s.minDay === 0 },
    { target: "share" },
    { target: "map", done: (s) => s.inspected },
    { target: "next" },
  ],
  [
    { target: "burn", done: (s) => s.burnsLit >= 1 },
    { target: "tally", done: (s) => s.burnsLit >= ESCAPED_BURN_NO - 1 },
    { target: "burn", done: (s) => s.burnsLit >= ESCAPED_BURN_NO },
    { target: "map" },
    { target: "burn", done: (s) => s.burnsLit >= BURNS.length },
    { target: "why" },
    { target: "next" },
  ],
];

/**
 * Arahan ke berapa (0 = pertama) tiap kartu kolom kanan mulai tampil, per
 * babak. Kartu muncul tepat saat arahan yang menunjuknya tiba, seperti
 * modul lain, supaya pembaca tidak disuguhi semuanya sekaligus.
 *   babak 01: catatan percobaan, penjelasan
 *   babak 02: hari dan luas terbakar, porsi titik sulut, ajakan klik peta
 *   babak 03: hitungan api, penjelasan
 */
export const FLOOR_FROM = [
  { table: 1, why: 2 },
  { readout: 0, share: 4, invite: 5 },
  { tally: 1, why: 5 },
] as const;

/**
 * Arahan yang sedang aktif. Syarat selesai dibaca dari nilai terjauh yang
 * pernah dicapai, jadi memutar waktu maju lagi tidak menarik arahan kembali.
 */
export function guideLevel(act: number, s: GuideState, acked: number): number {
  return sharedGuideLevel(FORENSIK_GUIDE_RULES[act], s, acked);
}
