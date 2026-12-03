import { describe, expect, it } from "vitest";
import { seeded } from "@/lib/random";
import { OPENING_COUNTER, OPENING_FACTS, OPENING_SCENES } from "@/config/modul-opening";
import { BURN_CM, dateOfDay } from "@/lib/model/fireSeason";
import {
  COUNT_END,
  SCENE_DURATIONS,
  SCENE_STARTS,
  TOTAL_DURATION,
  charOpacity,
  counterValue,
  formatId,
  frameAt,
  sceneAt,
} from "./timeline";
import {
  OPENING_GATE_SCRIPT,
  OPENING_PLAY_CLASS,
  OPENING_SEEN_KEY,
  OPENING_STATIC_CLASS,
  openingMode,
  particleBudget,
  readSeen,
  writeSeen,
} from "./gate";
import {
  CLUSTERS,
  LAYOUT,
  RING_SHARE,
  VISIBLE_SHARE,
  buildOpeningShapes,
  chartBand,
  sampleMask,
  screenOf,
  worldOf,
  type TextMask,
} from "./shapes";

// Topeng huruf tiruan: dua balok (seperti huruf "I I") di kanvas 20 × 10.
const MASK: TextMask = {
  width: 20,
  height: 10,
  data: Array.from({ length: 200 }, (_, i) => ((i % 20 < 4 || (i % 20 >= 14 && i % 20 < 18)) ? 1 : 0)),
};
const WORD = { cx: 0, cy: 0.45, width: 5 };

const N = 4000;
const SHAPES = buildOpeningShapes(N, seeded(7), MASK, WORD);

describe("garis waktu pembuka", () => {
  it("lima adegan, total ±15 detik, sesuai jumlah adegan di naskah", () => {
    expect(SCENE_DURATIONS.length).toBe(OPENING_SCENES.length);
    expect(TOTAL_DURATION).toBeGreaterThanOrEqual(14);
    expect(TOTAL_DURATION).toBeLessThanOrEqual(16);
  });

  it("adegan berurutan dan selesai di akhir", () => {
    expect(sceneAt(0)).toBe(0);
    for (let i = 0; i < SCENE_STARTS.length; i++) expect(sceneAt(SCENE_STARTS[i] + 0.01)).toBe(i);
    expect(frameAt(TOTAL_DURATION - 0.01).done).toBe(false);
    expect(frameAt(TOTAL_DURATION).done).toBe(true);
  });

  it("kalimat diketik dari kiri lalu menghilang juga dari kiri", () => {
    for (let k = 0; k < 4; k++) {
      const d = SCENE_DURATIONS[k];
      const n = OPENING_SCENES[k].line.length;
      expect(charOpacity(k, 0.05, 0)).toBe(0);
      // Pertengahan adegan: seluruh kalimat terbaca.
      for (const i of [0, Math.floor(n / 2), n - 1]) expect(charOpacity(k, d / 2 + 0.3, i)).toBe(1);
      // Saat menghilang, huruf pertama lebih dulu pudar daripada huruf terakhir.
      const mid = d - 0.45;
      expect(charOpacity(k, mid, 0)).toBeLessThan(charOpacity(k, mid, n - 1));
      expect(charOpacity(k, d - 0.01, n - 1)).toBe(0);
    }
  });

  it("ledakan goresan hanya pada tiga perpindahan terakhir", () => {
    expect(frameAt(1).burst).toBe(0);
    for (const k of [2, 3, 4]) expect(frameAt(SCENE_STARTS[k] + 0.5).burst).toBeGreaterThan(0.5);
  });

  it("jaringan, grafik, dan judul tampil di adegannya masing-masing", () => {
    expect(frameAt(SCENE_STARTS[2] + 2).net).toBeGreaterThan(0.95);
    expect(frameAt(SCENE_STARTS[3] + 1).net).toBe(0);
    expect(frameAt(SCENE_STARTS[3] + 2).chart).toBeGreaterThan(0.95);
    expect(frameAt(SCENE_STARTS[2] + 2).chart).toBe(0);
    expect(frameAt(SCENE_STARTS[3] + 2).title).toBeLessThan(0);
    expect(frameAt(SCENE_STARTS[4] + 1).title).toBeGreaterThan(0);
    // Penghitung dan siku bingkai hilang saat judul.
    expect(frameAt(SCENE_STARTS[4] + 0.5).chrome).toBe(0);
    expect(frameAt(SCENE_STARTS[3] + 2).chrome).toBe(1);
  });
});

describe("angka di layar", () => {
  it("format Indonesia: titik ribuan, koma desimal", () => {
    expect(formatId(38310.86, 2)).toBe("38.310,86");
    expect(formatId(2311.8, 1)).toBe("2.311,8");
    expect(formatId(0, 2)).toBe("0,00");
    expect(formatId(1234567, 0)).toBe("1.234.567");
  });

  it("penghitung naik terus dan berhenti tepat di angka naskah sebelum judul", () => {
    expect(counterValue(OPENING_COUNTER.value, OPENING_COUNTER.decimals, 1)).toBe("38.310,86");
    expect(counterValue(OPENING_COUNTER.value, 2, 0)).toBe("0,00");
    expect(frameAt(COUNT_END).count).toBe(1);
    expect(COUNT_END).toBeLessThan(SCENE_STARTS[4]);
    let prev = -1;
    for (let t = 0; t < COUNT_END; t += 0.1) {
      const c = frameAt(t).count;
      expect(c).toBeGreaterThanOrEqual(prev);
      prev = c;
    }
  });

  it("angka di kalimat sama dengan angka sumber", () => {
    expect(OPENING_SCENES[1].line).toContain(formatId(OPENING_FACTS.peatHa, 1));
  });
});

describe("penentu tayang", () => {
  const base = { path: "/modul", seen: false, reducedMotion: false, coarse: false, width: 1440 };

  it("diputar sekali di laptop, versi diam bila gerak dikurangi, dilewati di ponsel", () => {
    expect(openingMode(base)).toBe("play");
    expect(openingMode({ ...base, seen: true })).toBe("none");
    expect(openingMode({ ...base, reducedMotion: true })).toBe("static");
    expect(openingMode({ ...base, width: 800 })).toBe("none");
    expect(openingMode({ ...base, coarse: true })).toBe("none");
    expect(openingMode({ ...base, path: "/modul/bara" })).toBe("none");
    expect(openingMode({ ...base, path: "/" })).toBe("none");
  });

  it("skrip <head> memberi keputusan yang sama dengan openingMode", () => {
    const cases = [
      base,
      { ...base, seen: true },
      { ...base, reducedMotion: true },
      { ...base, width: 900 },
      { ...base, coarse: true },
      { ...base, path: "/modul/" },
      { ...base, path: "/kuis" },
    ];
    for (const env of cases) {
      const classes = new Set<string>();
      new Function("document", "location", "sessionStorage", "matchMedia", "innerWidth", OPENING_GATE_SCRIPT)(
        { documentElement: { classList: { add: (c: string) => classes.add(c) } } },
        { pathname: env.path },
        { getItem: (k: string) => (k === OPENING_SEEN_KEY && env.seen ? "1" : null) },
        (q: string) => ({ matches: (q.includes("reduced-motion") && env.reducedMotion) || (q.includes("coarse") && env.coarse) }),
        env.width,
      );
      const mode = openingMode(env);
      expect(classes.has(OPENING_PLAY_CLASS)).toBe(mode === "play");
      expect(classes.has(OPENING_STATIC_CLASS)).toBe(mode === "static");
    }
  });

  it("penyimpanan yang diblokir tidak membuat galat", () => {
    const blocked = {
      getItem: () => {
        throw new Error("diblokir");
      },
      setItem: () => {
        throw new Error("diblokir");
      },
    };
    expect(readSeen(blocked)).toBe(false);
    expect(() => writeSeen(blocked)).not.toThrow();
    const store = new Map<string, string>();
    const ok = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v) };
    writeSeen(ok);
    expect(readSeen(ok)).toBe(true);
  });

  it("jumlah garis turun bila laptop lambat", () => {
    expect(particleBudget(60, 30000)).toBe(30000);
    expect(particleBudget(42, 30000)).toBeLessThan(30000);
    expect(particleBudget(25, 30000)).toBeLessThan(particleBudget(42, 30000));
  });
});

describe("bentuk partikel", () => {
  it("topeng huruf: titik hanya jatuh di piksel huruf", () => {
    const pts = sampleMask(MASK, 500, seeded(3));
    for (const [x, y] of pts) {
      const px = Math.floor((x + 0.5) * MASK.width);
      const py = Math.floor((0.5 - y / (MASK.height / MASK.width)) * MASK.height);
      expect(MASK.data[py * MASK.width + px]).toBe(1);
    }
  });

  it("pita 3D: parameter dalam rentangnya", () => {
    for (let i = 0; i < N; i++) {
      const [u, , r] = [SHAPES.ribbon[i * 3], SHAPES.ribbon[i * 3 + 1], SHAPES.ribbon[i * 3 + 2]];
      expect(Math.abs(u)).toBeLessThanOrEqual(1);
      expect(r).toBeGreaterThanOrEqual(0);
      expect(r).toBeLessThanOrEqual(1);
    }
    // Sebagian besar titik di kulit pita supaya bentuknya terbaca sebagai benda.
    let skin = 0;
    for (let i = 0; i < N; i++) if (SHAPES.ribbon[i * 3 + 2] >= 0.85) skin++;
    expect(skin / N).toBeGreaterThan(0.7);
  });

  it("kata judul: titik kata berada di dalam kotak kata", () => {
    let words = 0;
    for (let i = 0; i < N; i++) {
      if (!SHAPES.flag[i * 2]) continue;
      words++;
      expect(Math.abs(SHAPES.finale[i * 3] - WORD.cx)).toBeLessThanOrEqual(WORD.width / 2 + 1e-6);
      expect(Math.abs(SHAPES.finale[i * 3 + 1] - WORD.cy)).toBeLessThanOrEqual(WORD.width / 4 + 1e-6);
    }
    expect(words / N).toBeGreaterThan(1 - RING_SHARE - 0.02);
  });

  it("titik jaringan berada di klasternya", () => {
    for (let i = 0; i < N; i++) {
      const c = CLUSTERS[SHAPES.flag[i * 2 + 1]];
      const dx = SHAPES.net[i * 3] - c.x;
      const dy = SHAPES.net[i * 3 + 1] - c.y;
      expect(Math.hypot(dx, dy)).toBeLessThanOrEqual(c.r + 1e-6);
    }
    expect(SHAPES.netLines.length).toBe(SHAPES.netColors.length);
    expect(SHAPES.netLines.length / 6).toBeGreaterThan(80);
  });

  it("grafik: titik di bawah kurva muka air, puncak di musim kemarau dan melewati 60 cm", () => {
    const { series, topDepth, peakDay, peakDepth } = SHAPES.chartInfo;
    const C = LAYOUT.chart;
    for (let i = 0; i < N; i++) {
      const x = SHAPES.chart[i * 3];
      const y = SHAPES.chart[i * 3 + 1];
      const day = Math.min(series.length - 1, Math.floor(((x - C.x0) / (C.x1 - C.x0)) * series.length));
      expect(y).toBeGreaterThanOrEqual(C.base - 1e-6);
      expect(y).toBeLessThanOrEqual(C.base + Math.max(0.035, series[day] / topDepth) * C.height + 1e-6);
    }
    const { month } = dateOfDay(peakDay);
    expect(month).toBeGreaterThanOrEqual(6);
    expect(month).toBeLessThanOrEqual(9);
    expect(peakDepth).toBeGreaterThan(BURN_CM);
    expect(chartBand(30)).toBe(0);
    expect(chartBand(50)).toBe(1);
    expect(chartBand(70)).toBe(2);
  });

  it("cincin judul jarang dan seimbang kiri-kanan", () => {
    expect(RING_SHARE).toBeLessThan(VISIBLE_SHARE[5]);
    const visible = Array.from({ length: N }, (_, i) => i).filter((i) => !SHAPES.flag[i * 2]);
    const left = visible.filter((i) => SHAPES.finale[i * 3] < LAYOUT.ring.cx).length;
    expect(left / visible.length).toBeGreaterThan(0.35);
    expect(left / visible.length).toBeLessThan(0.65);
  });

  it("letak layar: titik pusat dunia di tengah layar", () => {
    expect(screenOf(0, 0, 1.6)).toEqual([0.5, 0.5]);
    const [x, y] = screenOf(1, 1, 1.6);
    expect(x).toBeGreaterThan(0.5);
    expect(y).toBeLessThan(0.5);
    const [wx, wy] = worldOf(x, y, 1.6);
    expect(wx).toBeCloseTo(1, 9);
    expect(wy).toBeCloseTo(1, 9);
  });

  it("dapat diulang: benih sama, bentuk sama", () => {
    const again = buildOpeningShapes(200, seeded(7), MASK, WORD);
    const first = buildOpeningShapes(200, seeded(7), MASK, WORD);
    expect(Array.from(again.ribbon)).toEqual(Array.from(first.ribbon));
    expect(Array.from(again.finale)).toEqual(Array.from(first.finale));
    expect(Array.from(again.net)).toEqual(Array.from(first.net));
  });
});
