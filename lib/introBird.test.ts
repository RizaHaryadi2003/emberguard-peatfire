import { describe, expect, it } from "vitest";
import {
  EMERGE,
  clipWeights,
  cycleTime,
  dotScale,
  dotShrinkStart,
  emergeProgress,
  emergeScale,
  emergeStartScale,
  emergeWings,
  flapClipTime,
  glideBlend,
  pickBirdModel,
  tailOpen,
  tailSteer,
} from "./introBird";

describe("posisi klip", () => {
  it("satu putaran fase = satu klip penuh; fase negatif tetap di dalam klip", () => {
    expect(flapClipTime(0, 1)).toBe(0);
    expect(flapClipTime(Math.PI, 1)).toBeCloseTo(0.5, 9);
    expect(flapClipTime(-Math.PI / 2, 1)).toBeCloseTo(0.75, 9);
    expect(cycleTime(4.5, 2)).toBeCloseTo(0.5, 9);
    expect(cycleTime(-0.5, 2)).toBeCloseTo(1.5, 9);
  });
});

describe("titik menjadi burung", () => {
  it("tumbuh dengan ease-in-out dari ukuran titik ke ukuran penuh", () => {
    const s0 = emergeStartScale(7.9, 92, 0.5);
    // Seluruh siluet muat di dalam titik.
    expect(92 * 0.5 * s0).toBeCloseTo(0.95 * 7.9, 6);
    expect(emergeScale(0, s0)).toBeCloseTo(s0, 9);
    expect(emergeScale(EMERGE.unfold, s0)).toBe(1);
    // Ease-in-out di skala logaritmik: pertumbuhan relatif tiap 1/60 s merata (< 3%).
    for (let u = 1 / 60; u <= EMERGE.unfold; u += 1 / 60) expect(emergeScale(u, s0) / emergeScale(u - 1 / 60, s0)).toBeLessThan(1.03);
    // Ease-in-out: pelan di awal dan akhir, simetris di tengah.
    expect(emergeProgress(0.1 * EMERGE.unfold)).toBeLessThan(0.05);
    expect(emergeProgress(0.5 * EMERGE.unfold)).toBeCloseTo(0.5, 9);
    expect(emergeProgress(0.9 * EMERGE.unfold)).toBeGreaterThan(0.95);
    let prev = 0;
    for (let u = 0; u <= EMERGE.unfold; u += 0.02) {
      const s = emergeScale(u, s0);
      expect(s).toBeGreaterThanOrEqual(prev);
      prev = s;
    }
  });

  it("lama peralihan 1,8–2,2 s; putaran ke arah terbang sedikit lebih panjang", () => {
    expect(EMERGE.unfold).toBeGreaterThanOrEqual(1.8);
    expect(EMERGE.unfold).toBeLessThanOrEqual(2.2);
    expect(EMERGE.turn).toBeGreaterThanOrEqual(EMERGE.unfold);
    // Sayap selesai membuka tepat di akhir peralihan, mulai sedikit sesudah awal.
    expect(emergeWings(EMERGE.wingDelay)).toBe(0);
    expect(emergeWings(EMERGE.unfold)).toBe(1);
  });

  it("titik baru menyusut setelah tertutup inti badan, lalu habis dalam ±0,25 s", () => {
    const s0 = emergeStartScale(7.9, 92, 0.5);
    const at = dotShrinkStart(s0, 7.9, 25, 0.5);
    expect(at).toBeGreaterThan(0);
    expect(at).toBeLessThan(EMERGE.unfold);
    expect(25 * 0.5 * emergeScale(at, s0)).toBeCloseTo(EMERGE.dotCoverage * 7.9, 4);
    expect(dotScale(at - 0.01, at)).toBe(1);
    expect(dotScale(at + EMERGE.dotShrink / 2, at)).toBeCloseTo(0.5, 9);
    expect(dotScale(at + EMERGE.dotShrink, at)).toBe(0);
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
    expect(tailOpen(0, 1)).toBeCloseTo(0.15, 9);
    expect(tailOpen(-10, 1)).toBe(1);
  });

  it("kemudi ekor kecil dan dibatasi", () => {
    expect(tailSteer(0, 0)).toEqual({ x: 0, y: -0 });
    expect(tailSteer(10, -10)).toEqual({ x: 0.35, y: 0.25 });
    expect(tailSteer(-10, 10)).toEqual({ x: -0.35, y: -0.25 });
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
