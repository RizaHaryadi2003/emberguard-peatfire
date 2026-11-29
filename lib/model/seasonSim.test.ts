import { describe, expect, it } from "vitest";
import {
  BLOCK_SITES,
  BUDGET,
  CANAL_Y,
  CARBON_T_PER_HA,
  EMPTY_PLAN,
  GRID,
  NEIGHBOR_SITES,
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
  type Action,
  type Plan,
} from "./seasonSim";

const always = (a: Action) => () => a;

describe("kawasan dan tempat pilihan", () => {
  it("sekat berada di kanal, sumur dan ladang tetangga di lahan yang bisa terbakar", () => {
    for (const s of BLOCK_SITES) expect(landAt(s.x, s.y)).toBe("kanal");
    for (const s of WELL_SITES) expect(burnable(landAt(s.x, s.y))).toBe(true);
    for (const s of NEIGHBOR_SITES) expect(burnable(landAt(s.x, s.y))).toBe(true);
    expect(burnable(landAt(STUB.x, STUB.y))).toBe(true);
  });

  it("jatah 4 lebih sedikit daripada 8 tempat yang tersedia", () => {
    expect(BUDGET).toBe(4);
    expect(BLOCK_SITES.length + WELL_SITES.length + NEIGHBOR_SITES.length).toBe(8);
    expect(planCost({ blocks: [0, 1], wells: [2], neighbors: [0] })).toBe(4);
  });

  it("karbon per hektare = 8,3 kg/m² × 0,55", () => {
    expect(CARBON_T_PER_HA).toBeCloseTo(45.65, 2);
  });
});

describe("muka air", () => {
  const day = previewDay("normal");

  it("petak di dekat kanal lebih kering daripada yang jauh", () => {
    const d = waterDepthGrid("normal", EMPTY_PLAN, day);
    expect(d[idx(12, CANAL_Y - 1)]).toBeGreaterThan(d[idx(12, CANAL_Y - 9)]);
  });

  it("sekat menaikkan air di dekatnya, tidak di ujung kanal yang lain", () => {
    const open = waterDepthGrid("normal", EMPTY_PLAN, day);
    const blocked = waterDepthGrid("normal", { ...EMPTY_PLAN, blocks: [0] }, day);
    expect(blocked[idx(6, CANAL_Y - 1)]).toBeLessThan(open[idx(6, CANAL_Y - 1)]);
    expect(blocked[idx(20, CANAL_Y - 1)]).toBe(open[idx(20, CANAL_Y - 1)]);
  });

  it("sumur bor membasahi petak di sekitarnya", () => {
    const w = WELL_SITES[1];
    const open = waterDepthGrid("elnino", EMPTY_PLAN, previewDay("elnino"));
    const well = waterDepthGrid("elnino", { ...EMPTY_PLAN, wells: [1] }, previewDay("elnino"));
    expect(well[idx(w.x, w.y)]).toBeLessThan(open[idx(w.x, w.y)]);
  });

  it("tahun El Niño jauh lebih kering di puncaknya", () => {
    const n = waterDepthGrid("normal", EMPTY_PLAN, previewDay("normal"));
    const e = waterDepthGrid("elnino", EMPTY_PLAN, previewDay("elnino"));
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
    const plan: Plan = { blocks: [1], wells: [0], neighbors: [1] };
    expect(runSeason("elnino", plan, always("siram"))).toEqual(runSeason("elnino", plan, always("siram")));
  });

  it("tahun biasa tanpa persiapan: api kecil dari ladang tetangga di dekat kanal", () => {
    const r = runSeason("normal", EMPTY_PLAN, always("siram"));
    expect(r.burnedHa).toBeGreaterThan(0);
    expect(r.burnedByOrigin.tetangga).toBeGreaterThan(0);
  });

  it("tahun biasa: mengajak tetangga atau menyekat di dekatnya mencegah api itu", () => {
    expect(runSeason("normal", { ...EMPTY_PLAN, neighbors: [0] }, always("siram")).burnedHa).toBe(0);
    expect(runSeason("normal", { ...EMPTY_PLAN, blocks: [1] }, always("siram")).burnedHa).toBe(0);
  });

  it("tahun El Niño tanpa persiapan membakar jauh lebih luas daripada tahun biasa", () => {
    const n = runSeason("normal", EMPTY_PLAN, always("siram"));
    const e = runSeason("elnino", EMPTY_PLAN, always("siram"));
    expect(e.burnedHa).toBeGreaterThan(n.burnedHa * 10);
  });

  it("padamkan dengan sumur bor di dekatnya: api padam sampai ke dalam", () => {
    const r = runSeason("elnino", { blocks: [], wells: [1, 2], neighbors: [0, 1] }, always("padamkan"));
    expect(r.wellSaves).toBeGreaterThan(0);
    expect(r.rekindles).toBe(0);
  });

  it("siram di gambut kering: bara muncul lagi, dan pembaca hanya ditanya ulang sekali", () => {
    const sim = new SeasonSim("elnino", { blocks: [], wells: [], neighbors: [1] });
    sim.runToEnd(always("siram"));
    const asked = sim.log.filter((e) => e.type === "rekindle" && e.asked);
    expect(sim.result().rekindles).toBeGreaterThan(0);
    for (const e of asked) if (e.type === "rekindle") expect(e.incident.generation).toBe(1);
  });

  it("lapor di tahun El Niño: bantuan datang, tetapi bara yang sudah dalam tersisa", () => {
    const sim = new SeasonSim("elnino", EMPTY_PLAN);
    sim.runToEnd(always("lapor"));
    const help = sim.log.filter((e) => e.type === "help");
    expect(help.length).toBeGreaterThan(0);
    expect(help.some((e) => e.type === "help" && e.deepCells > 0)).toBe(true);
  });

  it("mencegah sebelum kemarau mengalahkan tindakan apa pun sesudah api menyala", () => {
    const prepared = runSeason("elnino", { blocks: [], wells: [1, 2], neighbors: [0, 1] }, always("padamkan"));
    for (const a of ["lapor", "padamkan", "siram"] as const) {
      expect(prepared.burnedHa).toBeLessThan(runSeason("elnino", EMPTY_PLAN, always(a)).burnedHa / 10);
    }
  });

  it("musim berhenti saat api muncul dan berjalan lagi sesudah dijawab", () => {
    const sim = new SeasonSim("normal", EMPTY_PLAN);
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
