import { describe, expect, it } from "vitest";
import { EMPTY_PLAN, runSeason, type Action } from "@/lib/model/seasonSim";
import { compare, explain } from "./seasonReport";

const always = (a: Action) => () => a;

describe("kalimat penjelas hasil", () => {
  it("api besar dari ladang tetangga disebut lebih dulu", () => {
    const r = runSeason("elnino", EMPTY_PLAN, always("siram"));
    expect(explain(r)[0]).toBe("neighbor");
    expect(explain(r)).toContain("rekindle");
  });

  it("persiapan yang membuat api tak pernah muncul dijelaskan sebagai air yang dijaga", () => {
    const r = runSeason("normal", { blocks: [1], wells: [0], neighbors: [] }, always("siram"));
    expect(explain(r)).toEqual(["water"]);
  });

  it("api kecil yang padam berkat sumur disebut", () => {
    const r = runSeason("elnino", { blocks: [], wells: [1, 2], neighbors: [0, 1] }, always("padamkan"));
    expect(explain(r)).toContain("well");
  });

  it("paling banyak dua kalimat", () => {
    for (const a of ["lapor", "padamkan", "siram"] as const) {
      expect(explain(runSeason("elnino", EMPTY_PLAN, always(a))).length).toBeLessThanOrEqual(2);
    }
  });
});

describe("perbandingan dua percobaan", () => {
  it("keputusan yang sama ditandai sama", () => {
    const a = runSeason("normal", EMPTY_PLAN, always("lapor"));
    expect(compare(a, a).same).toBe(true);
  });

  it("tahun yang berbeda ditandai", () => {
    const a = runSeason("normal", EMPTY_PLAN, always("lapor"));
    const b = runSeason("elnino", EMPTY_PLAN, always("lapor"));
    expect(compare(a, b).yearDiffers).toBe(true);
    expect(compare(a, b).same).toBe(false);
  });

  it("sekat diganti sumur bor tercatat sebagai dua perubahan", () => {
    const a = runSeason("elnino", { blocks: [1], wells: [], neighbors: [0, 1] }, always("siram"));
    const b = runSeason("elnino", { blocks: [], wells: [1], neighbors: [0, 1] }, always("siram"));
    expect(compare(a, b).plan).toEqual([
      { what: "blocks", before: 1, after: 0, moved: false },
      { what: "wells", before: 0, after: 1, moved: false },
    ]);
  });

  it("sekat yang dipindah ke titik lain tercatat sebagai pindah", () => {
    const a = runSeason("normal", { blocks: [0], wells: [], neighbors: [] }, always("siram"));
    const b = runSeason("normal", { blocks: [2], wells: [], neighbors: [] }, always("siram"));
    expect(compare(a, b).plan).toEqual([{ what: "blocks", before: 1, after: 1, moved: true }]);
  });
});

describe("kalimat bara muncul lagi", () => {
  it("tidak dipakai bila pembaca hanya melapor", () => {
    const r = runSeason("elnino", EMPTY_PLAN, always("lapor"));
    expect(r.rekindles).toBeGreaterThan(0);
    expect(explain(r)).not.toContain("rekindle");
  });
});
