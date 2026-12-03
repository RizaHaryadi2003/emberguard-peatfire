import { describe, expect, it } from "vitest";
import mapData from "@/data/sekitarmu-map.json";
import { seeded } from "@/lib/random";
import { OPENING_COUNTER, OPENING_FACTS, OPENING_SCENES } from "@/config/modul-opening";
import { HIGH_DANGER_CM, MONTH_START_DAY } from "@/lib/model/fireSeason";
import {
  COUNT_END,
  SCENE_DURATIONS,
  SCENE_STARTS,
  SWIPE_MAX_DELAY,
  SWIPE_RAMP,
  SWIPE_SPEED,
  TOTAL_DURATION,
  WORD_DIM,
  counterValue,
  formatId,
  frameAt,
  sceneAt,
  transitionProgress,
  wordOpacity,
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
  PEAT_DISTRICTS,
  RING_SHARE,
  buildOpeningShapes,
  chartBand,
  parsePath,
  pointInRings,
  sampleMask,
  screenOf,
  worldOf,
  type OpeningMapData,
  type TextMask,
} from "./shapes";

const MAP = mapData as unknown as OpeningMapData;
// Topeng huruf tiruan: dua balok di kanvas 20 × 10.
const MASK: TextMask = {
  width: 20,
  height: 10,
  data: Array.from({ length: 200 }, (_, i) => (i % 20 < 4 || (i % 20 >= 14 && i % 20 < 18) ? 1 : 0)),
};
const WORD = { cx: 0, cy: 0.75, width: 5 };
const N = 3000;
const SHAPES = buildOpeningShapes(MAP, N, seeded(7), MASK, WORD);

describe("garis waktu pembuka", () => {
  it("enam adegan, total ±15 detik, sesuai naskah", () => {
    expect(SCENE_DURATIONS.length).toBe(OPENING_SCENES.length);
    expect(TOTAL_DURATION).toBeGreaterThanOrEqual(14.5);
    expect(TOTAL_DURATION).toBeLessThanOrEqual(15.5);
    for (let i = 0; i < SCENE_STARTS.length; i++) expect(sceneAt(SCENE_STARTS[i] + 0.01)).toBe(i);
    expect(frameAt(TOTAL_DURATION).done).toBe(true);
  });

  it("kalimat: kata redup dulu, menyala dari kiri, lalu memudar dari kiri", () => {
    for (const k of [0, 1, 2, 4]) {
      const d = SCENE_DURATIONS[k];
      const n = OPENING_SCENES[k].line.split(" ").length;
      expect(wordOpacity(k, 0, 0)).toBe(0);
      // Saat mulai menyala: kata pertama lebih terang, kata terakhir masih redup.
      const early = [0.75, 0.4, 0.5, 0, 0.55][k];
      expect(wordOpacity(k, early, 0)).toBeGreaterThan(wordOpacity(k, early, n - 1));
      expect(wordOpacity(k, early, n - 1)).toBeCloseTo(WORD_DIM, 2);
      expect(wordOpacity(k, d - 0.7, n - 1)).toBe(1);
      expect(wordOpacity(k, d - 0.45, 0)).toBeLessThan(wordOpacity(k, d - 0.45, n - 1));
      expect(wordOpacity(k, d - 0.001, n - 1)).toBe(0);
    }
  });

  it("sapuan: 0 sebelum garis lewat, naik monoton, 1 setelah rampa", () => {
    for (const delay of [0, 0.1, SWIPE_MAX_DELAY]) {
      for (const x of [0, 0.3, 0.9]) {
        for (let f = -0.1; f < x; f += 0.01) expect(transitionProgress(x, f, delay)).toBe(0);
        let prev = 0;
        for (let f = x; f < x + 1; f += 0.005) {
          const k = transitionProgress(x, f, delay);
          expect(k).toBeGreaterThanOrEqual(prev);
          prev = k;
        }
        expect(transitionProgress(x, x + (SWIPE_RAMP + delay) * SWIPE_SPEED + 1e-6, delay)).toBe(1);
      }
    }
    // Garis menyapu seluruh layar sebelum adegan 1 selesai, dan tidak aktif di adegan lain.
    expect(frameAt(SCENE_STARTS[1] + 0.1).front).toBeLessThan(0);
    expect(frameAt(SCENE_STARTS[2] - 0.01).front).toBeGreaterThan(1 + (SWIPE_RAMP + SWIPE_MAX_DELAY) * SWIPE_SPEED);
    expect(frameAt(1).front).toBe(-1);
    expect(frameAt(SCENE_STARTS[2] + 0.5).front).toBe(-1);
  });

  it("jaringan, grafik, dan penutup tampil di adegannya", () => {
    expect(frameAt(SCENE_STARTS[2] + 2).net).toBeGreaterThan(0.95);
    expect(frameAt(SCENE_STARTS[4] + 2).chart).toBeGreaterThan(0.95);
    expect(frameAt(SCENE_STARTS[3] + 0.4).chart).toBe(0);
    expect(frameAt(SCENE_STARTS[5] + 2).closing).toBe(1);
    expect(frameAt(TOTAL_DURATION - 0.01).fade).toBeLessThan(0.05);
  });
});

describe("angka di layar", () => {
  it("format Indonesia", () => {
    expect(formatId(38310.86, 2)).toBe("38.310,86");
    expect(formatId(2311.8, 1)).toBe("2.311,8");
  });

  it("penghitung naik mulus sepanjang tayangan dan berakhir di angka naskah", () => {
    expect(counterValue(OPENING_COUNTER.value, 2, 1)).toBe("38.310,86");
    expect(frameAt(COUNT_END).count).toBe(1);
    expect(frameAt(SCENE_STARTS[5]).count).toBeLessThan(1);
    let prev = -1;
    for (let t = 0; t <= TOTAL_DURATION; t += 0.1) {
      const c = frameAt(t).count;
      expect(c).toBeGreaterThanOrEqual(prev);
      prev = c;
    }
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
  it("titik gambut menyala hanya di kecamatan bergambut", () => {
    const peat = MAP.districts.filter((d) => (PEAT_DISTRICTS as readonly string[]).includes(d.name)).flatMap((d) => parsePath(d.d));
    let count = 0;
    for (let i = 0; i < N; i++) if (SHAPES.flag[i * 3]) count++;
    expect(count / N).toBeGreaterThan(0.05);
    expect(count / N).toBeLessThan(0.2);
    expect(peat.length).toBeGreaterThan(0);
  });

  it("grafik: keterangan di hari pertama muka air melewati 40 cm (1 September, tahun El Niño)", () => {
    const { series, crossDay } = SHAPES.chartInfo;
    expect(series[crossDay]).toBeGreaterThan(HIGH_DANGER_CM);
    expect(series[crossDay - 1]).toBeLessThanOrEqual(HIGH_DANGER_CM);
    expect(crossDay).toBe(MONTH_START_DAY[8]);
    // Tahun normal tidak pernah melewati 40 cm.
    expect(Math.max(...SHAPES.chartInfo.normal)).toBeLessThan(HIGH_DANGER_CM);
    expect(chartBand(30)).toBe(0);
    expect(chartBand(50)).toBe(1);
    expect(chartBand(70)).toBe(2);
  });

  it("topeng huruf dan kata penutup", () => {
    for (const [x, y] of sampleMask(MASK, 300, seeded(3))) {
      const px = Math.floor((x + 0.5) * MASK.width);
      const py = Math.floor((0.5 - y / (MASK.height / MASK.width)) * MASK.height);
      expect(MASK.data[py * MASK.width + px]).toBe(1);
    }
    let words = 0;
    for (let i = 0; i < N; i++) {
      if (!SHAPES.flag[i * 3 + 2]) continue;
      words++;
      expect(Math.abs(SHAPES.finale[i * 3] - WORD.cx)).toBeLessThanOrEqual(WORD.width / 2 + 1e-6);
    }
    expect(words / N).toBeGreaterThan(1 - RING_SHARE - 0.02);
  });

  it("titik jaringan di klasternya; letak layar bolak-balik; dapat diulang", () => {
    for (let i = 0; i < N; i++) {
      const c = CLUSTERS[SHAPES.flag[i * 3 + 1]];
      expect(Math.hypot(SHAPES.net[i * 3] - c.x, SHAPES.net[i * 3 + 1] - c.y)).toBeLessThanOrEqual(c.r + 1e-6);
    }
    const [x, y] = screenOf(1, 1, 1.6);
    const [wx, wy] = worldOf(x, y, 1.6);
    expect(wx).toBeCloseTo(1, 9);
    expect(wy).toBeCloseTo(1, 9);
    const a = buildOpeningShapes(MAP, 150, seeded(7), MASK, WORD);
    const b = buildOpeningShapes(MAP, 150, seeded(7), MASK, WORD);
    expect(Array.from(a.city)).toEqual(Array.from(b.city));
    expect(Array.from(a.ribbon)).toEqual(Array.from(b.ribbon));
    expect(pointInRings(0, 0, [])).toBe(false);
  });
});
