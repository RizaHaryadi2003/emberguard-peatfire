import { describe, expect, it } from "vitest";
import {
  DEFAULT_CONDITIONS,
  EMPTY_PLAN,
  FIRE_ASH,
  FIRE_BURNING,
  FIRE_HIDDEN,
  FIRE_NONE,
  GRID,
  WELL_SITES,
  landAt,
  previewDay,
  waterDepthGrid,
} from "@/lib/model/seasonSim";
import {
  CANAL_HALF_WIDTH,
  CANAL_WATER_Y,
  CANAL_Z,
  GROUND_RGB,
  RIVER_WATER_Y,
  STATE_RGB,
  cellAt,
  cellCenter,
  cellColor,
  groundHeight,
  layout,
  visibleFor,
  WET_GAIN_FULL_CM,
  wettedColor,
} from "./simDiorama";

describe("koordinat petak", () => {
  it("pusat petak kembali ke petak yang sama", () => {
    for (const [x, y] of [
      [0, 0],
      [5, 17],
      [23, 23],
    ]) {
      const [wx, wz] = cellCenter(x, y);
      expect(cellAt(wx, wz)).toEqual({ x, y });
    }
  });

  it("di luar kawasan tidak ada petak", () => {
    expect(cellAt(-12.1, 0)).toBeNull();
    expect(cellAt(0, 12.01)).toBeNull();
  });
});

describe("tinggi tanah", () => {
  it("tanah di darat berada di atas air, alur sungai dan kanal di bawahnya", () => {
    const [lx, lz] = cellCenter(8, 5);
    expect(groundHeight(lx, lz, "sedang")).toBeGreaterThan(0.05);
    const [rx, rz] = cellCenter(0, 5);
    expect(groundHeight(rx, rz, "sedang")).toBeLessThan(RIVER_WATER_Y);
    const [kx] = cellCenter(10, 11);
    expect(groundHeight(kx, CANAL_Z, "sedang")).toBeLessThan(CANAL_WATER_Y.sedang);
  });

  it("kubah gambut: tanah di timur (hutan) lebih tinggi daripada di barat", () => {
    const west = groundHeight(...cellCenter(3, 4), "sedang");
    const east = groundHeight(...cellCenter(22, 4), "sedang");
    expect(east).toBeGreaterThan(west + 0.1);
  });

  it("kanal lebih dalam lebih lebar dan airnya lebih rendah", () => {
    expect(CANAL_HALF_WIDTH.dalam).toBeGreaterThan(CANAL_HALF_WIDTH.dangkal);
    expect(CANAL_WATER_Y.dalam).toBeLessThan(CANAL_WATER_Y.dangkal);
    // Di tepi kanal sempit, tanah masih utuh; di kanal lebar sudah jadi alur.
    const [x] = cellCenter(10, 11);
    const z = CANAL_Z + 0.27;
    expect(groundHeight(x, z, "dangkal")).toBeGreaterThan(groundHeight(x, z, "dalam"));
  });
});

describe("warna tanah", () => {
  it("api dan bekas terbakar memakai warna legenda", () => {
    expect(cellColor("semak", 80, FIRE_BURNING, false)).toEqual(STATE_RGB.fire);
    expect(cellColor("hutan", 80, FIRE_ASH, false)).toEqual(STATE_RGB.ash);
    expect(cellColor("hutan", 80, FIRE_HIDDEN, false)).toEqual(STATE_RGB.ember);
  });

  it("muka air dalam membuat tanah lebih merah daripada muka air dangkal", () => {
    const wet = cellColor("semak", 10, FIRE_NONE, false);
    const dry = cellColor("semak", 90, FIRE_NONE, false);
    expect(dry[0] - dry[2]).toBeGreaterThan(wet[0] - wet[2]);
  });

  it("kampung tidak berubah warna menurut muka air", () => {
    expect(cellColor("kampung", 90, FIRE_NONE, false)).toEqual(GROUND_RGB.kampung);
  });
});

describe("letak benda", () => {
  it("tetap: dua kali dihitung hasilnya sama", () => {
    expect(layout(false)).toEqual(layout(false));
  });

  it("setiap petak hutan punya satu pohon hidup dan satu pohon mati", () => {
    const items = layout(false);
    let forest = 0;
    for (let y = 0; y < GRID; y++) for (let x = 0; x < GRID; x++) if (landAt(x, y) === "hutan") forest++;
    expect(items.filter((p) => p.key.startsWith("Q_CommonTree")).length).toBe(forest);
    expect(items.filter((p) => p.key.startsWith("Q_DeadTree")).length).toBe(forest);
  });

  it("bekas kebakaran tahun lalu berisi pakis, bukan pohon", () => {
    const before = layout(false).filter((p) => p.key === "Q_Fern_1").length;
    const after = layout(true).filter((p) => p.key === "Q_Fern_1").length;
    expect(before).toBe(0);
    expect(after).toBeGreaterThan(0);
  });

  it("benda di darat tidak jatuh di alur sungai atau kanal", () => {
    for (const p of layout(false)) {
      if (p.onWater) continue;
      expect(groundHeight(p.wx, p.wz, "dalam")).toBeGreaterThan(CANAL_WATER_Y.dalam);
    }
  });

  it("pohon hidup hilang dan pohon mati muncul setelah petaknya terbakar", () => {
    const tree = layout(false).find((p) => p.when === "alive")!;
    const dead = layout(false).find((p) => p.when === "dead")!;
    expect(visibleFor(tree, FIRE_NONE, false)).toBe(true);
    expect(visibleFor(tree, FIRE_ASH, false)).toBe(false);
    expect(visibleFor(dead, FIRE_NONE, false)).toBe(false);
    expect(visibleFor(dead, FIRE_ASH, false)).toBe(true);
    // Masih menyala: tanaman masih berdiri di tengah api.
    expect(visibleFor(tree, FIRE_BURNING, false)).toBe(true);
    // Jalur sekat bakar dibersihkan dari tanaman.
    expect(visibleFor(tree, FIRE_NONE, true)).toBe(false);
  });
});

describe("biru persiapan di tahap Bersiap", () => {
  it("tanpa kenaikan muka air warna tidak berubah; makin naik makin biru", () => {
    const c = cellColor("semak", 90, FIRE_NONE, false);
    expect(wettedColor(c, 0)).toEqual(c);
    const half = wettedColor(c, WET_GAIN_FULL_CM / 2);
    const full = wettedColor(c, WET_GAIN_FULL_CM);
    expect(half[2] - half[0]).toBeGreaterThan(c[2] - c[0]);
    expect(full[2] - full[0]).toBeGreaterThan(half[2] - half[0]);
    expect(wettedColor(c, WET_GAIN_FULL_CM * 3)).toEqual(full);
  });

  it("sumur bor menaikkan muka air di sekitarnya menurut model, bahkan di puncak El Niño", () => {
    const cond = DEFAULT_CONDITIONS;
    const day = previewDay(cond.year);
    const dry = waterDepthGrid(cond, EMPTY_PLAN, day);
    const wet = waterDepthGrid(cond, { blocks: [], wells: [0], neighbors: [], firebreaks: [] }, day);
    const s = WELL_SITES[0];
    const i = s.y * GRID + s.x;
    expect(dry[i] - wet[i]).toBeGreaterThanOrEqual(WET_GAIN_FULL_CM);
    // Pita warna (batas 40 dan 60 cm) tidak berubah: tanpa biru, pengaruhnya tak terlihat.
    expect(dry[i]).toBeGreaterThan(60 + WET_GAIN_FULL_CM);
  });
});
