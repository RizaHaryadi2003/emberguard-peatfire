import { describe, expect, it } from "vitest";
import {
  BLOCK_SITES,
  BUDGET,
  CANAL_Y,
  CARBON_T_PER_HA,
  DEFAULT_CONDITIONS,
  EMPTY_PLAN,
  FIREBREAK_SITES,
  GRID,
  NEIGHBOR_SITES,
  LEFTOVER,
  STUB,
  SeasonSim,
  WELL_SITES,
  burnable,
  idx,
  landAt,
  planCost,
  previewDay,
  runSeason,
  waterDepthGrid,
  windFactor,
  waterSourceNear,
  LARGE_FIRE_CELLS,
  type Action,
  type Conditions,
  type Incident,
  type Plan,
  type SeasonEvent,
} from "./seasonSim";

const always = (a: Action) => () => a;
/** Kondisi uji: angin tenang dan kanal sedang, kecuali disebut lain. */
const C = (year: Conditions["year"], more: Partial<Conditions> = {}): Conditions => ({ ...DEFAULT_CONDITIONS, wind: "tenang", year, ...more });

describe("kawasan dan tempat pilihan", () => {
  it("sekat berada di kanal, sumur dan ladang tetangga di lahan yang bisa terbakar", () => {
    for (const s of BLOCK_SITES) expect(landAt(s.x, s.y)).toBe("kanal");
    for (const s of WELL_SITES) expect(burnable(landAt(s.x, s.y))).toBe(true);
    for (const s of NEIGHBOR_SITES) expect(burnable(landAt(s.x, s.y))).toBe(true);
    expect(burnable(landAt(STUB.x, STUB.y))).toBe(true);
    expect(burnable(landAt(LEFTOVER.x, LEFTOVER.y))).toBe(true);
  });

  it("jatah 4 lebih sedikit daripada 10 tempat yang tersedia", () => {
    expect(BUDGET).toBe(4);
    expect(BLOCK_SITES.length + WELL_SITES.length + NEIGHBOR_SITES.length + FIREBREAK_SITES.length).toBe(10);
    expect(planCost({ blocks: [0, 1], wells: [2], neighbors: [0], firebreaks: [] })).toBe(4);
  });

  it("karbon per hektare = 8,3 kg/m² × 0,55", () => {
    expect(CARBON_T_PER_HA).toBeCloseTo(45.65, 2);
  });
});

describe("muka air", () => {
  const day = previewDay("normal");

  it("petak di dekat kanal lebih kering daripada yang jauh", () => {
    const d = waterDepthGrid(C("normal"), EMPTY_PLAN, day);
    expect(d[idx(12, CANAL_Y - 1)]).toBeGreaterThan(d[idx(12, CANAL_Y - 9)]);
  });

  it("sekat menaikkan air di dekatnya, tidak di ujung kanal yang lain", () => {
    const open = waterDepthGrid(C("normal"), EMPTY_PLAN, day);
    const blocked = waterDepthGrid(C("normal"), { ...EMPTY_PLAN, blocks: [0] }, day);
    expect(blocked[idx(6, CANAL_Y - 1)]).toBeLessThan(open[idx(6, CANAL_Y - 1)]);
    expect(blocked[idx(20, CANAL_Y - 1)]).toBe(open[idx(20, CANAL_Y - 1)]);
  });

  it("sumur bor membasahi petak di sekitarnya", () => {
    const w = WELL_SITES[1];
    const open = waterDepthGrid(C("elnino"), EMPTY_PLAN, previewDay("elnino"));
    const well = waterDepthGrid(C("elnino"), { ...EMPTY_PLAN, wells: [1] }, previewDay("elnino"));
    expect(well[idx(w.x, w.y)]).toBeLessThan(open[idx(w.x, w.y)]);
  });

  it("tahun El Niño jauh lebih kering di puncaknya", () => {
    const n = waterDepthGrid(C("normal"), EMPTY_PLAN, previewDay("normal"));
    const e = waterDepthGrid(C("elnino"), EMPTY_PLAN, previewDay("elnino"));
    let rawanN = 0;
    let rawanE = 0;
    for (let y = 0; y < GRID; y++)
      for (let x = 0; x < GRID; x++) {
        if (!burnable(landAt(x, y))) continue;
        if (n[idx(x, y)] >= 40) rawanN++;
        if (e[idx(x, y)] >= 40) rawanE++;
      }
    expect(rawanE).toBeGreaterThan(rawanN);
  });
});

describe("musim", () => {
  it("hasilnya sama persis untuk masukan yang sama", () => {
    const plan: Plan = { blocks: [1], wells: [0], neighbors: [1], firebreaks: [] };
    expect(runSeason(C("elnino"), plan, always("siram"))).toEqual(runSeason(C("elnino"), plan, always("siram")));
  });

  it("tahun biasa tanpa persiapan: api kecil dari ladang tetangga di dekat kanal", () => {
    const r = runSeason(C("normal"), EMPTY_PLAN, always("siram"));
    expect(r.burnedHa).toBeGreaterThan(0);
    expect(r.burnedByOrigin.tetangga).toBeGreaterThan(0);
  });

  it("tahun biasa: mengajak tetangga atau menyekat di dekatnya mencegah api itu", () => {
    // Api dari ladang tetangga yang dicegah; sisa pembakaran di ujung kanal tetap terjadi.
    expect(runSeason(C("normal"), { ...EMPTY_PLAN, neighbors: [0], firebreaks: [] }, always("siram")).burnedByOrigin.tetangga).toBe(0);
    expect(runSeason(C("normal"), { ...EMPTY_PLAN, blocks: [1] }, always("siram")).burnedByOrigin.tetangga).toBe(0);
  });

  it("tahun El Niño tanpa persiapan membakar jauh lebih luas daripada tahun biasa", () => {
    const n = runSeason(C("normal"), EMPTY_PLAN, always("siram"));
    const e = runSeason(C("elnino"), EMPTY_PLAN, always("siram"));
    expect(e.burnedHa).toBeGreaterThan(n.burnedHa * 10);
  });

  it("padamkan dengan sumur bor di dekatnya: api padam sampai ke dalam", () => {
    const r = runSeason(C("elnino"), { blocks: [], wells: [1, 2], neighbors: [0, 1], firebreaks: [] }, always("padamkan"));
    expect(r.douseSaves).toBeGreaterThan(0);
    // Api yang dipadamkan sendiri tidak muncul lagi. (Sisa pembakaran di ujung kanal tidak
    // punya air di rencana ini, jadi pilihannya menjadi melapor; baranya boleh muncul lagi.)
    const doused = new Set(r.incidents.filter((i) => i.action === "padamkan").map((i) => i.id));
    expect(doused.size).toBeGreaterThan(0);
    expect(r.incidents.some((i) => i.parentId !== undefined && doused.has(i.parentId))).toBe(false);
  });

  it("siram di gambut kering: bara muncul lagi, dan pembaca hanya ditanya ulang sekali", () => {
    const sim = new SeasonSim(C("elnino"), { blocks: [], wells: [], neighbors: [1], firebreaks: [] });
    sim.runToEnd(always("siram"));
    const asked = sim.log.filter((e) => e.type === "rekindle" && e.asked);
    expect(sim.result().rekindles).toBeGreaterThan(0);
    for (const e of asked) if (e.type === "rekindle") expect(e.incident.generation).toBe(1);
  });

  it("lapor di tahun El Niño: bantuan datang, tetapi bara yang sudah dalam tersisa", () => {
    const sim = new SeasonSim(C("elnino"), EMPTY_PLAN);
    sim.runToEnd(always("lapor"));
    const help = sim.log.filter((e) => e.type === "help");
    expect(help.length).toBeGreaterThan(0);
    expect(help.some((e) => e.type === "help" && e.deepCells > 0)).toBe(true);
  });

  it("mencegah sebelum kemarau mengalahkan tindakan apa pun sesudah api menyala", () => {
    const prepared = runSeason(C("elnino"), { blocks: [], wells: [1, 2], neighbors: [0, 1], firebreaks: [] }, always("padamkan"));
    // Melapor setiap kali menahan api jauh lebih baik daripada menyiram, tetapi
    // tetap kalah dari persiapan; menyiram saja kalah lebih dari sepuluh kali lipat.
    for (const a of ["lapor", "padamkan"] as const) {
      expect(prepared.burnedHa).toBeLessThan(runSeason(C("elnino"), EMPTY_PLAN, always(a)).burnedHa);
    }
    expect(prepared.burnedHa).toBeLessThan(runSeason(C("elnino"), EMPTY_PLAN, always("siram")).burnedHa / 10);
  });

  it("musim berhenti saat api muncul dan berjalan lagi sesudah dijawab", () => {
    const sim = new SeasonSim(C("normal"), EMPTY_PLAN);
    while (!sim.pending && !sim.done) sim.advance();
    expect(sim.pending).not.toBeNull();
    const day = sim.day;
    expect(sim.advance()).toEqual([]);
    expect(sim.day).toBe(day);
    sim.respond("lapor");
    sim.advance();
    expect(sim.day).toBe(day + 1);
  });
});

describe("kondisi awal", () => {
  const el = (more: Partial<Conditions>) => runSeason(C("elnino", more), EMPTY_PLAN, always("siram"));

  it("kanal yang lebih dalam mengeringkan lebih lebar dan membakar lebih luas", () => {
    const d = (canal: Conditions["canal"]) => waterDepthGrid(C("normal", { canal }), EMPTY_PLAN, previewDay("normal"));
    const i = idx(12, CANAL_Y - 5);
    expect(d("dalam")[i]).toBeGreaterThan(d("sedang")[i]);
    expect(d("sedang")[i]).toBeGreaterThan(d("dangkal")[i]);
    expect(el({ canal: "dalam" }).burnedHa).toBeGreaterThan(el({ canal: "dangkal" }).burnedHa);
  });

  it("lahan bekas terbakar berganti pakis dan terbakar lagi lebih luas", () => {
    expect(landAt(16, 4, true)).toBe("pakis");
    expect(landAt(16, 4, false)).not.toBe("pakis");
    const r = el({ burnedBefore: true });
    expect(r.burnedPakis).toBeGreaterThan(0);
    expect(r.burnedHa).toBeGreaterThan(el({}).burnedHa);
  });

  it("angin searah mempercepat bara, angin berlawanan hampir tidak (Christensen dkk., 2021)", () => {
    expect(windFactor("tenggara", -1, 0)).toBeGreaterThan(windFactor("tenggara", 1, 0));
    expect(windFactor("tenang", -1, 0)).toBe(1);
    expect(windFactor("tenggara", -Math.SQRT1_2, -Math.SQRT1_2)).toBeCloseTo(2.01, 2);
  });

  it("angin tenggara membawa asap ke kota; angin barat laut menjauhkannya", () => {
    const toCity = el({ wind: "tenggara" });
    const away = el({ wind: "baratLaut" });
    expect(toCity.smokeDays).toBeGreaterThan(away.smokeDays);
    expect(toCity.peakIspu).toBeGreaterThan(away.peakIspu);
    expect(toCity.ispu.length).toBe(92);
  });
});

describe("sekat bakar", () => {
  it("menahan api permukaan, tetapi bara di gambut kering lewat di bawahnya", () => {
    const r = runSeason(C("elnino", { wind: "tenggara" }), { ...EMPTY_PLAN, firebreaks: [0, 1] }, always("siram"));
    expect(r.firebreakHeld).toBeGreaterThan(0);
    expect(r.firebreakCrossed).toBeGreaterThan(0);
  });

  it("jalurnya tidak ikut terbakar", () => {
    const sim = new SeasonSim(C("elnino", { wind: "tenggara" }), { ...EMPTY_PLAN, firebreaks: [0] });
    sim.runToEnd(always("siram"));
    for (const [x, y] of FIREBREAK_SITES[0].cells) expect(sim.fire[idx(x, y)]).toBe(0);
  });
});

describe("memadamkan sendiri bergantung pada keadaan", () => {
  /** Jalankan sampai kejadian pertama yang menunggu keputusan. */
  const firstPending = (sim: SeasonSim) => {
    while (!sim.pending && !sim.done) sim.advance();
    return sim.pending!;
  };
  /** Pilihan terbaik di model: padamkan bila bisa, selain itu lapor. */
  const best = (inc: Parameters<SeasonSim["assess"]>[0], sim: SeasonSim): Action => (sim.assess(inc).blocked ? "lapor" : "padamkan");

  it("sumber air: sumur dalam jangkauan selang, kanal hanya di dekat sekatnya", () => {
    expect(waterSourceNear(EMPTY_PLAN, 12, 9)).toBeNull();
    expect(waterSourceNear({ ...EMPTY_PLAN, wells: [1] }, 12, 9)).toEqual({ kind: "well", id: 1 });
    // Kanal bersekat di x = 12: titik tepat di utaranya terjangkau.
    expect(waterSourceNear({ ...EMPTY_PLAN, blocks: [1] }, 12, 8)).toEqual({ kind: "canal", id: 1 });
    // Sekat di x = 6: kanal berair hanya sampai x = 9, jadi x = 20 terlalu jauh.
    expect(waterSourceNear({ ...EMPTY_PLAN, blocks: [0] }, 20, 9)).toBeNull();
  });

  it("tanpa sumber air, padamkan terkunci dan dianggap melapor", () => {
    const sim = new SeasonSim(C("elnino"), EMPTY_PLAN);
    const inc = firstPending(sim);
    expect(sim.assess(inc).blocked).toBe("noWater");
    sim.respond("padamkan");
    expect(inc.action).toBe("lapor");
    expect(inc.helpDay).toBe(sim.day + 3);
  });

  it("padamkan juga melapor, dan bara padam sampai ke dalam", () => {
    const plan: Plan = { blocks: [], wells: [1], neighbors: [], firebreaks: [] };
    const sim = new SeasonSim(C("elnino"), plan);
    const inc = firstPending(sim);
    expect(sim.assess(inc).blocked).toBeNull();
    sim.respond("padamkan");
    expect(inc.action).toBe("padamkan");
    expect(inc.helpDay).toBeDefined();
    expect(sim.fire[idx(inc.x, inc.y)]).toBe(4); // FIRE_OUT
  });

  it("petugas yang tiba di api yang sudah dipadamkan sendiri hanya memastikan", () => {
    const plan: Plan = { blocks: [0, 1, 2], wells: [0], neighbors: [], firebreaks: [] };
    const sim = new SeasonSim(DEFAULT_CONDITIONS, plan);
    sim.runToEnd(best);
    const helps = sim.log.filter((e) => e.type === "help");
    for (const e of helps) if (e.type === "help") expect(e.selfDoused).toBe(sim.incidents[e.incidentId].action === "padamkan");
    expect(helps.some((e) => e.type === "help" && e.selfDoused)).toBe(true);
    expect(helps.some((e) => e.type === "help" && !e.selfDoused)).toBe(true);
  });

  it("api yang sudah melebar terkunci karena keselamatan, sebelum soal air", () => {
    // Angin tenggara, tanpa persiapan, hanya menyiram: puntung 20 September
    // jatuh di dekat api yang sudah merambat.
    const sim = new SeasonSim(C("elnino", { wind: "tenggara" }), EMPTY_PLAN);
    const seen: string[] = [];
    sim.runToEnd((inc, s) => {
      const a = s.assess(inc);
      if (a.burningNear >= LARGE_FIRE_CELLS) seen.push(a.blocked ?? "");
      return "siram";
    });
    expect(seen.length).toBeGreaterThan(0);
    expect(seen.every((b) => b === "tooWide")).toBe(true);
  });

  it("bara dalam hanya berlaku untuk bara yang muncul lagi, bukan api yang baru tersulut", () => {
    for (const plan of [EMPTY_PLAN, { blocks: [1], wells: [0, 1, 2], neighbors: [], firebreaks: [] }]) {
      const sim = new SeasonSim(C("elnino"), plan);
      sim.runToEnd((inc, s) => {
        if (s.assess(inc).blocked === "tooDeep") expect(inc.origin).toBe("bara");
        return "siram";
      });
    }
  });

  it("di tahun El Niño padamkan bisa dipilih di sebagian kejadian, tidak di semuanya", () => {
    const states: boolean[] = [];
    const plans: Plan[] = [EMPTY_PLAN, { blocks: [0, 1, 2], wells: [0], neighbors: [], firebreaks: [] }, { blocks: [], wells: [1, 2], neighbors: [0, 1], firebreaks: [] }];
    for (const plan of plans) new SeasonSim(C("elnino"), plan).runToEnd((inc, s) => (states.push(!s.assess(inc).blocked), best(inc, s)));
    expect(states.some(Boolean)).toBe(true);
    expect(states.some((v) => !v)).toBe(true);
  });

  it("lapor sekaligus padamkan bila bisa tidak pernah lebih buruk daripada hanya melapor", () => {
    const plans: Plan[] = [EMPTY_PLAN, { blocks: [0, 1, 2], wells: [0], neighbors: [], firebreaks: [] }, { blocks: [1], wells: [1], neighbors: [0, 1], firebreaks: [] }];
    for (const year of ["normal", "elnino"] as const)
      for (const plan of plans) expect(runSeason(C(year), plan, best).burnedHa).toBeLessThanOrEqual(runSeason(C(year), plan, always("lapor")).burnedHa);
  });
});

describe("sisa pembakaran di ujung kanal (kejadian tetap)", () => {
  const SCEN: Conditions[] = [
    { year: "normal", canal: "sedang", burnedBefore: false, wind: "tenggara" },
    DEFAULT_CONDITIONS,
    { year: "elnino", canal: "dalam", burnedBefore: true, wind: "tenggara" },
  ];
  const leftoverOf = (c: Conditions, plan: Plan) => {
    const sim = new SeasonSim(c, plan);
    const events = [];
    while (!sim.done) {
      events.push(...sim.advance());
      while (sim.pending) sim.respond("siram");
    }
    return { sim, ev: events.find((e) => e.type === "leftover") };
  };

  it("terjadi di ketiga skenario tanpa persiapan, pada 25 Agustus, dan menyala karena gambutnya kering", () => {
    for (const c of SCEN) {
      const { sim, ev } = leftoverOf(c, EMPTY_PLAN);
      expect(ev).toEqual({ type: "leftover", day: LEFTOVER.day, ignited: true });
      const inc = sim.incidents.find((i) => i.origin === "sisa");
      expect(inc).toMatchObject({ x: LEFTOVER.x, y: LEFTOVER.y, day: LEFTOVER.day, generation: 0 });
      expect(waterDepthGrid(c, EMPTY_PLAN, LEFTOVER.day)[idx(LEFTOVER.x, LEFTOVER.y)]).toBeGreaterThanOrEqual(40);
    }
  });

  it("aturan menyalanya sama dengan puntung: percikan padam sendiri bila gambut di petak itu masih basah", () => {
    const c: Conditions = { year: "normal", canal: "dangkal", burnedBefore: false, wind: "tenang" };
    expect(waterDepthGrid(c, EMPTY_PLAN, LEFTOVER.day)[idx(LEFTOVER.x, LEFTOVER.y)]).toBeLessThan(40);
    const { sim, ev } = leftoverOf(c, EMPTY_PLAN);
    expect(ev).toEqual({ type: "leftover", day: LEFTOVER.day, ignited: false });
    expect(sim.incidents.some((i) => i.origin === "sisa")).toBe(false);
  });

  it("tanpa sekat kanal dekat hutan, Padamkan terkunci karena tidak ada air", () => {
    for (const c of SCEN) {
      const sim = new SeasonSim(c, { blocks: [0, 1], wells: [0, 1], neighbors: [], firebreaks: [] });
      let assessed = false;
      while (!sim.done && !assessed) {
        sim.advance();
        while (sim.pending) {
          const inc = sim.pending;
          sim.respond("padamkan");
          if (inc.origin === "sisa") {
            expect(inc.assessment?.water).toBeNull();
            expect(inc.assessment?.blocked).toBe("noWater");
            expect(inc.action).toBe("lapor");
            assessed = true;
          }
        }
      }
      expect(assessed).toBe(true);
    }
  });

  it("sekat kanal dekat hutan memberi air kanal, atau membuat percikannya padam sendiri", () => {
    for (const c of SCEN) {
      const plan: Plan = { blocks: [2], wells: [], neighbors: [], firebreaks: [] };
      expect(waterSourceNear(plan, LEFTOVER.x, LEFTOVER.y)).toEqual({ kind: "canal", id: 2 });
      const { sim, ev } = leftoverOf(c, plan);
      const inc = sim.incidents.find((i) => i.origin === "sisa");
      if (ev?.ignited) expect(inc?.assessment?.water).toEqual({ kind: "canal", id: 2 });
      else expect(inc).toBeUndefined();
    }
  });

  it("menyiram permukaan saat Padamkan terkunci: bara muncul lagi", () => {
    const sim = new SeasonSim(DEFAULT_CONDITIONS, EMPTY_PLAN);
    let id = -1;
    while (!sim.done) {
      sim.advance();
      while (sim.pending) {
        if (sim.pending.origin === "sisa") id = sim.pending.id;
        sim.respond("siram");
      }
    }
    expect(id).toBeGreaterThanOrEqual(0);
    expect(sim.incidents.some((i) => i.origin === "bara" && i.parentId === id)).toBe(true);
  });
});

describe("menyiram permukaan tidak pernah lebih baik daripada melapor", () => {
  const items: [keyof Plan, number][] = [
    ["blocks", 0], ["blocks", 1], ["blocks", 2], ["wells", 0], ["wells", 1],
    ["wells", 2], ["neighbors", 0], ["neighbors", 1], ["firebreaks", 0], ["firebreaks", 1],
  ];
  const plans: Plan[] = [];
  for (let mask = 0; mask < 1 << items.length; mask++) {
    const on = items.filter((_, i) => (mask >> i) & 1);
    if (on.length !== BUDGET) continue;
    const plan = { blocks: [] as number[], wells: [] as number[], neighbors: [] as number[], firebreaks: [] as number[] };
    for (const [k, id] of on) plan[k].push(id);
    plans.push(plan);
  }
  // Pilihan terbaik di model: memadamkan sendiri bila bisa, selain itu melapor.
  const best = (inc: Incident, sim: SeasonSim): Action => (sim.assess(inc).blocked ? "lapor" : "padamkan");
  const SCEN: Conditions[] = [
    { year: "normal", canal: "sedang", burnedBefore: false, wind: "tenang" },
    { year: "elnino", canal: "sedang", burnedBefore: false, wind: "tenggara" },
    { year: "elnino", canal: "dalam", burnedBefore: true, wind: "tenggara" },
  ];

  it("ada 210 rencana", () => expect(plans).toHaveLength(210));

  it("di semua rencana dan ketiga skenario, mengganti satu Lapor dengan Siram tidak memperkecil lahan terbakar", () => {
    let checked = 0;
    for (const c of SCEN)
      for (const plan of plans) {
        const base = runSeason(c, plan, best);
        const reports = base.incidents.filter((i) => i.action === "lapor").length;
        for (let k = 0; k < reports; k++) {
          let n = 0;
          const r = runSeason(c, plan, (inc, sim) => {
            const a = best(inc, sim);
            return a === "lapor" && n++ === k ? "siram" : a;
          });
          expect(r.burnedHa, `${JSON.stringify(c)} ${JSON.stringify(plan)} lapor ke-${k + 1}`).toBeGreaterThanOrEqual(base.burnedHa - 1e-9);
          checked++;
        }
      }
    expect(checked).toBeGreaterThan(600);
  }, 600_000);

  it("contoh uji di peramban (Kemarau 2026): siram lalu lapor tidak lebih baik daripada langsung melapor", () => {
    const plan: Plan = { blocks: [0], wells: [1], neighbors: [0, 1], firebreaks: [] };
    const seq: Action[] = ["siram", "lapor", "padamkan"];
    let i = 0;
    const mine = runSeason(SCEN[1], plan, () => seq[i++] ?? "lapor");
    expect(mine.incidents.filter((x) => x.action).map((x) => x.action)).toEqual(seq);
    expect(mine.burnedHa).toBeGreaterThanOrEqual(runSeason(SCEN[1], plan, best).burnedHa);
  });
});

describe("bara yang muncul lagi tanpa ditanyakan", () => {
  it("dari api yang dilaporkan: petugas kembali; dari api yang hanya disiram: tidak ada yang datang", () => {
    const silent = (policy: Action) => {
      const sim = new SeasonSim(C("elnino", { wind: "tenggara" }), EMPTY_PLAN);
      const out: { reported: boolean; helped: boolean }[] = [];
      const log: SeasonEvent[] = [];
      while (!sim.done) {
        log.push(...sim.advance());
        while (sim.pending) log.push(...sim.respond(policy));
      }
      for (const e of log)
        if (e.type === "rekindle" && !e.asked)
          out.push({ reported: e.incident.helpDay !== undefined, helped: log.some((h) => h.type === "help" && h.incidentId === e.incident.id) });
      return out;
    };
    const fromReported = silent("lapor");
    expect(fromReported.length).toBeGreaterThan(0);
    for (const r of fromReported) expect(r).toEqual({ reported: true, helped: true });
    const fromDoused = silent("siram");
    expect(fromDoused.length).toBeGreaterThan(0);
    for (const r of fromDoused) expect(r).toEqual({ reported: false, helped: false });
  });
});

describe("catatan musim", () => {
  it("tersusun sesuai urutan hari, dan kunjungan kedua petugas ditandai", () => {
    // Contoh uji di peramban: Kemarau 2026; Siram, Lapor, Padamkan.
    const sim = new SeasonSim(DEFAULT_CONDITIONS, { blocks: [0], wells: [1], neighbors: [0, 1], firebreaks: [] });
    const seq: Action[] = ["siram", "lapor", "padamkan"];
    let k = 0;
    sim.runToEnd(() => seq[k++] ?? "lapor");
    for (let i = 1; i < sim.log.length; i++) expect(sim.log[i].day).toBeGreaterThanOrEqual(sim.log[i - 1].day);
    const help = sim.log.filter((e) => e.type === "help");
    const reported = sim.incidents.find((i) => i.action === "lapor")!;
    // Bantuan untuk asap yang dilaporkan tiba tepat REPORT_DELAY_DAYS kemudian, bukan kunjungan kedua.
    expect(help.find((e) => e.incidentId === reported.id)).toMatchObject({ day: reported.helpDay, followUp: false });
    expect(help.some((e) => e.followUp)).toBe(true);
    for (const e of help) if (e.followUp) expect(sim.incidents[e.incidentId].action).toBeUndefined();
  });
});
