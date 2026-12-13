import { describe, expect, it } from "vitest";
import { NATURAL_WATER_DEPTH_M, WATER_LIMIT_M } from "./drainage";
import {
  CANAL_DEPTH_M,
  EMBERS,
  HOTSPOTS_UNRESTORED,
  MAP_HALF_WIDTH_M,
  WEIR_EFFECTIVE_YEARS,
  WEIR_FAILED_YEARS,
  WEIR_REACH_M,
  WEIR_SLOTS_M,
  WELL_SLOTS,
  atRisk,
  compareHotspots,
  drainedDepth,
  embersQuenched,
  hotspotPositions,
  restoredHotspots,
  waterDepthAtPoint,
  weirCondition,
  weirsOverlap,
  wetShare,
} from "./rewet";

describe("muka air tanpa sekat (kalibrasi Modul Kanal)", () => {
  it("paling dalam di tepi kanal, lalu mendangkal menjauhinya", () => {
    expect(drainedDepth(0)).toBeCloseTo(CANAL_DEPTH_M, 5);
    expect(drainedDepth(300)).toBeLessThan(drainedDepth(100));
  });

  it("lahan rawan menjangkau lebih jauh dari satu sekat, sehingga batas sekat terlihat", () => {
    expect(atRisk(drainedDepth(WEIR_REACH_M + 50))).toBe(true);
    expect(atRisk(drainedDepth(MAP_HALF_WIDTH_M))).toBe(true);
  });
});

describe("sekat kanal", () => {
  it("sekat utuh mengembalikan muka air alami di dalam jangkauannya saja", () => {
    const w = [1000];
    expect(waterDepthAtPoint(1000, 0, w, 1)).toBeCloseTo(NATURAL_WATER_DEPTH_M, 5);
    expect(waterDepthAtPoint(1000 + WEIR_REACH_M - 1, 0, w, 1)).toBeCloseTo(NATURAL_WATER_DEPTH_M, 5);
    expect(atRisk(waterDepthAtPoint(1000 + WEIR_REACH_M + 50, 0, w, 1))).toBe(true);
    expect(atRisk(waterDepthAtPoint(1000, WEIR_REACH_M + 50, w, 1))).toBe(true);
  });

  it("menambah sekat menambah lahan basah", () => {
    expect(wetShare([], 1)).toBe(0);
    expect(wetShare([600], 1)).toBeGreaterThan(0);
    expect(wetShare([600, 1000], 1)).toBeGreaterThan(wetShare([600], 1));
  });

  it("dua sekat bertetangga bertumpuk, dua sekat berjauhan tidak", () => {
    expect(weirsOverlap([WEIR_SLOTS_M[0], WEIR_SLOTS_M[1]])).toBe(true);
    expect(weirsOverlap([WEIR_SLOTS_M[0], WEIR_SLOTS_M[2]])).toBe(false);
    expect(weirsOverlap([WEIR_SLOTS_M[1]])).toBe(false);
  });

  it("sekat yang dibiarkan utuh selama tahun pertamanya, lalu jebol", () => {
    expect(weirCondition(0, false)).toBe(1);
    expect(weirCondition(WEIR_EFFECTIVE_YEARS, false)).toBe(1);
    expect(weirCondition(2, false)).toBeGreaterThan(0);
    expect(weirCondition(2, false)).toBeLessThan(1);
    expect(weirCondition(WEIR_FAILED_YEARS, false)).toBe(0);
  });

  it("sekat yang dirawat tetap menahan air", () => {
    expect(weirCondition(WEIR_FAILED_YEARS, true)).toBe(1);
  });

  it("sekat yang retak kehilangan lahan basah di tepi kanal lebih dulu", () => {
    const w = [1000];
    const half = 0.5;
    expect(atRisk(waterDepthAtPoint(1000, 0, w, half))).toBe(true);
    expect(waterDepthAtPoint(1000, 0, w, half)).toBeLessThan(drainedDepth(0));
    expect(wetShare(w, half)).toBeLessThan(wetShare(w, 1));
    expect(wetShare(w, 0)).toBe(0);
  });
});

describe("sumur bor", () => {
  it("bara berada di lahan rawan, di luar jangkauan sekat mana pun", () => {
    for (const e of EMBERS) {
      expect(atRisk(waterDepthAtPoint(e.x, e.y, WEIR_SLOTS_M, 1)), `${e.x},${e.y}`).toBe(true);
    }
  });

  it("tiap tempat sumur menjangkau satu bara, tidak pernah semuanya", () => {
    for (const w of WELL_SLOTS) {
      const q = embersQuenched(w);
      expect(q.length).toBe(1);
      expect(q.length).toBeLessThan(EMBERS.length);
    }
    expect(new Set(WELL_SLOTS.map((w) => embersQuenched(w)[0])).size).toBe(EMBERS.length);
  });
});

describe("lahan dipulihkan dan tidak", () => {
  it("titik panas berkurang 22%, tetapi tidak menjadi nol", () => {
    const r = restoredHotspots(HOTSPOTS_UNRESTORED);
    expect(r).toBe(39);
    expect(r).toBeGreaterThan(0);
    expect(1 - r / HOTSPOTS_UNRESTORED).toBeCloseTo(0.22, 2);
  });

  it("letak titik panas tetap dari kunjungan ke kunjungan", () => {
    expect(hotspotPositions(5)).toEqual(hotspotPositions(5));
    for (const p of hotspotPositions(HOTSPOTS_UNRESTORED)) {
      expect(p.x).toBeGreaterThanOrEqual(0);
      expect(p.x).toBeLessThan(1);
    }
  });

  it("lahan pulihan selalu mendapat 22% titik lebih sedikit, di bagian yang tetap rawan", () => {
    for (const weirs of [[600, 1000], [...WEIR_SLOTS_M]]) {
      const { unrestored, restored } = compareHotspots(weirs);
      expect(unrestored.length).toBe(HOTSPOTS_UNRESTORED);
      expect(restored.length).toBe(restoredHotspots(HOTSPOTS_UNRESTORED));
      for (const h of restored) expect(atRisk(waterDepthAtPoint(h.x, h.y, weirs, 1))).toBe(true);
    }
  });

  it("sekat yang dibiarkan mengering bertahap, mulai dari tepi kanal", () => {
    const weirs = [600, 1000];
    const shares = [1, 1.5, 2, 2.5].map((y) => wetShare(weirs, weirCondition(y, false)));
    for (let i = 1; i < shares.length; i++) expect(shares[i]).toBeLessThan(shares[i - 1]);
    expect(shares[2]).toBeGreaterThan(0);
    // Sekat setengah rusak: di tepi kanal sudah rawan, jauh dari kanal masih basah.
    expect(atRisk(waterDepthAtPoint(600, 10, weirs, 0.5))).toBe(true);
    expect(atRisk(waterDepthAtPoint(600, 350, weirs, 0.5))).toBe(false);
  });

  it("batas 40 cm sama dengan Modul Kanal", () => {
    expect(WATER_LIMIT_M).toBe(0.4);
  });
});
