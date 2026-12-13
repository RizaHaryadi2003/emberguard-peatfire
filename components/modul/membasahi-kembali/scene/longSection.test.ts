import { describe, expect, it } from "vitest";
import { WEIR_REACH_M, waterDepthAtPoint } from "@/lib/model/rewet";
import { REACH_SOFTEN_M, drawnWaterDepth, wetness, writeField, xOfMeters, BLOCK_LENGTH } from "./longSection";

describe("penampang memanjang", () => {
  it("sama dengan model rewet.ts di luar pita peralihan tepi sekat", () => {
    const weirs = [600, 1000];
    for (const c of [1, 0.5, 0]) {
      for (const [x, y] of [[600, 0], [800, 100], [1600, 0], [100, 300], [1800, 550]]) {
        const d = Math.min(...weirs.map((w) => Math.abs(Math.hypot(x - w, y) - WEIR_REACH_M)));
        if (d < REACH_SOFTEN_M) continue;
        expect(drawnWaterDepth(x, y, weirs, c)).toBeCloseTo(waterDepthAtPoint(x, y, weirs, c), 6);
      }
    }
  });

  it("garis muka air turun perlahan menjauhi sekat, tidak berupa anak tangga", () => {
    const at = (x: number) => drawnWaterDepth(x, 0, [1000], 1);
    const near = at(1000 + WEIR_REACH_M - REACH_SOFTEN_M);
    const edge = at(1000 + WEIR_REACH_M);
    const far = at(1000 + WEIR_REACH_M + REACH_SOFTEN_M);
    expect(near).toBeLessThan(edge);
    expect(edge).toBeLessThan(far);
  });

  it("tekstur keadaan menandai muka air lebih dalam dari 40 cm", () => {
    const data = new Uint8Array(4 * 4);
    writeField(data, (u) => (u < 0.5 ? 0.1 : 1.5));
    expect(data[2]).toBe(0);
    expect(data[14]).toBe(255);
    expect(data[13]).toBeGreaterThan(data[1]);
  });

  it("permukaan basah di atas batas, kering di bawahnya; kanal 2 km memenuhi bongkahan", () => {
    expect(wetness(0.1)).toBeGreaterThan(0.95);
    expect(wetness(1)).toBeLessThan(0.05);
    expect(xOfMeters(0)).toBeCloseTo(-BLOCK_LENGTH / 2);
    expect(xOfMeters(2000)).toBeCloseTo(BLOCK_LENGTH / 2);
  });
});

describe("sekat di penampang", async () => {
  const { missingPlanks, PLANKS } = await import("./Weirs");
  it("sekat utuh lengkap, retak kehilangan bilah, jebol tinggal dua bilah", () => {
    expect(missingPlanks(1)).toBe(0);
    expect(missingPlanks(0.75)).toBeGreaterThan(0);
    expect(PLANKS - missingPlanks(0)).toBe(2);
    expect(missingPlanks(0.25)).toBeGreaterThanOrEqual(missingPlanks(0.75));
  });
});
