import { describe, expect, it } from "vitest";
import { breath, inhaled } from "@/lib/model/haze";
import { LARYNX, MEMBRANE, ROUTES, gapOf, planBreath } from "./airwayPlan";

describe("airwayPlan", () => {
  it("jalur ekspor Blender dimulai di pintu laring dan berada di dalam gambar", () => {
    expect(ROUTES.length).toBeGreaterThan(100);
    for (const r of ROUTES) {
      expect(r[0].x).toBeCloseTo(LARYNX.x, 3);
      expect(r[0].y).toBeCloseTo(LARYNX.y, 3);
      for (const p of r) {
        expect(p.x).toBeGreaterThanOrEqual(0);
        expect(p.x).toBeLessThanOrEqual(1);
        expect(p.y).toBeGreaterThanOrEqual(0);
        expect(p.y).toBeLessThanOrEqual(1);
      }
    }
  });

  it("jumlah butir yang punya lintasan sama dengan jumlah yang terhirup", () => {
    for (const mask of ["kain", "sintetis", "medis", "n95"] as const) {
      const fates = breath(mask);
      const plan = planBreath(fates, mask);
      expect(plan.filter((p) => p.path).length).toBe(inhaled(fates));
    }
  });

  it("butir yang lolos berakhir di ujung salah satu jalur saluran napas", () => {
    const plan = planBreath(breath("kain"), "kain");
    const tips = new Set(ROUTES.map((r) => `${r[r.length - 1].x},${r[r.length - 1].y}`));
    for (const p of plan) {
      if (!p.path) continue;
      const end = p.path[p.path.length - 1];
      expect(tips.has(`${end.x},${end.y}`)).toBe(true);
    }
  });

  it("butir lewat celah bertemu masker di tepi luar, butir lewat kain di badan masker", () => {
    const fates = breath("medis");
    const plan = planBreath(fates, "medis");
    const gap = gapOf("medis");
    fates.forEach((f, i) => {
      const off = Math.abs(plan[i].meet.x - MEMBRANE.cx) / MEMBRANE.rx;
      if (f === "celah") expect(off).toBeGreaterThan(1 - gap);
      else expect(off).toBeLessThan(1 - gap);
    });
  });
});
