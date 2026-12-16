/**
 * Ringkasan akhir musim untuk layar Hasil: kalimat penjelas yang dipilih dari
 * keadaan akhir, dan perbandingan dengan percobaan sebelumnya.
 *
 * Logikanya murni (tanpa React) supaya bisa diuji. Teksnya ada di
 * config/i18n/{id,en}/simulasi.ts; di sini hanya kunci kalimatnya.
 */

import {
  BLOCK_SITES,
  EMPTY_PLAN,
  FIREBREAK_SITES,
  NEIGHBOR_SITES,
  REKINDLE_DAYS,
  SEASON_END_DAY,
  WELL_SITES,
  runSeason,
  type Action,
  type Conditions,
  type Incident,
  type Plan,
  type SeasonResult,
  type SeasonSim,
  type WaterSource,
} from "@/lib/model/seasonSim";
import { dryFromStart } from "@/lib/simScenarios";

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
  | "dryEarly"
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

  // Kondisi musim ini (tanpa sekat) membuat separuh lahan lewat batas aman sejak
  // awal Juni: kalimat ini didahulukan, karena menjelaskan mengapa pencegahan
  // harus dimulai jauh sebelum kemarau. Dinilai dari kondisi, bukan rencana,
  // supaya tetap muncul walau pembaca sudah menyekat kanal.
  const early = dryFromStart(r.conditions, EMPTY_PLAN);
  if (early) out.push("dryEarly");

  if (tetangga >= DOMINANT_CELLS && tetangga >= puntung) out.push("neighbor");
  // Kalimat "siraman hanya membasahi permukaan" hanya bila pembaca memang
  // memilih menyiram permukaan. Memadamkan sendiri selalu sampai ke dalam,
  // jadi tidak termasuk di sini.
  const doused = asked.some((i) => i.action === "siram");
  if (r.rekindles > 0 && doused) out.push("rekindle");
  if (r.douseSaves > 0) out.push("well");
  if (puntung >= DOMINANT_CELLS && puntung > tetangga) out.push("stub");
  if (r.burnedPakis >= DOMINANT_CELLS && r.conditions.burnedBefore) out.push("pakis");
  if (r.firebreakCrossed > 0) out.push("firebreakCrossed");
  else if (r.firebreakHeld > 0) out.push("firebreakHeld");
  if (r.conditions.wind === "tenggara" && r.smokeDays >= 5) out.push("wind");
  if (r.conditions.canal === "dalam" && r.burnedHa >= 1 && !early) out.push("canal");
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

/* ============================================================================
 *  Pembanding, rekap keputusan, dan saran (layar Hasil)
 * ========================================================================== */

/**
 * Pilihan terbaik di model: memadamkan sendiri (sekaligus melapor) bila bisa,
 * selain itu melapor lalu menjaga jarak.
 */
export function bestAction(inc: Incident, sim: SeasonSim): Action {
  return sim.assess(inc).blocked ? "lapor" : "padamkan";
}

/**
 * Skenario pembanding: kondisi awal yang sama (tahun, kanal, bekas terbakar,
 * angin, dan kejadian tetap seperti tetangga dan puntung), tanpa persiapan,
 * dan setiap asap hanya disiram permukaannya. Model memakai acak hash
 * petak-hari, jadi pembanding ini selalu sama untuk kondisi yang sama.
 */
export function baseline(cond: Conditions): SeasonResult {
  return runSeason(cond, EMPTY_PLAN, () => "siram");
}

/**
 * Hektare seperti yang tampil di layar: bulat bila 10 ha atau lebih, satu
 * angka desimal bila kurang. Satu aturan untuk semua angka luas, supaya
 * pembaca yang mengurangkan sendiri mendapat hasil yang sama dengan layar.
 */
export type ShownHa = { value: number; decimals: 0 | 1 };

export function shownHa(ha: number): ShownHa {
  if (ha === 0) return { value: 0, decimals: 0 };
  return ha < 10 ? { value: Math.round(ha * 10) / 10, decimals: 1 } : { value: Math.round(ha), decimals: 0 };
}

/**
 * Selisih dua luas, dihitung dari angka yang sudah dibulatkan dan tampil.
 * Desimalnya mengikuti angka yang paling teliti: 59 − 6,8 = 52,2, bukan 52.
 */
export function haDifference(from: number, to: number): ShownHa {
  const a = shownHa(from);
  const b = shownHa(to);
  const decimals = Math.max(a.decimals, b.decimals) as 0 | 1;
  return { value: Math.round((a.value - b.value) * 10) / 10, decimals };
}

/** Lebih baik, sama, atau tidak lebih baik daripada pembanding. */
export type Verdict = "better" | "same" | "worse";

/** Selisih luas (ha) yang dianggap sama: kurang dari satu petak. */
const SAME_HA = 0.1;

export function verdict(user: SeasonResult, base: SeasonResult): Verdict {
  // Selisih dari angka yang tampil, supaya penilaian sejalan dengan kalimatnya.
  const dHa = haDifference(base.burnedHa, user.burnedHa).value;
  const dDays = base.smokeDays - user.smokeDays;
  if (Math.abs(dHa) < SAME_HA && dDays === 0) return "same";
  // Lebih baik hanya bila lahan terbakar berkurang dan udara tidak lebih buruk.
  return dHa >= SAME_HA && dDays >= 0 ? "better" : "worse";
}

/**
 * Pembanding kedua: kondisi dan kejadian sama, tanpa persiapan, dan setiap
 * asap dilaporkan. Tanpa sumur dan sekat tidak ada air, jadi memadamkan
 * sendiri tidak pernah bisa; melapor adalah pilihan terbaik yang tersisa.
 * Memisahkan jasa melapor dari jasa persiapan.
 */
export function reportBaseline(cond: Conditions): SeasonResult {
  return runSeason(cond, EMPTY_PLAN, () => "lapor");
}

/**
 * Kalimat penilaian di bawah tiga batang (hanya menyiram, selalu melapor,
 * hasil pembaca). Semua selisih dihitung dari angka yang tampil:
 * reportSaved = menyiram − melapor, prepSaved = melapor − hasil pembaca.
 * - `both`: lebih baik daripada selalu melapor, dan melapor saja sudah menolong;
 * - `prepOnly`: lebih baik daripada selalu melapor, tetapi melapor saja belum menolong;
 * - `notBetter`: lebih baik daripada menyiram, tetapi tidak lebih baik daripada
 *   selalu melapor (persiapan tidak dipuji);
 * - `same` / `worse`: tidak lebih baik daripada hanya menyiram.
 */
export type VersusSummary = {
  kind: "both" | "prepOnly" | "notBetter" | "same" | "worse";
  reportSaved: ShownHa;
  prepSaved: ShownHa;
  /** Pembaca masih menyiram permukaan sekali atau lebih. */
  doused: boolean;
};

export function versusSummary(user: SeasonResult, douse: SeasonResult, report: SeasonResult): VersusSummary {
  const reportSaved = haDifference(douse.burnedHa, report.burnedHa);
  const prepSaved = haDifference(report.burnedHa, user.burnedHa);
  const doused = user.incidents.some((i) => i.action === "siram");
  const vsDouse = verdict(user, douse);
  const kind: VersusSummary["kind"] =
    vsDouse !== "better" ? vsDouse : verdict(user, report) !== "better" ? "notBetter" : reportSaved.value >= SAME_HA ? "both" : "prepOnly";
  return { kind, reportSaved, prepSaved, doused };
}

/** Akibat satu keputusan, dalam kunci kalimat (teksnya di kamus). */
export type RecapEffect =
  | { kind: "out" }
  | { kind: "help"; day: number }
  | { kind: "rekindle"; day: number }
  | { kind: "wetOut" }
  | { kind: "seasonEnd" };

export type RecapRow = {
  day: number;
  incident: Incident;
  action: Action;
  effect: RecapEffect;
  /** ✓ untuk melapor dan memadamkan; ✗ untuk menyiram permukaan saja. */
  good: boolean;
  /** Melapor padahal memadamkan sendiri bisa: sumber air yang ada (keterangan netral). */
  couldDouse: WaterSource | null;
};

/**
 * Rekap keputusan pembaca berurutan waktu. Melapor selalu ✓ (sejalan dengan
 * halaman Panduan); bila memadamkan sebenarnya bisa, sumber airnya dicatat
 * sebagai keterangan, bukan kesalahan.
 */
export function recap(r: SeasonResult): RecapRow[] {
  const rows: RecapRow[] = [];
  for (const inc of r.incidents) {
    if (!inc.action) continue;
    const child = r.incidents.find((c) => c.parentId === inc.id);
    let effect: RecapEffect;
    if (inc.action === "padamkan") effect = { kind: "out" };
    else if (inc.action === "lapor") effect = { kind: "help", day: inc.helpDay ?? inc.day };
    else if (child) effect = { kind: "rekindle", day: child.day };
    else effect = inc.day + REKINDLE_DAYS > SEASON_END_DAY ? { kind: "seasonEnd" } : { kind: "wetOut" };
    const a = inc.assessment;
    rows.push({
      day: inc.day,
      incident: inc,
      action: inc.action,
      effect,
      good: inc.action !== "siram",
      couldDouse: inc.action === "lapor" && a && !a.blocked ? a.water : null,
    });
  }
  return rows.sort((p, q) => p.day - q.day || p.incident.id - q.incident.id);
}

/** Satu tempat dalam rencana. */
export type PlanItem = { what: keyof Plan; id: number };

const SITE_COUNT: Record<keyof Plan, number> = {
  blocks: BLOCK_SITES.length,
  wells: WELL_SITES.length,
  neighbors: NEIGHBOR_SITES.length,
  firebreaks: FIREBREAK_SITES.length,
};
const KINDS: readonly (keyof Plan)[] = ["blocks", "wells", "neighbors", "firebreaks"];

export type Advice =
  | { kind: "swap"; remove: PlanItem; add: PlanItem; fromHa: number; toHa: number; fromDays: number; toDays: number; enables: Incident | null }
  | { kind: "douse" }
  | { kind: "keep" };

/** Luas terkecil (ha) yang layak disarankan: lebih dari satu petak. */
const ADVICE_MIN_HA = 0.2;

/**
 * Saran yang paling berpengaruh, dihitung dengan model dan kondisi yang sama.
 *
 * Setiap rencana yang berbeda satu tempat dari rencana pembaca (satu tempat
 * dilepas, satu tempat lain dipasang; jatahnya tetap) dijalankan dengan
 * pilihan terbaik saat asap muncul. Rencana pembaca juga dijalankan dengan
 * pilihan terbaik, supaya bedanya hanya karena letak persiapan. Bila tidak ada
 * penukaran yang mengurangi lahan terbakar lebih dari satu petak, saran
 * beralih ke tindakan: memadamkan sampai ke dalam (bila pembaca menyiram
 * permukaan) atau mempertahankan rencananya.
 *
 * Hasilnya tetap untuk masukan yang sama; layar Hasil menghitungnya sekali
 * saat musim selesai lalu menyimpannya.
 */
export function advise(r: SeasonResult): Advice {
  const { conditions: cond, plan } = r;
  const mine = runSeason(cond, plan, bestAction);
  let best: Extract<Advice, { kind: "swap" }> | null = null;
  for (const rk of KINDS)
    for (const rid of plan[rk])
      for (const ak of KINDS)
        for (let aid = 0; aid < SITE_COUNT[ak]; aid++) {
          if (plan[ak].includes(aid)) continue;
          const next: Plan = { ...plan, [rk]: plan[rk].filter((v) => v !== rid) };
          next[ak] = [...next[ak], aid];
          const alt = runSeason(cond, next, bestAction);
          const gain = mine.burnedHa - alt.burnedHa;
          const bestGain = best ? best.fromHa - best.toHa : ADVICE_MIN_HA;
          if (gain > bestGain || (best && gain === bestGain && alt.smokeDays < best.toDays)) {
            best = {
              kind: "swap",
              remove: { what: rk, id: rid },
              add: { what: ak, id: aid },
              fromHa: mine.burnedHa,
              toHa: alt.burnedHa,
              fromDays: mine.smokeDays,
              toDays: alt.smokeDays,
              enables: null,
            };
            // Kejadian yang dengan rencana baru bisa dipadamkan sendiri,
            // padahal di rencana pembaca tidak ada air di dekatnya.
            best.enables =
              alt.incidents.find(
                (a) => a.action === "padamkan" && mine.incidents.some((m) => m.day === a.day && m.x === a.x && m.y === a.y && m.assessment?.blocked === "noWater"),
              ) ?? null;
          }
        }
  if (best) return best;
  return r.incidents.some((i) => i.action === "siram") ? { kind: "douse" } : { kind: "keep" };
}
