import { describe, expect, it } from "vitest";
import { seeded } from "@/lib/random";
import { OPENING_COUNTER, OPENING_FACTS } from "@/config/modul-opening";
import { DICTS } from "@/config/i18n";
import { LANGS } from "@/lib/i18n/locales";
import { HIGH_DANGER_CM, MAX_DEPTH_CM, MONTH_START_DAY, simulateYear } from "@/lib/model/fireSeason";
import {
  COUNT_END,
  SCENE_DURATIONS,
  SCENE_STARTS,
  SWIPE_DONE,
  SWIPE_MAX_DELAY,
  SWIPE_RAMP,
  SWIPE_SPEED,
  TOTAL_DURATION,
  WORD_DIM,
  counterValue,
  skyOf,
  formatId,
  frameAt,
  sceneAt,
  transitionProgress,
  wordOpacity,
  wordPace,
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
  SMOOTH_SIGMA,
  buildOpeningShapes,
  chartBand,
  chartPoint,
  crossingDay,
  screenOf,
  seriesAt,
  smoothSeries,
  worldOf,
} from "./shapes";

const N = 3000;
const SHAPES = buildOpeningShapes(N, seeded(7));

describe("garis waktu pembuka", () => {
  it("enam adegan (lima adegan + maju menembus grafik), total 13–14 detik, sesuai naskah", () => {
    for (const l of LANGS) expect(SCENE_DURATIONS.length).toBe(DICTS[l].opening.scenes.length);
    expect(TOTAL_DURATION).toBeGreaterThanOrEqual(13);
    expect(TOTAL_DURATION).toBeLessThanOrEqual(14);
    for (let i = 0; i < SCENE_STARTS.length; i++) expect(sceneAt(SCENE_STARTS[i] + 0.01)).toBe(i);
    expect(frameAt(TOTAL_DURATION).done).toBe(true);
  });

  it.each(LANGS)("kalimat (%s): kata redup dulu, menyala dari kiri, lalu memudar dari kiri", (lang) => {
    for (const k of [0, 1, 2, 4]) {
      const d = SCENE_DURATIONS[k];
      const line = DICTS[lang].opening.scenes[k];
      const n = line.split(" ").length;
      // Terjemahan yang lebih panjang menyala lebih cepat (wordPace).
      const pace = wordPace(DICTS.id.opening.scenes[k], line);
      expect(wordOpacity(k, 0, 0, pace)).toBe(0);
      // Saat mulai menyala: kata pertama lebih terang, kata terakhir masih redup.
      const early = [0.75, 0.35, 0.55, 0, 0.45][k];
      expect(wordOpacity(k, early, 0, pace)).toBeGreaterThan(wordOpacity(k, early, n - 1, pace));
      expect(wordOpacity(k, early, n - 1, pace)).toBeCloseTo(WORD_DIM, 2);
      // Kata terakhir sudah menyala penuh sebelum kalimat mulai memudar.
      expect(wordOpacity(k, d - 0.7, n - 1, pace)).toBe(1);
      expect(wordOpacity(k, d - 0.45, 0, pace)).toBeLessThan(wordOpacity(k, d - 0.45, n - 1, pace));
      expect(wordOpacity(k, d - 0.001, n - 1, pace)).toBe(0);
    }
  });

  it("laju kata: hanya dipercepat bila terjemahan lebih panjang", () => {
    expect(wordPace("satu dua tiga", "one two")).toBe(1);
    expect(wordPace("satu dua", "one two three four")).toBe(2);
    expect(wordPace("", "")).toBe(1);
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
    // Garis mulai di luar tepi kiri pada awal adegan 1 dan sudah menyapu
    // seluruh layar (semua goresan berganti warna) jauh sebelum adegan selesai.
    expect(frameAt(SCENE_STARTS[1] + 0.02).front).toBeLessThan(0);
    expect(frameAt(SCENE_STARTS[1] + 1.2).front).toBeGreaterThan(1 + (SWIPE_RAMP + SWIPE_MAX_DELAY) * SWIPE_SPEED);
    // Sebelum sapuan semua putih; sesudahnya warna tetap (garis "sudah lewat").
    expect(frameAt(1).front).toBe(-1);
    expect(transitionProgress(0, frameAt(1).front, 0)).toBe(0);
    expect(frameAt(SCENE_STARTS[2] + 0.5).front).toBe(SWIPE_DONE);
    expect(transitionProgress(1, SWIPE_DONE, SWIPE_MAX_DELAY)).toBe(1);
    // Bentuk tidak berubah selama sapuan: adegan 1 memakai pita yang sama.
    expect(frameAt(SCENE_STARTS[1] + 0.5).from).toBe(0);
    expect(frameAt(SCENE_STARTS[1] + 0.5).to).toBe(0);
  });

  it("jaringan dan grafik tampil di adegannya", () => {
    expect(frameAt(SCENE_STARTS[2] + 2).net).toBeGreaterThan(0.95);
    expect(frameAt(SCENE_STARTS[4] + 2).chart).toBeGreaterThan(0.95);
    expect(frameAt(SCENE_STARTS[3] + 0.4).chart).toBe(0);
    // Keterangan grafik: judul dulu, baris keterangan menyusul, setelah titik mengendap.
    const c = frameAt(SCENE_STARTS[4] + 1.1);
    expect(c.calloutTitle).toBeGreaterThan(c.calloutNote);
    expect(frameAt(SCENE_STARTS[4] + 0.6).calloutTitle).toBe(0);
    // Grafik dan keterangan utuh sampai kamera mulai maju (tidak memudar lebih dulu).
    const last = frameAt(SCENE_STARTS[5] - 0.01);
    expect(last.chart).toBe(1);
    expect(last.calloutNote).toBe(1);
  });

  it("penutup: kamera maju menembus grafik sampai tinggal langit, tanpa jeda atau lompatan", () => {
    const s5 = SCENE_STARTS[5];
    // Bentuk tetap grafik; yang bergerak kamera.
    expect(frameAt(s5 + 0.5).from).toBe(3);
    expect(frameAt(s5 + 0.5).to).toBe(3);
    // Sebelum adegan maju: kamera dan bintang diam.
    expect(frameAt(s5 - 0.01).zoom).toBe(0);
    expect(frameAt(s5 - 0.01).skySpread).toBe(0);
    expect(frameAt(s5 - 0.01).skyStreak).toBe(0);
    // Kamera mulai pelan (tanpa lompatan), lalu melaju; monoton naik sampai 1.
    expect(frameAt(s5 + 0.05).zoom).toBeLessThan(0.001);
    let prevZoom = 0;
    let prevSpread = 0;
    for (let t = s5; t <= TOTAL_DURATION; t += 0.02) {
      const f = frameAt(t);
      expect(f.zoom).toBeGreaterThanOrEqual(prevZoom);
      expect(f.skySpread).toBeGreaterThanOrEqual(prevSpread);
      prevZoom = f.zoom;
      prevSpread = f.skySpread;
      // Titik-titik tetap terang sampai akhir (tidak ada momen kosong).
      expect(f.fade).toBe(1);
    }
    // Bingkai grafik memudar di awal maju, sebelum titik melesat jauh.
    expect(frameAt(s5 + 0.35).chart).toBe(0);
    // Bintang memanjang di tengah maju, lalu kembali menjadi titik; renggangan
    // berhenti halus (kecepatan nol) di keadaan akhir yang dipakai daftar modul.
    expect(skyOf(0.5).streak).toBeCloseTo(1, 6);
    expect(skyOf(1).streak).toBeCloseTo(0, 9);
    expect(skyOf(1).spread).toBe(1);
    expect(skyOf(1).spread - skyOf(0.99).spread).toBeLessThan(0.001);
    const end = frameAt(TOTAL_DURATION);
    expect(end.skySpread).toBe(1);
    expect(end.skyStreak).toBeCloseTo(0, 9);
    expect(end.done).toBe(true);
  });
});

describe("angka di layar", () => {
  it("format Indonesia", () => {
    expect(formatId(38310.86, 2)).toBe("38.310,86");
    expect(formatId(2311.8, 1)).toBe("2.311,8");
  });

  it("penghitung mengikuti bahasa: 38.310,86 (id) dan 38,310.86 (en)", () => {
    expect(counterValue(OPENING_COUNTER.value, 2, 1, "id")).toBe("38.310,86");
    expect(counterValue(OPENING_COUNTER.value, 2, 1, "en")).toBe("38,310.86");
    // Desimal tetap dua angka selama naik (tidak melompat lebar).
    expect(counterValue(100, 2, 0.5, "en")).toBe("50.00");
  });

  it("penghitung naik mulus dan tepat 38.310,86 saat kamera mulai maju", () => {
    expect(counterValue(OPENING_COUNTER.value, 2, 1)).toBe("38.310,86");
    expect(COUNT_END).toBe(SCENE_STARTS[5]);
    expect(frameAt(COUNT_END).count).toBe(1);
    expect(counterValue(OPENING_COUNTER.value, 2, frameAt(SCENE_STARTS[5]).count)).toBe("38.310,86");
    expect(frameAt(COUNT_END - 0.5).count).toBeLessThan(1);
    let prev = -1;
    for (let t = 0; t <= TOTAL_DURATION; t += 0.1) {
      const c = frameAt(t).count;
      expect(c).toBeGreaterThanOrEqual(prev);
      prev = c;
    }
    expect(OPENING_FACTS.burnedHa).toBe(OPENING_COUNTER.value);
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
  it("grafik: titik di bawah kurva, paling rapat dekat kurva; kubah di atas garis dasar", () => {
    const { series, topDepth } = SHAPES.chartInfo;
    const C = LAYOUT.chart;
    let nearCurve = 0;
    for (let i = 0; i < N; i++) {
      const x = SHAPES.chart[i * 3];
      const y = SHAPES.chart[i * 3 + 1];
      const day = Math.min(series.length - 1, Math.floor(((x - C.x0) / (C.x1 - C.x0)) * series.length));
      const top = C.base + Math.max(0.012, series[day] / topDepth) * C.height;
      expect(x).toBeGreaterThanOrEqual(C.x0);
      expect(x).toBeLessThanOrEqual(C.x1);
      expect(y).toBeGreaterThanOrEqual(C.base - 1e-6);
      expect(y).toBeLessThanOrEqual(top + 1e-6);
      if (SHAPES.flag[i * 2] > 0.5) nearCurve++;
    }
    // Lebih dari separuh titik berada di separuh atas kolomnya (dekat kurva).
    expect(nearCurve / N).toBeGreaterThan(0.6);
    for (let i = 0; i < N; i++) expect(SHAPES.dome[i * 3 + 1]).toBeGreaterThanOrEqual(LAYOUT.dome.cy - 1e-6);
  });

  it("penghalus Gauss: simetris, menjaga nilai tetap, tidak melampaui data", () => {
    for (const v of smoothSeries([5, 5, 5, 5, 5], 2)) expect(v).toBeCloseTo(5, 6);
    // Denyut di tengah tersebar simetris ke kiri dan kanan.
    const pulse = smoothSeries([0, 0, 0, 9, 0, 0, 0], 1);
    expect(pulse[2]).toBeCloseTo(pulse[4], 6);
    expect(pulse[1]).toBeCloseTo(pulse[5], 6);
    expect(pulse[3]).toBeLessThan(9);
    // Garis lurus tidak bergeser (bagian dalam, jauh dari tepi tahun).
    const ramp = smoothSeries(Array.from({ length: 120 }, (_, i) => i), 6);
    for (let i = 20; i < 100; i++) expect(ramp[i]).toBeCloseTo(i, 4);
    expect(SMOOTH_SIGMA).toBeGreaterThan(0);
  });

  it("grafik: puncak membulat tetapi tidak pernah tampil melewati batas model 100 cm", () => {
    const { series, topDepth } = SHAPES.chartInfo;
    expect(topDepth).toBe(MAX_DEPTH_CM);
    expect(Math.max(...simulateYear("elnino"))).toBe(MAX_DEPTH_CM);
    expect(Math.max(...series)).toBeLessThanOrEqual(MAX_DEPTH_CM);
    // Membulat: tidak ada dataran rata di batas 100 cm lagi.
    expect(Math.max(...series)).toBeLessThan(MAX_DEPTH_CM - 1);
  });

  it("grafik: tanggal dari data mentah (1 September), penanda tepat di kurva tampilan", () => {
    const raw = simulateYear("elnino");
    const { series, crossDay, cross } = SHAPES.chartInfo;
    // Tanggal: hari pertama data mentah di atas 40 cm.
    expect(raw[crossDay]).toBeGreaterThan(HIGH_DANGER_CM);
    expect(raw[crossDay - 1]).toBeLessThanOrEqual(HIGH_DANGER_CM);
    expect(crossDay).toBe(243);
    expect(crossDay).toBe(MONTH_START_DAY[8]);
    // Kurva tampilan melewati 40 cm dalam ±1–2 hari dari data mentah.
    expect(Math.abs(crossingDay(series, HIGH_DANGER_CM) - crossingDay(raw, HIGH_DANGER_CM))).toBeLessThanOrEqual(1.5);
    expect(Math.abs(crossingDay(series, HIGH_DANGER_CM) - crossDay)).toBeLessThanOrEqual(2);
    // Penanda berada di atas kurva tampilan pada hari data mentah melewati 40 cm.
    const at = crossingDay(raw, HIGH_DANGER_CM);
    const [px, py] = chartPoint(at, seriesAt(series, at), series.length, SHAPES.chartInfo.topDepth);
    expect(cross[0]).toBeCloseTo(px, 9);
    expect(cross[1]).toBeCloseTo(py, 9);
    // …dan tingginya ±40 cm (selisih kurang dari 1 cm).
    const [, y40] = chartPoint(0, HIGH_DANGER_CM, series.length, SHAPES.chartInfo.topDepth);
    expect(Math.abs(cross[1] - y40)).toBeLessThan(LAYOUT.chart.height / 100);
    // Tahun normal tidak pernah melewati 40 cm.
    expect(Math.max(...SHAPES.chartInfo.normal)).toBeLessThan(HIGH_DANGER_CM);
    expect(chartBand(30)).toBe(0);
    expect(chartBand(50)).toBe(1);
    expect(chartBand(70)).toBe(2);
  });

  it("titik jaringan di klasternya; letak layar bolak-balik; dapat diulang", () => {
    for (let i = 0; i < N; i++) {
      const c = CLUSTERS[SHAPES.flag[i * 2 + 1]];
      expect(Math.hypot(SHAPES.net[i * 3] - c.x, SHAPES.net[i * 3 + 1] - c.y)).toBeLessThanOrEqual(c.r + 1e-6);
    }
    const [x, y] = screenOf(1, 1, 1.6);
    const [wx, wy] = worldOf(x, y, 1.6);
    expect(wx).toBeCloseTo(1, 9);
    expect(wy).toBeCloseTo(1, 9);
    const a = buildOpeningShapes(150, seeded(7));
    const b = buildOpeningShapes(150, seeded(7));
    expect(Array.from(a.chart)).toEqual(Array.from(b.chart));
    expect(Array.from(a.ribbon)).toEqual(Array.from(b.ribbon));
  });
});
