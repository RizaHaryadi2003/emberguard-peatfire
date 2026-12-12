import { describe, expect, it } from "vitest";
import { NEAR_SURFACE_PX, nearestWithin, surfaceSamples, type ScreenPoint } from "./nearSurface";

const line: ScreenPoint[] = [
  { x: 100, y: 200, fraction: 0.1 },
  { x: 200, y: 200, fraction: 0.5 },
  { x: 300, y: 200, fraction: 0.9 },
];

describe("klik di dekat tepi permukaan", () => {
  it("memilih titik permukaan terdekat dalam batas jarak", () => {
    expect(nearestWithin(line, 205, 170, NEAR_SURFACE_PX.mouse)).toBe(0.5);
    expect(nearestWithin(line, 290, 225, NEAR_SURFACE_PX.mouse)).toBe(0.9);
  });

  it("tidak menyulut bila klik lebih jauh dari batas", () => {
    expect(nearestWithin(line, 200, 200 - NEAR_SURFACE_PX.mouse - 1, NEAR_SURFACE_PX.mouse)).toBeNull();
    expect(nearestWithin([], 0, 0, 100)).toBeNull();
  });

  it("batas sentuhan lebih longgar daripada tetikus", () => {
    const y = 200 - 45;
    expect(nearestWithin(line, 200, y, NEAR_SURFACE_PX.mouse)).toBeNull();
    expect(nearestWithin(line, 200, y, NEAR_SURFACE_PX.touch)).toBe(0.5);
  });

  it("titik contoh permukaan mencakup seluruh lebar bongkahan, di belakang bidang potong", () => {
    const pts = surfaceSamples();
    const fr = pts.map((p) => p.fraction);
    expect(Math.min(...fr)).toBeLessThan(0.05);
    expect(Math.max(...fr)).toBeGreaterThan(0.95);
    for (const p of pts) expect(p.z).toBeLessThanOrEqual(1e-9);
  });
});
