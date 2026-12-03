import { describe, expect, it } from "vitest";
import mapData from "@/data/sekitarmu-map.json";
import { seeded } from "@/lib/random";
import { OPENING_SCENES } from "@/config/modul-opening";
import {
  DIVE_ZOOM,
  MORPH_DURATIONS,
  SCENE_DURATIONS,
  SCENE_STARTS,
  TOTAL_DURATION,
  counterOpacity,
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
  PEAT_DISTRICTS,
  buildOpeningShapes,
  parsePath,
  pointInRings,
  sampleMask,
  toWorld,
  zoomedKalbar,
  type OpeningMapData,
  type TextMask,
} from "./shapes";

const MAP = mapData as unknown as OpeningMapData;

/** Topeng tiruan: dua balok "huruf" di kiri dan kanan. */
function fakeMask(): TextMask {
  const width = 80;
  const height = 20;
  const data = new Uint8Array(width * height);
  for (let y = 4; y < 16; y++)
    for (let x = 0; x < width; x++) if ((x > 5 && x < 25) || (x > 50 && x < 75)) data[y * width + x] = 1;
  return { width, height, data };
}

const N = 4000;
const SHAPES = buildOpeningShapes(MAP, fakeMask(), N, seeded(7));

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

  it("kalimat muncul lalu hilang sebelum adegan berganti", () => {
    for (let i = 0; i < 4; i++) {
      const s = SCENE_STARTS[i];
      expect(frameAt(s + 0.1).caption).toBeLessThan(0.05);
      expect(frameAt(s + SCENE_DURATIONS[i] / 2 + 0.3).caption).toBeGreaterThan(0.95);
      expect(frameAt(s + SCENE_DURATIONS[i] - 0.02).caption).toBeLessThan(0.05);
    }
  });

  it("penyelaman membesar dari 1 sampai DIVE_ZOOM lalu tetap", () => {
    expect(frameAt(SCENE_STARTS[1]).zoom).toBeCloseTo(1);
    expect(frameAt(SCENE_STARTS[1] + 0.75).zoom).toBeGreaterThan(5);
    expect(frameAt(SCENE_STARTS[1] + 1.6).zoom).toBeCloseTo(DIVE_ZOOM);
    let prev = 0;
    for (let t = SCENE_STARTS[1]; t < SCENE_STARTS[2]; t += 0.05) {
      const z = frameAt(t).zoom;
      expect(z).toBeGreaterThanOrEqual(prev - 1e-9);
      prev = z;
    }
  });

  it("titik gambut menyala setelah kota terbentuk, sapuan bara lalu urai di adegan terakhir", () => {
    expect(frameAt(SCENE_STARTS[1] + 0.5).peat).toBe(0);
    expect(frameAt(SCENE_STARTS[2] - 0.1).peat).toBeGreaterThan(0.95);
    const last = SCENE_STARTS[4];
    expect(frameAt(last + 0.5).wipe).toBeLessThan(-1);
    // Kata sudah utuh sebelum sapuan dimulai.
    expect(frameAt(last + MORPH_DURATIONS[4]).wipe).toBeLessThan(-1);
    expect(frameAt(last + 2.55).wipe).toBeGreaterThan(1);
    expect(frameAt(last + 2.55).dissolve).toBe(0);
    expect(frameAt(TOTAL_DURATION - 0.01).dissolve).toBeGreaterThan(0.95);
  });

  it("penghitung tampil sebelum kalimat dan hilang bersamanya", () => {
    const d = SCENE_DURATIONS[0];
    expect(counterOpacity(0.6, d)).toBeGreaterThan(0.95);
    expect(frameAt(0.6).caption).toBeLessThan(0.5);
    expect(counterOpacity(d - 0.02, d)).toBeLessThan(0.05);
  });

  it("arus deras saat kacau dan saat berpindah, pelan saat tenang", () => {
    const chaos = frameAt(0.2).flow;
    const calm = frameAt(SCENE_STARTS[3] + 2).flow;
    expect(chaos).toBeGreaterThan(calm * 4);
  });
});

describe("angka di layar", () => {
  it("format Indonesia: titik ribuan, koma desimal", () => {
    expect(formatId(38310.86, 2)).toBe("38.310,86");
    expect(formatId(2311.8, 1)).toBe("2.311,8");
    expect(formatId(0, 2)).toBe("0,00");
    expect(formatId(1234567, 0)).toBe("1.234.567");
  });

  it("penghitung berhenti tepat di angka naskah", () => {
    const [first, second] = OPENING_SCENES;
    expect(counterValue(first.counter!.value, first.counter!.decimals, 1)).toBe("38.310,86");
    expect(counterValue(second.counter!.value, second.counter!.decimals, 1)).toBe("2.311,8");
    expect(counterValue(first.counter!.value, 2, 0)).toBe("0,00");
    // Penghitung mencapai angkanya sebelum kalimat hilang.
    expect(frameAt(SCENE_STARTS[0] + SCENE_DURATIONS[0] - 0.6).count).toBeGreaterThan(0.995);
  });

  it("angka di kalimat sama dengan angka penghitung", () => {
    const s = OPENING_SCENES[1];
    expect(s.line).toContain(formatId(s.counter!.value, s.counter!.decimals));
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

  it("penyelaman mendarat tepat di peta kota", () => {
    // Satu titik Pontianak: di bentuk Kalbar diperbesar DIVE_ZOOM kali harus sama dengan di bentuk kota.
    const label = MAP.districts[3].label as [number, number];
    const onKalbar = toWorld(SHAPES.kalbarFrame, label[0], label[1]);
    const onCity = toWorld(SHAPES.cityFrame, label[0], label[1]);
    const zoomed = zoomedKalbar(onKalbar, DIVE_ZOOM, SHAPES.zoomFrom, SHAPES.zoomTo);
    expect(zoomed[0]).toBeCloseTo(onCity[0], 4);
    expect(zoomed[1]).toBeCloseTo(onCity[1], 4);
    // Tanpa pembesaran, bentuk Kalbar tidak bergeser.
    const same = zoomedKalbar(onKalbar, 1, SHAPES.zoomFrom, SHAPES.zoomTo);
    expect(same[0]).toBeCloseTo(onKalbar[0], 6);
  });

  it("kedua peta muat di layar (tinggi ±4,5 satuan dari ±6)", () => {
    for (const arr of [SHAPES.kalbar, SHAPES.city]) {
      let minY = Infinity;
      let maxY = -Infinity;
      for (let i = 0; i < N; i++) {
        minY = Math.min(minY, arr[i * 3 + 1]);
        maxY = Math.max(maxY, arr[i * 3 + 1]);
      }
      expect(maxY - minY).toBeGreaterThan(3.8);
      expect(maxY - minY).toBeLessThan(5.2);
    }
  });

  it("topeng huruf: semua titik di piksel huruf", () => {
    const mask = fakeMask();
    const pts = sampleMask(mask, 500, seeded(3));
    for (const [x, y] of pts) {
      const px = Math.floor((x + 0.5) * mask.width);
      const py = Math.floor((0.5 - y / (mask.height / mask.width)) * mask.height);
      expect(mask.data[py * mask.width + px]).toBe(1);
    }
  });

  it("sebagian garis saja tetap membentuk bola utuh (atas dan bawah)", () => {
    const part = Math.floor(N * 0.45);
    let top = 0;
    let bottom = 0;
    for (let i = 0; i < part; i++) {
      const y = SHAPES.calm[i * 3 + 1] - SHAPES.calmCenter[1];
      if (y > 0.8) top++;
      if (y < -0.8) bottom++;
    }
    expect(bottom / top).toBeGreaterThan(0.8);
    expect(bottom / top).toBeLessThan(1.25);
  });

  it("dapat diulang: benih sama, bentuk sama", () => {
    const again = buildOpeningShapes(MAP, fakeMask(), 200, seeded(7));
    const first = buildOpeningShapes(MAP, fakeMask(), 200, seeded(7));
    expect(Array.from(again.kalbar)).toEqual(Array.from(first.kalbar));
  });
});
