import { describe, expect, it } from "vitest";
import { DEFAULT_CONDITIONS, EMPTY_PLAN, runSeason, waterSourceNear, type Action, type Conditions, type Plan } from "@/lib/model/seasonSim";
import { advise, baseline, bestAction, compare, explain, haDifference, recap, reportBaseline, shownHa, verdict, versusSummary } from "./seasonReport";

const always = (a: Action) => () => a;
const C = (year: Conditions["year"], more: Partial<Conditions> = {}): Conditions => ({ ...DEFAULT_CONDITIONS, wind: "tenang", year, ...more });

describe("kalimat penjelas hasil", () => {
  it("api besar dari ladang tetangga disebut lebih dulu", () => {
    const r = runSeason(C("elnino"), EMPTY_PLAN, always("siram"));
    expect(explain(r)[0]).toBe("neighbor");
    expect(explain(r)).toContain("rekindle");
  });

  it("persiapan yang membuat api tak pernah muncul dijelaskan sebagai air yang dijaga", () => {
    // Kanal dangkal di tahun biasa: sisa pembakaran di ujung kanal pun tidak menemukan gambut kering.
    const r = runSeason(C("normal", { canal: "dangkal" }), { blocks: [1], wells: [0], neighbors: [], firebreaks: [] }, always("siram"));
    expect(r.incidents).toHaveLength(0);
    expect(explain(r)).toEqual(["water"]);
  });

  it("api kecil yang padam berkat sumur disebut", () => {
    const r = runSeason(C("elnino"), { blocks: [], wells: [1, 2], neighbors: [0, 1], firebreaks: [] }, always("padamkan"));
    expect(explain(r)).toContain("well");
  });

  it("api kecil yang dilaporkan dan padam habis oleh petugas punya kalimat sendiri", () => {
    // Kanal sedang: di kanal dalam, sisa pembakaran di ujung kanal sudah terlalu dalam untuk petugas.
    const r = runSeason({ year: "normal", canal: "sedang", burnedBefore: false, wind: "tenang" }, { blocks: [0, 1, 2], wells: [], neighbors: [0], firebreaks: [] }, always("lapor"));
    expect(r.burnedHa).toBeLessThan(1);
    expect(r.helpDeepCells).toBe(0);
    expect(explain(r)).toEqual(["reportSmall"]);
  });

  it("bara yang padam sendiri karena muka air naik dijelaskan", () => {
    // Sisa pembakaran di ujung kanal dipadamkan dengan air kanal bersekat (sekat dekat hutan);
    // api lain hanya disiram, dan baranya padam sendiri karena muka air naik.
    const r = runSeason(
      { year: "normal", canal: "dalam", burnedBefore: false, wind: "tenang" },
      { blocks: [1, 2], wells: [2], neighbors: [0], firebreaks: [] },
      (inc) => (inc.origin === "sisa" ? "padamkan" : "siram"),
    );
    expect(r.rekindles).toBe(0);
    expect(r.baraOuts).toBeGreaterThan(0);
    expect(explain(r)).toContain("douseWet");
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

describe("pembanding tanpa persiapan", () => {
  const cond = DEFAULT_CONDITIONS;
  const prepared: Plan = { blocks: [0, 1, 2], wells: [0], neighbors: [], firebreaks: [] };

  it("sama dengan menjalankan model tanpa rencana dan hanya menyiram permukaan", () => {
    expect(baseline(cond)).toEqual(runSeason(cond, EMPTY_PLAN, always("siram")));
  });

  it("pembaca yang juga tidak bersiap dan hanya menyiram mendapat hasil yang sama, bukan pujian", () => {
    expect(verdict(runSeason(cond, EMPTY_PLAN, always("siram")), baseline(cond))).toBe("same");
  });

  it("persiapan dan pilihan terbaik lebih baik daripada pembanding", () => {
    expect(verdict(runSeason(cond, prepared, bestAction), baseline(cond))).toBe("better");
  });
});

describe("rekap keputusan", () => {
  it("urut waktu; melapor selalu ✓, menyiram permukaan ✗ dengan akibat bara muncul lagi", () => {
    const r = runSeason(C("elnino"), EMPTY_PLAN, (inc) => (inc.generation === 0 ? "siram" : "lapor"));
    const rows = recap(r);
    expect(rows.length).toBeGreaterThan(1);
    for (let i = 1; i < rows.length; i++) expect(rows[i].day).toBeGreaterThanOrEqual(rows[i - 1].day);
    for (const row of rows) {
      expect(row.good).toBe(row.action !== "siram");
      if (row.action === "lapor") expect(row.effect.kind).toBe("help");
    }
    expect(rows.some((row) => row.action === "siram" && row.effect.kind === "rekindle")).toBe(true);
  });

  it("melapor padahal ada air di dekatnya tetap ✓, dengan sumber airnya sebagai keterangan", () => {
    const r = runSeason(DEFAULT_CONDITIONS, { blocks: [0, 1, 2], wells: [0], neighbors: [], firebreaks: [] }, always("lapor"));
    const rows = recap(r).filter((x) => x.couldDouse);
    expect(rows.length).toBeGreaterThan(0);
    for (const row of rows) {
      expect(row.good).toBe(true);
      // Keterangannya sumber air terdekat dari model: sumur bor, atau kanal bersekat.
      expect(row.couldDouse).toEqual(waterSourceNear(r.plan, row.incident.x, row.incident.y));
    }
    expect(rows.some((row) => row.couldDouse?.kind === "well")).toBe(true);
  });

  it("memadamkan sendiri tercatat ✓ dengan akibat bara padam", () => {
    const r = runSeason(DEFAULT_CONDITIONS, { blocks: [0, 1, 2], wells: [0], neighbors: [], firebreaks: [] }, bestAction);
    expect(recap(r).find((x) => x.action === "padamkan")?.effect.kind).toBe("out");
  });
});

describe("saran paling berpengaruh", () => {
  const plan: Plan = { blocks: [0, 1, 2], wells: [0], neighbors: [], firebreaks: [] };

  it("menukar satu tempat yang paling mengurangi lahan terbakar, dengan model dan kondisi yang sama", () => {
    const r = runSeason(DEFAULT_CONDITIONS, plan, bestAction);
    const a = advise(r);
    expect(a.kind).toBe("swap");
    if (a.kind !== "swap") return;
    expect(a.toHa).toBeLessThan(a.fromHa);
    // Hasilnya dapat diulang: angka saran sama dengan menjalankan rencana barunya.
    const next: Plan = { ...plan, [a.remove.what]: plan[a.remove.what].filter((v) => v !== a.remove.id) };
    next[a.add.what] = [...next[a.add.what], a.add.id];
    expect(runSeason(DEFAULT_CONDITIONS, next, bestAction).burnedHa).toBe(a.toHa);
    expect(advise(r)).toEqual(a);
  });

  it("saran menyebut kejadian yang jadi bisa dipadamkan sendiri: sumur dekat jalan untuk puntung 20 September", () => {
    const a = advise(runSeason(DEFAULT_CONDITIONS, plan, bestAction));
    expect(a.kind).toBe("swap");
    if (a.kind !== "swap") return;
    expect(a.add).toEqual({ what: "wells", id: 1 });
    expect(a.enables?.origin).toBe("puntung");
    expect(a.enables?.action).toBe("padamkan");
  });

  it("tahun biasa yang sudah aman: tidak ada penukaran yang perlu disarankan", () => {
    const r = runSeason(C("normal"), { blocks: [1], wells: [1], neighbors: [0, 1], firebreaks: [] }, bestAction);
    expect(advise(r).kind).toBe("keep");
  });
});

describe("angka luas yang tampil", () => {
  it("bulat bila 10 ha atau lebih, satu desimal bila kurang", () => {
    expect(shownHa(59.37)).toEqual({ value: 59, decimals: 0 });
    expect(shownHa(6.7708)).toEqual({ value: 6.8, decimals: 1 });
    expect(shownHa(0)).toEqual({ value: 0, decimals: 0 });
    // Desimal nol tidak ditulis.
    expect(shownHa(3.98)).toEqual({ value: 4, decimals: 0 });
  });

  it("selisih dihitung dari angka yang tampil: 59,4 − 11,6 tampil 59 − 12 = 47, bukan 48", () => {
    expect(haDifference(59.37, 11.6)).toEqual({ value: 47, decimals: 0 });
  });

  it("desimal selisih hanya bila tidak nol: 59 − 6,8 = 52,2, tetapi 68 − 4 = 64", () => {
    expect(haDifference(59.37, 6.7708)).toEqual({ value: 52.2, decimals: 1 });
    // 68 − 4,0 tampil 68 − 4 = 64, bukan 64,0.
    expect(haDifference(68.1, 3.98)).toEqual({ value: 64, decimals: 0 });
    expect(haDifference(3.98, 1.39)).toEqual({ value: 2.6, decimals: 1 });
  });

  it("untuk setiap hasil model, selisih yang tampil sama dengan pengurangan angka yang tampil", () => {
    const cond = DEFAULT_CONDITIONS;
    const base = baseline(cond);
    const plans: Plan[] = [EMPTY_PLAN, { blocks: [0, 1, 2], wells: [0], neighbors: [], firebreaks: [] }, { blocks: [], wells: [], neighbors: [0, 1], firebreaks: [0, 1] }];
    for (const p of plans)
      for (const a of ["lapor", "siram"] as const) {
        const r = runSeason(cond, p, always(a));
        const d = haDifference(base.burnedHa, r.burnedHa);
        expect(d.value).toBeCloseTo(shownHa(base.burnedHa).value - shownHa(r.burnedHa).value, 6);
        // Hari udara tidak sehat sudah bilangan bulat, jadi selisihnya pasti cocok.
        expect(Number.isInteger(base.smokeDays - r.smokeDays)).toBe(true);
      }
  });
});

describe("pembanding kedua: tanpa persiapan, selalu melapor", () => {
  const K2026: Conditions = { year: "elnino", canal: "sedang", burnedBefore: false, wind: "tenggara" };
  const PLAN: Plan = { blocks: [0], wells: [1], neighbors: [0, 1], firebreaks: [] };
  const douse = baseline(K2026);
  const report = reportBaseline(K2026);
  const seq = (acts: Action[]) => {
    let i = 0;
    return () => acts[i++] ?? "lapor";
  };

  it("hanya melapor, tanpa persiapan, dan lebih sedikit terbakar daripada hanya menyiram", () => {
    expect(report.plan).toEqual(EMPTY_PLAN);
    expect(report.incidents.filter((i) => i.action).every((i) => i.action === "lapor")).toBe(true);
    expect(report.burnedHa).toBeLessThan(douse.burnedHa);
  });

  it("contoh uji di peramban: melapor saja X ha, persiapan dan pilihan Y ha lagi, dan X + Y cocok dengan angka yang tampil", () => {
    const mine = runSeason(K2026, PLAN, seq(["siram", "lapor", "padamkan"]));
    const s = versusSummary(mine, douse, report);
    expect(s.kind).toBe("both");
    expect(s.doused).toBe(true);
    expect(s.reportSaved).toEqual(haDifference(douse.burnedHa, report.burnedHa));
    expect(s.prepSaved).toEqual(haDifference(report.burnedHa, mine.burnedHa));
    // Pembaca yang mengurangkan sendiri dari angka di layar mendapat angka yang sama.
    const shown = (ha: number) => shownHa(ha).value;
    expect(s.reportSaved.value).toBeCloseTo(shown(douse.burnedHa) - shown(report.burnedHa), 5);
    expect(s.prepSaved.value).toBeCloseTo(shown(report.burnedHa) - shown(mine.burnedHa), 5);
  });

  it("pilihan terbaik dengan persiapan: dua pelajaran, tanpa catatan menyiram", () => {
    const s = versusSummary(runSeason(K2026, PLAN, bestAction), douse, report);
    expect(s.kind).toBe("both");
    expect(s.doused).toBe(false);
    expect(s.prepSaved.value).toBeGreaterThan(0);
  });

  it("sama dengan selalu melapor: persiapan tidak dipuji", () => {
    expect(versusSummary(runSeason(K2026, EMPTY_PLAN, always("lapor")), douse, report).kind).toBe("notBetter");
  });

  it("lebih buruk daripada selalu melapor walau persiapan ada: persiapan tidak dipuji", () => {
    // Persiapan jauh dari api, dan setiap asap hanya disiram.
    const mine = runSeason(K2026, { blocks: [], wells: [2], neighbors: [], firebreaks: [0, 1] }, always("siram"));
    expect(mine.burnedHa).toBeGreaterThan(report.burnedHa);
    expect(["notBetter", "same", "worse"]).toContain(versusSummary(mine, douse, report).kind);
  });

  it("tidak lebih baik daripada hanya menyiram: kalimat lama (sama / belum lebih baik)", () => {
    expect(versusSummary(douse, douse, report).kind).toBe("same");
  });
});
