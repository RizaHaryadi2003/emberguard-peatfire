import { describe, expect, it } from "vitest";
import { EMERGE, clipWeights, commaFadeStart, cycleTime, emergeScale, flapClipTime, glideBlend, pickBirdModel, tailOpen, tailSteer } from "./introBird";

describe("posisi klip", () => {
  it("satu putaran fase = satu klip penuh; fase negatif tetap di dalam klip", () => {
    expect(flapClipTime(0, 1)).toBe(0);
    expect(flapClipTime(Math.PI, 1)).toBeCloseTo(0.5, 9);
    expect(flapClipTime(-Math.PI / 2, 1)).toBeCloseTo(0.75, 9);
    expect(cycleTime(4.5, 2)).toBeCloseTo(0.5, 9);
    expect(cycleTime(-0.5, 2)).toBeCloseTo(1.5, 9);
  });
});

describe("kemunculan dari koma", () => {
  it("mulai 40% dan membesar dengan ease-out sampai penuh di akhir unfold", () => {
    expect(emergeScale(0)).toBeCloseTo(0.4, 9);
    expect(emergeScale(EMERGE.unfold)).toBe(1);
    expect(emergeScale(99)).toBe(1);
    // Ease-out: separuh waktu pertama menempuh lebih dari separuh pertumbuhan.
    expect(emergeScale(EMERGE.unfold / 2)).toBeGreaterThan(0.7);
    let prev = 0;
    for (let u = 0; u <= EMERGE.unfold; u += 0.05) {
      const s = emergeScale(u);
      expect(s).toBeGreaterThanOrEqual(prev);
      prev = s;
    }
  });

  it("koma mulai memudar saat skala burung ≥ 30%", () => {
    expect(commaFadeStart()).toBe(0);
    const t = commaFadeStart(0.1);
    expect(emergeScale(t, 0.1)).toBeCloseTo(EMERGE.commaFadeScale, 6);
    expect(emergeScale(t - 0.01, 0.1)).toBeLessThan(EMERGE.commaFadeScale);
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

describe("pilihan model", () => {
  it("GLB bila termuat; rig lama bila belum termuat atau gagal", () => {
    expect(pickBirdModel({ glbReady: true, glbFailed: false })).toBe("glb");
    expect(pickBirdModel({ glbReady: false, glbFailed: false })).toBe("rig");
    expect(pickBirdModel({ glbReady: false, glbFailed: true })).toBe("rig");
    expect(pickBirdModel({ glbReady: true, glbFailed: true })).toBe("rig");
  });
});
