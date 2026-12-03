import { describe, expect, it } from "vitest";
import mapData from "@/data/sekitarmu-map.json";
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
  PEAT_DISTRICTS,
  VISIBLE_SHARE,
  buildOpeningShapes,
  chartBand,
  parsePath,
  pointInRings,
  screenOf,
  type OpeningMapData,
} from "./shapes";

const MAP = mapData as unknown as OpeningMapData;

const N = 4000;
const SHAPES = buildOpeningShapes(MAP, N, seeded(7));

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
  it("membaca jalur peta menjadi cincin tertutup", () => {
    const rings = parsePath("M0,0L10,0L10,10L0,10ZM20,20L30,20L30,30Z");
    expect(rings.length).toBe(2);
    expect(pointInRings(5, 5, rings)).toBe(true);
    expect(pointInRings(15, 15, rings)).toBe(false);
  });

  it("semua titik bentuk Kalbar ada di daratan Kalimantan Barat", () => {
    const kalbar = parsePath(MAP.kalbar);
    const idn = parsePath(MAP.countries.find((c) => c.code === "IDN")!.d);
    const f = SHAPES.kalbarFrame;
    let inside = 0;
    for (let i = 0; i < N; i += 7) {
      const wx = SHAPES.kalbar[i * 3];
      const wy = SHAPES.kalbar[i * 3 + 1];
      const x = f.originX + (wx - f.centerX) / f.scale;
      const y = f.originY - (wy - f.centerY) / f.scale;
      // Titik tepi bisa jatuh tepat di garis; beri kelonggaran 3 km.
      const near = [0, 3, -3].some((dx) => [0, 3, -3].some((dy) => pointInRings(x + dx, y + dy, kalbar) && pointInRings(x + dx, y + dy, idn)));
      if (near) inside++;
    }
    expect(inside / Math.ceil(N / 7)).toBeGreaterThan(0.99);
  });

  it("titik gambut menyala hanya di kecamatan bergambut", () => {
    const peat = MAP.districts.filter((d) => (PEAT_DISTRICTS as readonly string[]).includes(d.name)).flatMap((d) => parsePath(d.d));
    const f = SHAPES.cityFrame;
    let peatCount = 0;
    for (let i = 0; i < N; i++) {
      if (!SHAPES.flag[i * 2]) continue;
      peatCount++;
      const x = f.originX + (SHAPES.city[i * 3] - f.centerX) / f.scale;
      const y = f.originY - (SHAPES.city[i * 3 + 1] - f.centerY) / f.scale;
      expect(pointInRings(x, y, peat)).toBe(true);
    }
    // Gambut 23,1 km² dari ±118 km² kota (Parabi dkk., 2026) ≈ 19,5% titik isi;
    // titik isi = 62% semua titik → ±12%.
    const inner = Math.round(N * 0.62);
    expect(peatCount / inner).toBeGreaterThan(0.16);
    expect(peatCount / inner).toBeLessThan(0.23);
  });

  it("peta muat di layar dan tidak menabrak kalimat", () => {
    for (const arr of [SHAPES.kalbar, SHAPES.city]) {
      let minY = Infinity;
      let maxY = -Infinity;
      for (let i = 0; i < N; i++) {
        minY = Math.min(minY, arr[i * 3 + 1]);
        maxY = Math.max(maxY, arr[i * 3 + 1]);
      }
      expect(maxY - minY).toBeGreaterThan(3.5);
      expect(maxY - minY).toBeLessThan(4.3);
    }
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

  it("cincin judul jarang dan bentuk berpartikel sedikit tetap utuh", () => {
    expect(VISIBLE_SHARE[5]).toBeLessThan(0.1);
    const visible = Array.from({ length: N }, (_, i) => i).filter((i) => SHAPES.seed[i * 4 + 1] < VISIBLE_SHARE[5]);
    const left = visible.filter((i) => SHAPES.ring[i * 3] < LAYOUT.ring.cx).length;
    expect(left / visible.length).toBeGreaterThan(0.35);
    expect(left / visible.length).toBeLessThan(0.65);
  });

  it("letak layar: titik pusat dunia di tengah layar", () => {
    expect(screenOf(0, 0, 1.6)).toEqual([0.5, 0.5]);
    const [x, y] = screenOf(1, 1, 1.6);
    expect(x).toBeGreaterThan(0.5);
    expect(y).toBeLessThan(0.5);
  });

  it("dapat diulang: benih sama, bentuk sama", () => {
    const again = buildOpeningShapes(MAP, 200, seeded(7));
    const first = buildOpeningShapes(MAP, 200, seeded(7));
    expect(Array.from(again.kalbar)).toEqual(Array.from(first.kalbar));
    expect(Array.from(again.net)).toEqual(Array.from(first.net));
  });
});
