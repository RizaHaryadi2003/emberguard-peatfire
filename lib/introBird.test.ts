import { describe, expect, it } from "vitest";
import {
  EMERGE,
  clipWeights,
  cycleTime,
  easeInTime,
  emergeSampler,
  emergeScale,
  emergeStartScale,
  flapClipTime,
  flapPhase,
  flapStartPhase,
  flightLength,
  glideBlend,
  pickBirdModel,
  tailOpen,
  tailSteer,
} from "./introBird";
import { DEPTH_K, angleDelta, attitudeAlong } from "./bird3d";
import { orbitKeys, positionAt, sampleFlight, sweepKeys, type FlightLayout } from "./introFlight";

const L: FlightLayout = { vw: 1440, vh: 900, textW: 560, textH: 105, birdFront: 100, birdBack: 85, comma: { x: 288, y: 30 } };
const sweepAt = sweepKeys(L)[0].t;

/** Turunan numerik. */
const deriv = (f: (x: number) => number, x: number, h = 1e-4) => (f(x + h) - f(x - h)) / (2 * h);

describe("easeInTime: berangkat dari diam di koma", () => {
  it("mulai dari nol dengan kecepatan nol, lalu kecepatan penuh tepat di akhir ramp", () => {
    expect(easeInTime(0)).toBe(0);
    expect(deriv(easeInTime, 1e-3)).toBeLessThan(1e-4);
    expect(deriv(easeInTime, EMERGE.ramp)).toBeCloseTo(1, 3);
    expect(deriv(easeInTime, EMERGE.ramp + 1)).toBeCloseTo(1, 6);
  });

  it("bersambung dan selalu naik", () => {
    const r = EMERGE.ramp;
    expect(easeInTime(r - 1e-9)).toBeCloseTo(easeInTime(r + 1e-9), 6);
    let prev = -1;
    for (let u = 0; u <= r + 1; u += 0.01) {
      const t = easeInTime(u);
      expect(t).toBeGreaterThanOrEqual(prev);
      prev = t;
    }
  });

  it("memperpanjang pembuka tidak lebih dari ±1 detik", () => {
    const end = sweepKeys(L).at(-1)!.t;
    const extra = flightLength(end) - end;
    expect(extra).toBeCloseTo(EMERGE.ramp / 2, 9);
    expect(extra).toBeLessThanOrEqual(1.0);
    expect(easeInTime(flightLength(end))).toBeCloseTo(end, 9);
  });

  it("selama unfold burung bergerak pelan, lalu kecepatan di layar bersambung mulus", () => {
    const keys = orbitKeys(L);
    const screen = (u: number) => positionAt(keys, easeInTime(u));
    const speed = (u: number) => {
      const h = 1e-3;
      const a = screen(u - h);
      const b = screen(u + h);
      return Math.hypot(b.x - a.x, b.y - a.y) / (2 * h);
    };
    // Kecepatan awal nol, dan selama unfold lebih lambat daripada lintasan biasa.
    expect(speed(1e-3)).toBeLessThan(1);
    const normal = (t: number) => {
      const h = 1e-3;
      const a = positionAt(keys, t - h);
      const b = positionAt(keys, t + h);
      return Math.hypot(b.x - a.x, b.y - a.y) / (2 * h);
    };
    for (let u = 0.01; u < EMERGE.unfold; u += 0.05) expect(speed(u)).toBeLessThan(normal(easeInTime(u)));
    // Tidak ada sentakan: kecepatan di kedua sisi akhir ramp sama.
    expect(Math.abs(speed(EMERGE.ramp - 0.002) / speed(EMERGE.ramp + 0.002) - 1)).toBeLessThan(0.01);
  });
});

describe("emergeSampler: berbalik halus sesudah naik dari koma", () => {
  const layouts: FlightLayout[] = [
    L,
    { vw: 1280, vh: 800, textW: 480, textH: 95, birdFront: 90, birdBack: 80, comma: { x: 247, y: 27 } },
    { vw: 1920, vh: 1080, textW: 610, textH: 128, birdFront: 100, birdBack: 85, comma: { x: 314, y: 37 } },
  ];
  const yawSpeedMax = (keys: ReturnType<typeof orbitKeys>, wrap: boolean) => {
    const base = (t: number) => sampleFlight(keys, t);
    const s = wrap ? emergeSampler(base, DEPTH_K) : base;
    let prev = attitudeAlong(s, 0).att.yaw;
    let max = 0;
    for (let u = 1 / 120; u < 2.4; u += 1 / 120) {
      const yaw = attitudeAlong(s, easeInTime(u)).att.yaw;
      max = Math.max(max, Math.abs(angleDelta(prev, yaw)) * 120);
      prev = yaw;
    }
    return max;
  };

  it("tanpa pembungkus rangkong berbalik mendadak (alasan pembungkus ada)", () => {
    expect(yawSpeedMax(orbitKeys(L), false)).toBeGreaterThan(50);
  });

  it("dengan pembungkus laju putar tetap wajar di berbagai ukuran layar", () => {
    for (const l of layouts) expect(yawSpeedMax(orbitKeys(l), true)).toBeLessThan(6);
  });

  it("muncul menghadap penonton, dan sesudah memudar sikap sama dengan lintasan asli", () => {
    const keys = orbitKeys(L);
    const base = (t: number) => sampleFlight(keys, t);
    const yaw0 = attitudeAlong(emergeSampler(base, DEPTH_K), 0).att.yaw;
    expect(Math.abs(angleDelta(yaw0, -Math.PI / 2))).toBeLessThan(0.3);
    const t = EMERGE.turnFade[1] + 0.2;
    expect(attitudeAlong(emergeSampler(base, DEPTH_K), t)).toEqual(attitudeAlong(base, t));
  });
});

describe("kepakan sesudah unfold", () => {
  it("fase kepakan sama seperti di IntroSplash lama", () => {
    expect(flapPhase(0, sweepAt)).toBe(0);
    expect(flapPhase(1, sweepAt)).toBeCloseTo(2 * Math.PI * 2.4, 9);
    // Melambat saat menyapu, tetapi tetap bersambung.
    expect(flapPhase(sweepAt + 0.2 + 1e-9, sweepAt)).toBeCloseTo(flapPhase(sweepAt + 0.2 - 1e-9, sweepAt), 6);
  });

  it("klip flap mulai dari bingkai pertamanya tepat saat unfold selesai", () => {
    const t = easeInTime(EMERGE.unfold);
    expect(flapClipTime(flapPhase(t, sweepAt) - flapStartPhase(sweepAt), 1)).toBeCloseTo(0, 9);
  });

  it("satu putaran fase = satu klip penuh; fase negatif tetap di dalam klip", () => {
    expect(flapClipTime(Math.PI, 1)).toBeCloseTo(0.5, 9);
    expect(flapClipTime(-Math.PI / 2, 1)).toBeCloseTo(0.75, 9);
    expect(cycleTime(4.5, 2)).toBeCloseTo(0.5, 9);
    expect(cycleTime(-0.5, 2)).toBeCloseTo(1.5, 9);
  });
});

describe("bobot klip", () => {
  it("unfold berbobot 1 sendirian sampai selesai", () => {
    for (const p of [0, 0.3, 0.999]) for (const g of [0, 0.5, 1]) expect(clipWeights(p, g)).toEqual({ unfold: 1, flap: 0, glide: 0 });
  });

  it("flap + glide selalu berjumlah 1 sesudah unfold", () => {
    for (let g = -0.5; g <= 1.5; g += 0.05) {
      const w = clipWeights(1, g);
      expect(w.unfold).toBe(0);
      expect(w.flap + w.glide).toBeCloseTo(1, 12);
      expect(w.flap).toBeGreaterThanOrEqual(0);
      expect(w.glide).toBeGreaterThanOrEqual(0);
    }
  });

  it("meluncur baru berbaur perlahan sesudah unfold", () => {
    expect(glideBlend(1, 0)).toBe(0);
    expect(glideBlend(1, EMERGE.glideFade / 2)).toBeCloseTo(0.5, 9);
    expect(glideBlend(0.7, EMERGE.glideFade)).toBeCloseTo(0.7, 9);
  });
});

describe("ekor", () => {
  it("bukaan kipas 0..1, melebar saat berbelok atau meluncur", () => {
    expect(tailOpen(0, 0)).toBe(0);
    expect(tailOpen(0.8, 0)).toBeCloseTo(0.5, 9);
    expect(tailOpen(0, 1)).toBeCloseTo(0.6, 9);
    expect(tailOpen(-10, 1)).toBe(1);
  });

  it("kemudi ekor kecil dan dibatasi", () => {
    expect(tailSteer(0, 0)).toEqual({ x: 0, y: -0 });
    expect(tailSteer(10, -10)).toEqual({ x: 0.35, y: 0.25 });
    expect(tailSteer(-10, 10)).toEqual({ x: -0.35, y: -0.25 });
  });
});

describe("kemunculan dari koma", () => {
  it("mulai seukuran koma, lalu membesar halus ke ukuran penuh", () => {
    const s0 = emergeStartScale(124, 177);
    expect(s0).toBeGreaterThan(0.05);
    expect(s0).toBeLessThan(0.5);
    expect(emergeScale(0, s0)).toBeCloseTo(s0, 9);
    expect(emergeScale(EMERGE.unfold, s0)).toBe(1);
    expect(emergeScale(99, s0)).toBe(1);
    let prev = 0;
    for (let u = 0; u <= EMERGE.unfold; u += 0.05) {
      const s = emergeScale(u, s0);
      expect(s).toBeGreaterThanOrEqual(prev);
      prev = s;
    }
  });
});

describe("pilihan model", () => {
  it("GLB bila termuat; rig lama bila belum termuat atau gagal", () => {
    expect(pickBirdModel({ glbReady: true, glbFailed: false })).toBe("glb");
    expect(pickBirdModel({ glbReady: false, glbFailed: false })).toBe("rig");
    expect(pickBirdModel({ glbReady: false, glbFailed: true })).toBe("rig");
    expect(pickBirdModel({ glbReady: true, glbFailed: true })).toBe("rig");
  });
});
