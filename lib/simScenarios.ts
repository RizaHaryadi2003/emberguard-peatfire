/**
 * Skenario siap pakai dan ringkasan kondisi untuk tahap Kondisi simulasi.
 *
 * Tiga musim kemarau siap pakai, urut dari yang paling ringan. Urutan
 * kesulitannya diperiksa dengan model (lihat simScenarios.test.ts): tanpa
 * persiapan, lahan terbakar dan puncak asap di kota bertambah dari kartu ke
 * kartu. Jumlah hari udara tidak sehat tidak ikut diurutkan: di Kemarau
 * terparah api memuncak lebih awal lalu kehabisan lahan kering, sehingga
 * harinya bisa lebih sedikit daripada Kemarau 2026 walau asapnya lebih pekat.
 *
 * Ringkasan kondisi dihitung dari model (lib/model/seasonSim.ts) untuk
 * pilihan yang sedang aktif, tanpa persiapan apa pun. Tidak ada angka yang
 * dikarang di sini.
 */

import { HIGH_DANGER_CM } from "@/lib/model/fireSeason";
import {
  CELL_HA,
  EMPTY_PLAN,
  GRID,
  SEASON_END_DAY,
  SEASON_START_DAY,
  SMOKE_TO_CITY,
  burnable,
  landGrid,
  meanDepth,
  waterDepthGrid,
  type Conditions,
  type Plan,
} from "@/lib/model/seasonSim";

export type ScenarioId = "biasa" | "k2026" | "terparah";

export type Difficulty = "ringan" | "sedang" | "berat";

export type Scenario = { id: ScenarioId; difficulty: Difficulty; cond: Conditions };

/** Tiga skenario, urut dari yang paling ringan. Kemarau 2026 = kondisi bawaan. */
export const SCENARIOS: readonly Scenario[] = [
  { id: "biasa", difficulty: "ringan", cond: { year: "normal", canal: "sedang", burnedBefore: false, wind: "tenang" } },
  { id: "k2026", difficulty: "sedang", cond: { year: "elnino", canal: "sedang", burnedBefore: false, wind: "tenggara" } },
  { id: "terparah", difficulty: "berat", cond: { year: "elnino", canal: "dalam", burnedBefore: true, wind: "tenggara" } },
];

/** Skenario yang disarankan untuk pengguna baru (terpilih otomatis). */
export const RECOMMENDED: ScenarioId = "k2026";

const sameCond = (a: Conditions, b: Conditions) =>
  a.year === b.year && a.canal === b.canal && a.burnedBefore === b.burnedBefore && a.wind === b.wind;

/** Skenario yang cocok dengan kondisi ini, atau "custom" bila buatan pembaca. */
export function scenarioOf(cond: Conditions): ScenarioId | "custom" {
  return SCENARIOS.find((s) => sameCond(s.cond, cond))?.id ?? "custom";
}

/**
 * Skenario yang disarankan berikutnya saat letak persiapan sudah tepat: satu
 * tingkat lebih berat. Dari kondisi buatan pembaca, Kemarau terparah. Dari
 * Kemarau terparah tidak ada lagi (null).
 */
export function nextScenario(cond: Conditions): ScenarioId | null {
  const current = scenarioOf(cond);
  if (current === "custom") return "terparah";
  const i = SCENARIOS.findIndex((s) => s.id === current);
  return SCENARIOS[i + 1]?.id ?? null;
}

/** Kondisi awal satu skenario. */
export function scenarioCond(id: ScenarioId): Conditions {
  return SCENARIOS.find((s) => s.id === id)!.cond;
}

/**
 * Hari pertama dalam musim (1 Juni – 31 Oktober) ketika separuh atau lebih
 * lahan yang bisa terbakar memiliki muka air di bawah batas aman 40 cm.
 * `null` bila hal itu tidak terjadi sepanjang musim.
 */
export function halfDangerDay(cond: Conditions, plan: Plan = EMPTY_PLAN): number | null {
  const lands = landGrid(cond.burnedBefore);
  const depth = new Float32Array(GRID * GRID);
  for (let d = SEASON_START_DAY; d <= SEASON_END_DAY; d++) {
    waterDepthGrid(cond, plan, d, depth);
    let all = 0;
    let dry = 0;
    for (let i = 0; i < GRID * GRID; i++) {
      if (!burnable(lands[i])) continue;
      all++;
      if (depth[i] >= HIGH_DANGER_CM) dry++;
    }
    if (dry * 2 >= all) return d;
  }
  return null;
}

/** Ke mana asap kebakaran terbawa, menurut bagian asap yang sampai ke kota di model. */
export type SmokeReach = "toCity" | "partly" | "away";

export function smokeReach(cond: Conditions): SmokeReach {
  const share = SMOKE_TO_CITY[cond.wind];
  return share >= 0.75 ? "toCity" : share >= 0.25 ? "partly" : "away";
}

export type ConditionSummary = {
  /** Muka air rata-rata lahan pada 1 Juni (cm di bawah permukaan). */
  startDepthCm: number;
  /** Muka air rata-rata terdalam sepanjang musim (cm), yaitu puncak kemarau. */
  peakDepthCm: number;
  /** Hari separuh lahan mulai rawan, atau null bila tidak pernah. */
  halfDangerDay: number | null;
  smoke: SmokeReach;
  /** Luas pakis di bekas kebakaran tahun lalu (ha); 0 bila tidak ada. */
  pakisHa: number;
};

/** Ringkasan kondisi untuk pilihan ini, tanpa persiapan. */
export function conditionSummary(cond: Conditions): ConditionSummary {
  const lands = landGrid(cond.burnedBefore);
  const pakis = lands.filter((l) => l === "pakis").length;
  const depth = new Float32Array(GRID * GRID);
  let peak = 0;
  for (let d = SEASON_START_DAY; d <= SEASON_END_DAY; d++) peak = Math.max(peak, meanDepth(waterDepthGrid(cond, EMPTY_PLAN, d, depth)));
  return {
    startDepthCm: Math.round(meanDepth(waterDepthGrid(cond, EMPTY_PLAN, SEASON_START_DAY))),
    peakDepthCm: Math.round(peak),
    halfDangerDay: halfDangerDay(cond),
    smoke: smokeReach(cond),
    pakisHa: pakis * CELL_HA,
  };
}

/**
 * Apakah separuh lahan sudah rawan sejak awal musim (pekan pertama Juni)
 * dengan rencana ini. Dipakai Hasil untuk menjelaskan bahwa pencegahan harus
 * dimulai jauh sebelum kemarau.
 */
export function dryFromStart(cond: Conditions, plan: Plan): boolean {
  const d = halfDangerDay(cond, plan);
  return d !== null && d < SEASON_START_DAY + 7;
}
