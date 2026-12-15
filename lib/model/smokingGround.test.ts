import { describe, expect, it } from "vitest";
import {
  DISCOVERY_HOURS,
  NEAR_CHOICES,
  NEAR_CORRECT,
  REPORT_CHOICES,
  SIGN_CHOICES,
  SMOKE_SPOT_M,
  advanceTo,
  aliveAfterInjection,
  burnedExtent,
  createEmberSim,
  emberAt,
  emberAtDiscovery,
  hiddenWidthRatio,
  nearOutcome,
  rekindleHoursAfterDouse,
  reportActDone,
  reportHours,
  reportOutcome,
  signCorrect,
} from "./smokingGround";

describe("Babak 01: asap tanpa api", () => {
  it("hanya satu tafsiran yang tepat: ada bara di bawahnya", () => {
    expect(SIGN_CHOICES.filter(signCorrect)).toEqual(["bara"]);
  });

  it("saat asap ditemukan, bara masih hidup dan sudah lebih lebar daripada titik asapnya", () => {
    const e = emberAtDiscovery();
    expect(e.hours).toBe(DISCOVERY_HOURS);
    expect(e.resurfaced).toBe(false);
    expect(e.width).toBeGreaterThan(SMOKE_SPOT_M * 3);
    expect(hiddenWidthRatio()).toBeGreaterThan(3);
  });

  it("bara sudah di bawah jangkauan siraman permukaan saat ditemukan", () => {
    expect(emberAtDiscovery().depth).toBeGreaterThan(0.25);
  });
});

describe("Babak 02: tanah rapuh dan seember air", () => {
  it("menjauh dan melapor satu-satunya tindakan yang tepat", () => {
    expect(NEAR_CHOICES.filter((c) => nearOutcome(c).correct)).toEqual([NEAR_CORRECT]);
  });

  it("menginjak membuat tanah di atas rongga runtuh, baranya tetap hidup", () => {
    const o = nearOutcome("injak");
    expect(o.collapse).toBe(true);
    expect(o.emberAlive).toBe(true);
  });

  it("seember air menghilangkan asap, tetapi bara naik lagi beberapa hari kemudian", () => {
    const h = rekindleHoursAfterDouse();
    expect(h).not.toBeNull();
    // Bukan sesaat, bukan berbulan-bulan: berhari-hari (G).
    expect(h!).toBeGreaterThan(24);
    expect(h!).toBeLessThan(7 * 24);
    const o = nearOutcome("siram");
    expect(o.smokeGone).toBe(true);
    expect(o.emberAlive).toBe(true);
    expect(o.returnDays).toBeGreaterThanOrEqual(1);
  });

  it("hanya petugas yang menyuntikkan air ke dalam tanah", () => {
    expect(NEAR_CHOICES.filter((c) => nearOutcome(c).injected)).toEqual(["menjauh"]);
  });

  it("air yang disuntikkan sampai ke bara memadamkannya, berbeda dengan seember air", () => {
    expect(aliveAfterInjection()).toBe(false);
  });
});

describe("model untuk gambar 3D", () => {
  it("memajukan model per jam memberi bara yang sama dengan logika modul", () => {
    const sim = createEmberSim();
    advanceTo(sim, DISCOVERY_HOURS);
    expect(sim.stats.burnedWidth).toBeCloseTo(emberAt(DISCOVERY_HOURS).width, 6);
    // Model yang dipakai ulang lewat reset tetap memberi hasil yang sama.
    createEmberSim(sim);
    advanceTo(sim, DISCOVERY_HOURS);
    expect(sim.stats.burnedWidth).toBeCloseTo(emberAt(DISCOVERY_HOURS).width, 6);
  });

  it("batas daerah terbakar selebar lebar bara pada model", () => {
    const sim = createEmberSim();
    advanceTo(sim, DISCOVERY_HOURS);
    const e = burnedExtent(sim)!;
    expect(e.right - e.left).toBeGreaterThanOrEqual(sim.stats.burnedWidth - 1e-6);
    expect(e.right - e.left).toBeLessThan(sim.stats.burnedWidth + 0.2);
    expect(e.depth).toBeGreaterThan(0.25);
  });
});

describe("Babak 03: kapan melapor", () => {
  it("makin lambat melapor, makin lambat laporan diterima", () => {
    const hours = REPORT_CHOICES.map(reportHours);
    expect(hours[0]).toBe(DISCOVERY_HOURS);
    expect(hours[1]).toBeGreaterThan(hours[0]);
    expect(hours[2]).toBeGreaterThan(hours[1]);
  });

  it("makin lambat melapor, makin lebar bara yang harus dipadamkan", () => {
    const widths = REPORT_CHOICES.map((c) => reportOutcome(c).width);
    expect(widths[1]).toBeGreaterThan(widths[0]);
    expect(widths[2]).toBeGreaterThan(widths[1]);
  });

  it("menunggu sampai ada api berarti bara sudah naik ke permukaan", () => {
    expect(reportOutcome("tunggu").resurfaced).toBe(true);
    expect(reportOutcome("sekarang").resurfaced).toBe(false);
    expect(reportOutcome("tunggu").daysAfterDiscovery).toBeGreaterThanOrEqual(2);
  });

  it("lulus setelah melapor sekarang dibandingkan dengan pilihan yang lebih lambat", () => {
    expect(reportActDone([])).toBe(false);
    expect(reportActDone(["sekarang"])).toBe(false);
    expect(reportActDone(["besok", "tunggu"])).toBe(false);
    expect(reportActDone(["tunggu", "sekarang"])).toBe(true);
  });
});

describe("angka di kamus sama dengan model", () => {
  it("±6 kali, ±3 hari, dan ±2 kali dihitung dari model", async () => {
    const { tanahBerasap } = await import("@/config/i18n/id/modul/tanah-berasap");
    const [a1, a2, a3] = tanahBerasap.acts;
    expect(a1.fact.value).toBe(`±${Math.round(hiddenWidthRatio())} kali`);
    expect(a2.fact.value).toBe(`±${nearOutcome("siram").returnDays} hari`);
    const ratio = reportOutcome("tunggu").width / reportOutcome("sekarang").width;
    expect(a3.fact.value).toBe(`±${Math.round(ratio)} kali`);
  });
});
