import { describe, expect, it } from "vitest";
import { DEFAULT_CONDITIONS, EMPTY_PLAN, runSeason, type Action, type Conditions } from "@/lib/model/seasonSim";
import { compare, explain } from "./seasonReport";

const always = (a: Action) => () => a;
const C = (year: Conditions["year"], more: Partial<Conditions> = {}): Conditions => ({ ...DEFAULT_CONDITIONS, wind: "tenang", year, ...more });

describe("kalimat penjelas hasil", () => {
  it("api besar dari ladang tetangga disebut lebih dulu", () => {
    const r = runSeason(C("elnino"), EMPTY_PLAN, always("siram"));
    expect(explain(r)[0]).toBe("neighbor");
    expect(explain(r)).toContain("rekindle");
  });

  it("persiapan yang membuat api tak pernah muncul dijelaskan sebagai air yang dijaga", () => {
    const r = runSeason(C("normal"), { blocks: [1], wells: [0], neighbors: [], firebreaks: [] }, always("siram"));
    expect(explain(r)).toEqual(["water"]);
  });

  it("api kecil yang padam berkat sumur disebut", () => {
    const r = runSeason(C("elnino"), { blocks: [], wells: [1, 2], neighbors: [0, 1], firebreaks: [] }, always("padamkan"));
    expect(explain(r)).toContain("well");
  });

  it("api kecil yang dilaporkan dan padam habis oleh petugas punya kalimat sendiri", () => {
    const r = runSeason({ year: "normal", canal: "dalam", burnedBefore: false, wind: "tenang" }, { blocks: [0, 1, 2], wells: [], neighbors: [0], firebreaks: [] }, always("lapor"));
    expect(r.burnedHa).toBeLessThan(1);
    expect(r.helpDeepCells).toBe(0);
    expect(explain(r)).toEqual(["reportSmall"]);
  });

  it("bara yang padam sendiri karena muka air naik dijelaskan", () => {
    const r = runSeason({ year: "normal", canal: "dalam", burnedBefore: false, wind: "tenang" }, { blocks: [0, 1], wells: [2], neighbors: [0], firebreaks: [] }, always("siram"));
    expect(r.rekindles).toBe(0);
    expect(r.baraOuts).toBeGreaterThan(0);
    expect(explain(r)).toEqual(["douseWet"]);
  });

  it("paling banyak tiga kalimat", () => {
    for (const a of ["lapor", "padamkan", "siram"] as const) {
      expect(explain(runSeason(C("elnino"), EMPTY_PLAN, always(a))).length).toBeLessThanOrEqual(3);
    }
  });
});

describe("perbandingan dua percobaan", () => {
  it("keputusan yang sama ditandai sama", () => {
    const a = runSeason(C("normal"), EMPTY_PLAN, always("lapor"));
    expect(compare(a, a).same).toBe(true);
  });

  it("tahun yang berbeda ditandai", () => {
    const a = runSeason(C("normal"), EMPTY_PLAN, always("lapor"));
    const b = runSeason(C("elnino"), EMPTY_PLAN, always("lapor"));
    expect(compare(a, b).conditions).toEqual(["year"]);
    expect(compare(a, b).same).toBe(false);
  });

  it("sekat diganti sumur bor tercatat sebagai dua perubahan", () => {
    const a = runSeason(C("elnino"), { blocks: [1], wells: [], neighbors: [0, 1], firebreaks: [] }, always("siram"));
    const b = runSeason(C("elnino"), { blocks: [], wells: [1], neighbors: [0, 1], firebreaks: [] }, always("siram"));
    expect(compare(a, b).plan).toEqual([
      { what: "blocks", before: 1, after: 0, moved: false },
      { what: "wells", before: 0, after: 1, moved: false },
    ]);
  });

  it("sekat yang dipindah ke titik lain tercatat sebagai pindah", () => {
    const a = runSeason(C("normal"), { blocks: [0], wells: [], neighbors: [], firebreaks: [] }, always("siram"));
    const b = runSeason(C("normal"), { blocks: [2], wells: [], neighbors: [], firebreaks: [] }, always("siram"));
    expect(compare(a, b).plan).toEqual([{ what: "blocks", before: 1, after: 1, moved: true }]);
  });
});

describe("kalimat bara muncul lagi", () => {
  it("tidak dipakai bila pembaca hanya melapor", () => {
    const r = runSeason(C("elnino"), EMPTY_PLAN, always("lapor"));
    expect(r.rekindles).toBeGreaterThan(0);
    expect(explain(r)).not.toContain("rekindle");
  });
});
