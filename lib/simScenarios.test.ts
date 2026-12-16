import { describe, expect, it } from "vitest";
import { HIGH_DANGER_CM } from "@/lib/model/fireSeason";
import {
  BUDGET,
  DEFAULT_CONDITIONS,
  EMPTY_PLAN,
  SEASON_START_DAY,
  dayOf,
  meanDepth,
  runSeason,
  waterDepthGrid,
  type Conditions,
  type Plan,
} from "@/lib/model/seasonSim";
import { baseline, bestAction, explain } from "@/lib/seasonReport";
import { RECOMMENDED, SCENARIOS, conditionSummary, dryFromStart, halfDangerDay, nextScenario, scenarioCond, scenarioOf } from "./simScenarios";

const cond = (id: string) => SCENARIOS.find((s) => s.id === id)!.cond;

describe("skenario siap pakai", () => {
  it("Kemarau 2026 sama dengan kondisi bawaan dan disarankan", () => {
    expect(cond("k2026")).toEqual(DEFAULT_CONDITIONS);
    expect(RECOMMENDED).toBe("k2026");
  });

  it("kondisi dikenali sebagai skenario, selain itu buatan pembaca", () => {
    for (const s of SCENARIOS) expect(scenarioOf(s.cond)).toBe(s.id);
    expect(scenarioOf({ ...DEFAULT_CONDITIONS, wind: "tenang" })).toBe("custom");
  });

  it("saran skenario berikutnya naik satu tingkat; dari buatan sendiri ke yang terparah", () => {
    expect(nextScenario(scenarioCond("biasa"))).toBe("k2026");
    expect(nextScenario(scenarioCond("k2026"))).toBe("terparah");
    expect(nextScenario(scenarioCond("terparah"))).toBeNull();
    expect(nextScenario({ ...DEFAULT_CONDITIONS, wind: "baratLaut" })).toBe("terparah");
  });

  it("tanpa persiapan, kesulitan naik dari ringan ke sedang ke berat", () => {
    const r = SCENARIOS.map((s) => baseline(s.cond));
    for (let i = 1; i < r.length; i++) {
      expect(r[i].burnedHa).toBeGreaterThan(r[i - 1].burnedHa);
      // Puncak asap, bukan jumlah hari: lihat catatan di simScenarios.ts.
      expect(Math.max(...r[i].ispu)).toBeGreaterThan(Math.max(...r[i - 1].ispu));
    }
  });

  it("dari semua sebaran jatah, rencana yang menahan api di bawah 1 ha makin sedikit dari ringan ke berat", () => {
    const items: [keyof Plan, number][] = [
      ["blocks", 0], ["blocks", 1], ["blocks", 2], ["wells", 0], ["wells", 1],
      ["wells", 2], ["neighbors", 0], ["neighbors", 1], ["firebreaks", 0], ["firebreaks", 1],
    ];
    const plans: Plan[] = [];
    for (let mask = 0; mask < 1 << items.length; mask++) {
      const on = items.filter((_, i) => (mask >> i) & 1);
      if (on.length !== BUDGET) continue;
      const p = { blocks: [] as number[], wells: [] as number[], neighbors: [] as number[], firebreaks: [] as number[] };
      for (const [k, id] of on) p[k].push(id);
      plans.push(p);
    }
    const good = SCENARIOS.map((s) => plans.filter((p) => runSeason(s.cond, p, bestAction).burnedHa < 1).length);
    expect(good[0]).toBeGreaterThan(good[1]);
    expect(good[1]).toBeGreaterThan(good[2]);
    // Kemarau terparah tetap bisa ditahan dengan rencana yang tepat: pencegahan tidak percuma.
    expect(good[2]).toBeGreaterThan(0);
  }, 120_000);
});

describe("ringkasan kondisi dari model", () => {
  it("angka sama dengan model", () => {
    for (const s of SCENARIOS) {
      const sum = conditionSummary(s.cond);
      expect(sum.startDepthCm).toBe(Math.round(meanDepth(waterDepthGrid(s.cond, EMPTY_PLAN, SEASON_START_DAY))));
      const d = halfDangerDay(s.cond);
      if (d !== null) {
        expect(meanDepth(waterDepthGrid(s.cond, EMPTY_PLAN, d))).toBeGreaterThan(0);
        expect(d).toBeGreaterThanOrEqual(SEASON_START_DAY);
      }
    }
  });

  it("angka yang dilaporkan untuk ketiga skenario", () => {
    const [biasa, k2026, terparah] = SCENARIOS.map((s) => conditionSummary(s.cond));
    expect(biasa).toMatchObject({ startDepthCm: 9, peakDepthCm: 40, halfDangerDay: null, smoke: "partly", pakisHa: 0 });
    expect(k2026).toMatchObject({ startDepthCm: 9, peakDepthCm: 100, halfDangerDay: dayOf(7, 23), smoke: "toCity", pakisHa: 0 });
    expect(terparah).toMatchObject({ startDepthCm: 45, peakDepthCm: 100, halfDangerDay: SEASON_START_DAY, smoke: "toCity" });
    expect(terparah.pakisHa).toBeGreaterThan(0);
    expect(HIGH_DANGER_CM).toBe(40);
  });

  it("setiap pengaturan di Atur sendiri mengubah setidaknya satu baris ringkasan", () => {
    const options: { [K in keyof Conditions]: Conditions[K][] } = {
      year: ["normal", "elnino"],
      canal: ["dangkal", "sedang", "dalam"],
      burnedBefore: [false, true],
      wind: ["tenang", "tenggara", "baratLaut"],
    };
    for (const s of SCENARIOS)
      for (const k of Object.keys(options) as (keyof Conditions)[])
        for (const v of options[k]) {
          if (s.cond[k] === v) continue;
          const next = { ...s.cond, [k]: v } as Conditions;
          expect(conditionSummary(next), `${s.id}: ${k} → ${String(v)}`).not.toEqual(conditionSummary(s.cond));
        }
  });
});

describe("kalimat Hasil: kering sejak Juni", () => {
  it("muncul di Kemarau terparah, tidak di dua skenario lain", () => {
    expect(dryFromStart(cond("terparah"), EMPTY_PLAN)).toBe(true);
    expect(explain(baseline(cond("terparah")))[0]).toBe("dryEarly");
    for (const id of ["biasa", "k2026"]) expect(explain(baseline(cond(id)))).not.toContain("dryEarly");
    // Tetap muncul walau pembaca menyekat kanal: kalimatnya tentang kondisi musim.
    const blocked = runSeason(cond("terparah"), { blocks: [0, 1, 2], wells: [1], neighbors: [], firebreaks: [] }, bestAction);
    expect(explain(blocked)[0]).toBe("dryEarly");
  });
});
