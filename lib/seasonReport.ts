/**
 * Ringkasan akhir musim untuk layar Hasil: kalimat penjelas yang dipilih dari
 * keadaan akhir, dan perbandingan dengan percobaan sebelumnya.
 *
 * Logikanya murni (tanpa React) supaya bisa diuji. Teksnya ada di
 * config/i18n/{id,en}/simulasi.ts; di sini hanya kunci kalimatnya.
 */

import type { Action, Conditions, Incident, Plan, SeasonResult } from "@/lib/model/seasonSim";

export type ExplainKey =
  | "calm"
  | "water"
  | "neighbor"
  | "rekindle"
  | "well"
  | "report"
  | "reportSmall"
  | "douseWet"
  | "stub"
  | "pakis"
  | "canal"
  | "wind"
  | "firebreakHeld"
  | "firebreakCrossed";

/** Petak terbakar paling sedikit agar satu asal dianggap "api paling besar" (± 0,5 ha). */
const DOMINANT_CELLS = 3;

/**
 * Satu sampai tiga kalimat yang paling menjelaskan hasil musim ini, urut dari
 * yang paling berpengaruh. Pembaca diberi alasan, bukan sekadar angka
 * (acuan-simulasi §1 tujuan 1–2).
 */
export function explain(r: SeasonResult): ExplainKey[] {
  const out: ExplainKey[] = [];
  const { tetangga, puntung } = r.burnedByOrigin;
  const asked = r.incidents.filter((i) => i.action);
  const prepared = r.plan.blocks.length + r.plan.wells.length > 0;

  if (tetangga >= DOMINANT_CELLS && tetangga >= puntung) out.push("neighbor");
  // Kalimat "siraman hanya membasahi permukaan" hanya bila pembaca memang
  // menyiram; bara yang tersisa sesudah bantuan petugas dijelaskan kalimat lapor.
  const doused = asked.some((i) => i.action === "siram" || (i.action === "padamkan" && !i.wellHit));
  if (r.rekindles > 0 && doused) out.push("rekindle");
  if (r.wellSaves > 0) out.push("well");
  if (puntung >= DOMINANT_CELLS && puntung > tetangga) out.push("stub");
  if (r.burnedPakis >= DOMINANT_CELLS && r.conditions.burnedBefore) out.push("pakis");
  if (r.firebreakCrossed > 0) out.push("firebreakCrossed");
  else if (r.firebreakHeld > 0) out.push("firebreakHeld");
  if (r.conditions.wind === "tenggara" && r.smokeDays >= 5) out.push("wind");
  if (r.conditions.canal === "dalam" && r.burnedHa >= 1) out.push("canal");
  if (asked.length > 0 && asked.every((i) => i.action === "lapor") && r.burnedHa >= 1) out.push("report");
  // Api kecil yang dilaporkan: bantuan tiba selagi api kecil dan gambut di
  // titiknya belum lewat 60 cm, jadi semua nyala padam tanpa sisa bara.
  if (asked.length > 0 && asked.every((i) => i.action === "lapor") && r.burnedHa < 1 && r.helps > 0 && r.helpDeepCells === 0) out.push("reportSmall");
  // Api kecil yang disiram: bara di bawahnya padam sendiri karena muka air naik.
  if (doused && r.rekindles === 0 && r.baraOuts > 0 && r.burnedHa < 1) out.push("douseWet");
  if (r.burnedHa < 1 && prepared && r.incidents.length === 0) out.push("water");
  if (r.incidents.length === 0 && !out.includes("water")) out.push("calm");
  return out.slice(0, 3);
}

/** Tindakan yang dipilih pembaca, urut kejadiannya. */
export function actionsOf(incidents: readonly Incident[]): Action[] {
  return incidents.filter((i) => i.action).map((i) => i.action as Action);
}

export type PlanDiff = { what: "blocks" | "wells" | "neighbors" | "firebreaks"; before: number; after: number; moved: boolean };

export type Comparison = {
  /** Perubahan rencana per jenis tindakan (yang sama tidak dicantumkan). */
  plan: PlanDiff[];
  /** Apakah tindakan saat api muncul berbeda. */
  actionsDiffer: boolean;
  /** Kondisi awal yang berbeda (tahun, kanal, bekas terbakar, angin). */
  conditions: (keyof Conditions)[];
  /** Tidak ada satu pun keputusan yang berubah. */
  same: boolean;
};

const sameSet = (a: readonly number[], b: readonly number[]) => a.length === b.length && a.every((v) => b.includes(v));

/** Bandingkan percobaan ini dengan yang sebelumnya. */
export function compare(prev: SeasonResult, cur: SeasonResult): Comparison {
  const plan: PlanDiff[] = [];
  for (const what of ["blocks", "wells", "neighbors", "firebreaks"] as const) {
    const a = prev.plan[what];
    const b = cur.plan[what];
    if (sameSet(a, b)) continue;
    plan.push({ what, before: a.length, after: b.length, moved: a.length === b.length });
  }
  const pa = actionsOf(prev.incidents);
  const ca = actionsOf(cur.incidents);
  const actionsDiffer = pa.length !== ca.length || pa.some((a, i) => a !== ca[i]);
  const conditions = (Object.keys(cur.conditions) as (keyof Conditions)[]).filter((k) => prev.conditions[k] !== cur.conditions[k]);
  return { plan, actionsDiffer, conditions, same: plan.length === 0 && !actionsDiffer && conditions.length === 0 };
}

/** Apakah dua rencana sama persis (dipakai untuk menandai percobaan yang tidak diubah). */
export function samePlan(a: Plan, b: Plan): boolean {
  return sameSet(a.blocks, b.blocks) && sameSet(a.wells, b.wells) && sameSet(a.neighbors, b.neighbors) && sameSet(a.firebreaks, b.firebreaks);
}
