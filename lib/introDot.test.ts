import { describe, expect, it } from "vitest";
import { CURSOR, DOT, DOT_FALL_AT, DOT_IMPACTS, DOT_R, DOT_SEQUENCE, REST_X, dotBounce } from "./introDot";

const DROP = -DOT_R - CURSOR.top;

describe("titik memantul", () => {
  it("jatuh dari puncak kursor lalu memantul tiga kali: 100%, 35%, 12%", () => {
    expect(DOT_IMPACTS).toHaveLength(3);
    // Puncak tiap lompatan sesudah sentuhan.
    const peaks: number[] = [];
    for (let i = 0; i < DOT_IMPACTS.length - 1; i++) {
      let top = 0;
      for (let t = DOT_IMPACTS[i].t; t < DOT_IMPACTS[i + 1].t; t += 1 / 1000) top = Math.max(top, -dotBounce(t).y - DOT_R * dotBounce(t).sy);
      peaks.push(top / DROP);
    }
    expect(peaks[0]).toBeCloseTo(0.35, 2);
    expect(peaks[1]).toBeCloseTo(0.12, 2);
    expect(-dotBounce(0).y - DOT_R * dotBounce(0).sy).toBeCloseTo(DROP, 6);
  });

  it("jatuh dan memantul tepat 1,2 s, lalu diam 0,4 s", () => {
    expect(DOT_IMPACTS.at(-1)!.t).toBeCloseTo(DOT.bounceDur, 9);
    expect(DOT_SEQUENCE - DOT_FALL_AT).toBeCloseTo(1.6, 9);
    const rest = dotBounce(DOT.bounceDur + DOT.rest);
    expect(rest.x).toBeCloseTo(REST_X, 9);
    expect(rest.y).toBeCloseTo(-DOT_R, 3);
    expect(rest.sy).toBeCloseTo(1, 3);
  });

  it("tidak pernah menembus garis dasar dan luasnya tetap (sx · sy = 1)", () => {
    for (let t = 0; t <= DOT.bounceDur + DOT.rest; t += 1 / 500) {
      const s = dotBounce(t);
      expect(s.y + DOT_R * s.sy).toBeLessThanOrEqual(1e-9);
      expect(s.sx * s.sy).toBeCloseTo(1, 9);
    }
  });

  it("memipih halus saat menyentuh, makin lemah tiap pantulan, tanpa lompatan antarbingkai", () => {
    const squash = DOT_IMPACTS.map((h) => dotBounce(h.t).sy);
    expect(squash[0]).toBeLessThan(0.9);
    expect(squash[1]).toBeGreaterThan(squash[0]);
    expect(squash[2]).toBeGreaterThan(squash[1]);
    let prev = dotBounce(0);
    for (let t = 1 / 120; t <= DOT.bounceDur + DOT.rest; t += 1 / 120) {
      const s = dotBounce(t);
      expect(Math.abs(s.sy - prev.sy)).toBeLessThan(0.12);
      expect(Math.abs(s.y - prev.y)).toBeLessThan(DROP * 0.12);
      prev = s;
    }
  });
});
