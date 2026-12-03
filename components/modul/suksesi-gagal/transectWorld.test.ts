import { describe, expect, it } from "vitest";
import { FIRES, TRANSECT, remainingShare, treesInTransect } from "@/lib/model/succession";
import { FOREST_BAND, UNDERSTORY, coverItems, forestTrees, treeLook, understoryTrees } from "./transectWorld";

const TREES = forestTrees();

describe("transectWorld", () => {
  it("pohon hidup di dalam jalur tepat sama dengan angka sumber untuk tiap jumlah kebakaran", () => {
    const inside = TREES.filter((t) => t.inTransect);
    for (const f of FIRES) {
      expect(inside.filter((t) => treeLook(t, f) === "alive").length).toBe(treesInTransect(f));
    }
    for (const t of inside) {
      expect(t.x).toBeGreaterThanOrEqual(0);
      expect(t.x).toBeLessThanOrEqual(TRANSECT.lengthM);
      expect(Math.abs(t.z)).toBeLessThanOrEqual(TRANSECT.widthM / 2);
    }
  });

  it("hutan latar di luar jalur dan bagian yang selamat mengikuti persentase sumber", () => {
    const around = TREES.filter((t) => !t.inTransect);
    for (const t of around) expect(Math.abs(t.z)).toBeGreaterThanOrEqual(FOREST_BAND.inner);
    for (const f of [1, 2] as const) {
      const share = around.filter((t) => treeLook(t, f) === "alive").length / around.length;
      expect(share).toBeCloseTo(remainingShare(f), 1);
    }
  });

  it("makin sering terbakar, makin sedikit batang mati yang masih berdiri", () => {
    const standing = (f: 1 | 2 | 3) =>
      TREES.filter((t) => t.survives < f && treeLook(t, f) === "snag").length /
      TREES.filter((t) => t.survives < f).length;
    expect(standing(1)).toBeGreaterThan(standing(2));
    expect(standing(2)).toBeGreaterThan(standing(3));
  });

  it("tutupan tanah tetap di tempatnya saat pakis bertambah (yang lama tidak berpindah)", () => {
    const few = coverItems(10, 40, 8, 0.2, 2, 0).filter((c) => c.kind !== "seedling");
    const many = coverItems(10, 40, 8, 0.7, 2, 0).filter((c) => c.kind !== "seedling");
    expect(many.length).toBeGreaterThan(few.length * 2);
    const keys = new Set(many.map((c) => `${c.x},${c.z}`));
    for (const c of few) expect(keys.has(`${c.x},${c.z}`)).toBe(true);
  });

  it("semai muncul sebanding kerapatannya", () => {
    const n = (s: number) => coverItems(0, 60, 8, 0, 0, s).filter((c) => c.kind === "seedling").length;
    expect(n(4.48)).toBeGreaterThan(n(1.29) * 2);
    expect(n(0)).toBe(0);
  });

  it("pohon muda tidak menghalangi lorong jalan dan ikut berkurang sesuai sumber", () => {
    const young = understoryTrees();
    for (const t of young) expect(Math.abs(t.z)).toBeGreaterThanOrEqual(UNDERSTORY.minZ);
    const share = young.filter((t) => t.survives >= 1).length / young.length;
    expect(share).toBeCloseTo(remainingShare(1), 1);
  });
});
