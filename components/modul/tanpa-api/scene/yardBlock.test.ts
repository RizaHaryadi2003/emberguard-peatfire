import { describe, expect, it } from "vitest";
import { WATER_LIMIT_M } from "@/lib/model/drainage";
import { BURN_END, BURN_SECONDS, DRY_WATER_M, EMBER_DEPTH_M, SHOWN_DEPTH_M, burnFrame, compostFrame, haulFrame } from "./yardBlock";

describe("lini waktu pembakaran tumpukan", () => {
  it("sebelum dinyalakan tidak ada nyala maupun bara", () => {
    const f = burnFrame(-1);
    expect(f.flame).toBe(0);
    expect(f.ember).toBe(0);
  });

  it("nyala padam sebelum bara selesai turun", () => {
    const mid = burnFrame(4);
    expect(mid.flame).toBe(0);
    expect(mid.ember).toBeGreaterThan(0);
    expect(mid.ember).toBeLessThan(1);
  });

  it("nyala sempat menyala penuh", () => {
    expect(burnFrame(1.5).flame).toBe(1);
  });

  it("akhirnya: nyala padam, bara penuh, asap tipis tetap ada", () => {
    expect(BURN_END.flame).toBe(0);
    expect(BURN_END.ember).toBe(1);
    expect(BURN_END.char).toBe(1);
    expect(BURN_END.smoke).toBeGreaterThan(0);
    expect(burnFrame(BURN_SECONDS).ember).toBe(1);
  });

  it("label 1–2 jam muncul saat nyala masih ada", () => {
    expect(burnFrame(1.2).heatLabel).toBe(true);
    expect(burnFrame(1.2).flame).toBeGreaterThan(0);
  });
});

describe("kompos dan angkut", () => {
  it("berjalan dari 0 sampai 1", () => {
    expect(compostFrame(0)).toBe(0);
    expect(compostFrame(10)).toBe(1);
    expect(haulFrame(0)).toEqual({ bag: 0, away: 0 });
    expect(haulFrame(10)).toEqual({ bag: 1, away: 1 });
  });

  it("karung baru dibawa pergi sesudah tumpukannya masuk", () => {
    const f = haulFrame(1);
    expect(f.bag).toBe(1);
    expect(f.away).toBe(0);
  });
});

describe("ukuran penampang", () => {
  it("muka air kemarau di bawah batas 40 cm dan masih terlihat di penampang", () => {
    expect(DRY_WATER_M).toBeGreaterThan(WATER_LIMIT_M);
    expect(DRY_WATER_M).toBeLessThan(SHOWN_DEPTH_M);
  });

  it("bara turun di dalam penampang", () => {
    expect(EMBER_DEPTH_M).toBeLessThan(SHOWN_DEPTH_M);
  });
});
