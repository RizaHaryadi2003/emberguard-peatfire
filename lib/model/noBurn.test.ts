import { describe, expect, it } from "vitest";
import {
  CLEAR_STEPS,
  EMBER_HOLD_HOURS,
  NEIGHBOR_RESPONSES,
  PILE_HEAT_HOURS,
  SEAL_YEARS,
  STEP_EFFORT,
  YARD_CHOICES,
  heatFormsEmber,
  heaviestStep,
  neighborOutcome,
  nextStep,
  stepSmoke,
  yardActDone,
  yardOutcome,
} from "./noBurn";

describe("babak 01: tumpukan daun", () => {
  it("angka bara mengikuti Usup dkk. (2004): 1–2 jam", () => {
    expect(EMBER_HOLD_HOURS).toEqual({ min: 1, max: 2 });
  });

  it("panas sebentar tidak membuat bara; panas satu jam atau lebih membuatnya", () => {
    expect(heatFormsEmber(0)).toBe(false);
    expect(heatFormsEmber(0.5)).toBe(false);
    expect(heatFormsEmber(1)).toBe(true);
    expect(heatFormsEmber(2)).toBe(true);
  });

  it("tumpukan yang dibakar memberi panas lebih lama dari ambang, jadi meninggalkan bara", () => {
    expect(PILE_HEAT_HOURS).toBeGreaterThanOrEqual(EMBER_HOLD_HOURS.max);
    expect(yardOutcome("bakar")).toEqual({ flame: true, heatHours: PILE_HEAT_HOURS, ember: true, smoke: true });
  });

  it("kompos dan angkut tidak memberi panas, nyala, asap, maupun bara", () => {
    for (const c of ["kompos", "angkut"] as const) {
      expect(yardOutcome(c)).toEqual({ flame: false, heatHours: 0, ember: false, smoke: false });
    }
  });

  it("babak lulus hanya bila bakar dan satu cara lain sudah dicoba", () => {
    expect(yardActDone([])).toBe(false);
    expect(yardActDone(["bakar"])).toBe(false);
    expect(yardActDone(["kompos", "angkut"])).toBe(false);
    expect(yardActDone(["kompos", "bakar"])).toBe(true);
    expect(yardActDone(["bakar", "angkut"])).toBe(true);
  });

  it("ada tepat tiga pilihan", () => {
    expect(YARD_CHOICES).toEqual(["bakar", "kompos", "angkut"]);
  });
});

describe("babak 02: langkah tanpa bakar", () => {
  it("urutan langkah petani Limbung", () => {
    expect(CLEAR_STEPS).toEqual(["tebas", "rencek", "timbun", "tanam"]);
  });

  it("tahap mencangkul (timbun dan padatkan) paling berat, dan hanya itu yang penuh", () => {
    expect(heaviestStep()).toBe("timbun");
    expect(STEP_EFFORT.timbun).toBe(1);
    for (const s of CLEAR_STEPS) {
      expect(STEP_EFFORT[s]).toBeGreaterThan(0);
      if (s !== "timbun") expect(STEP_EFFORT[s]).toBeLessThan(1);
    }
  });

  it("langkah berikutnya mengikuti urutan, lalu habis", () => {
    expect(nextStep(0)).toBe("tebas");
    expect(nextStep(3)).toBe("tanam");
    expect(nextStep(4)).toBeNull();
  });

  it("tidak ada asap tanpa bakar", () => {
    expect(stepSmoke()).toBe(false);
  });
});

describe("babak 03: tetangga", () => {
  it("diam: lahan terbakar dan esok ada asap", () => {
    const o = neighborOutcome("diam");
    expect(o.burned).toBe(true);
    expect(o.smokeNextDay).toBe(true);
    expect(o.asksHow || o.rtComes).toBe(false);
  });

  it("tegur: tetangga bertanya caranya, tanpa asap", () => {
    const o = neighborOutcome("tegur");
    expect(o.asksHow).toBe(true);
    expect(o.burned || o.smokeNextDay || o.rtComes).toBe(false);
  });

  it("lapor: RT datang, tanpa asap", () => {
    const o = neighborOutcome("lapor");
    expect(o.rtComes).toBe(true);
    expect(o.burned || o.smokeNextDay || o.asksHow).toBe(false);
  });

  it("semua akibat ditandai penalaran", () => {
    for (const r of NEIGHBOR_RESPONSES) expect(neighborOutcome(r).reasoning).toBe(true);
  });

  it("segel lahan terbakar 3–5 tahun (Perwa Pontianak)", () => {
    expect(SEAL_YEARS).toEqual({ min: 3, max: 5 });
  });
});
