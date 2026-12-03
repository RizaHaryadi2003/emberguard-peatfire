import { describe, expect, it } from "vitest";
import { breath, inhaled } from "@/lib/model/haze";
import {
  ANGLE_MAX,
  ANGLE_MIN,
  FRAME_ANGLES,
  LARYNX,
  MEMBRANE,
  ROUTE_COUNT,
  frameSrc,
  gapOf,
  planBreath,
  routesAt,
} from "./airwayPlan";

describe("airwayPlan", () => {
  it("sudut render −40°…+40° tiap 5° dengan nama berkas yang cocok", () => {
    expect(ANGLE_MIN).toBe(-40);
    expect(ANGLE_MAX).toBe(40);
    expect(FRAME_ANGLES).toHaveLength(17);
    expect(frameSrc(-5)).toBe("/images/kabut-asap/putar/paru_m05.webp");
    expect(frameSrc(0)).toBe("/images/kabut-asap/putar/paru_p00.webp");
    expect(frameSrc(40)).toBe("/images/kabut-asap/putar/paru_p40.webp");
  });

  it("proyeksi 0° sama dengan ekspor gambar tegak lama (pintu laring)", () => {
    // Nilai dari world_to_camera_view Blender pada ekspor sebelumnya.
    expect(LARYNX.x).toBeCloseTo(0.5032, 3);
    expect(LARYNX.y).toBeCloseTo(0.2401, 3);
  });

  it("di semua sudut, jalur dimulai di pintu laring dan berada di dalam gambar", () => {
    expect(ROUTE_COUNT).toBeGreaterThan(100);
    for (const deg of [ANGLE_MIN, 0, ANGLE_MAX]) {
      for (const r of routesAt(deg)) {
        expect(Math.abs(r[0].x - LARYNX.x)).toBeLessThan(0.02);
        expect(Math.abs(r[0].y - LARYNX.y)).toBeLessThan(0.01);
        for (const p of r) {
          expect(p.x).toBeGreaterThanOrEqual(0);
          expect(p.x).toBeLessThanOrEqual(1);
          expect(p.y).toBeGreaterThanOrEqual(0);
          expect(p.y).toBeLessThanOrEqual(1);
        }
      }
    }
  });

  it("memutar ke kanan menggeser ujung ranting secara mendatar, bukan tegak", () => {
    const a = routesAt(0);
    const b = routesAt(20);
    let dx = 0;
    let dy = 0;
    for (let i = 0; i < a.length; i++) {
      const p = a[i][a[i].length - 1];
      const q = b[i][b[i].length - 1];
      dx += Math.abs(q.x - p.x);
      dy += Math.abs(q.y - p.y);
    }
    expect(dx).toBeGreaterThan(dy * 3);
  });

  it("jumlah butir yang punya lintasan sama dengan jumlah yang terhirup", () => {
    for (const mask of ["kain", "sintetis", "medis", "n95"] as const) {
      const fates = breath(mask);
      const plan = planBreath(fates, mask);
      expect(plan.filter((p) => p.lead).length).toBe(inhaled(fates));
      for (const p of plan) expect(p.route).toBeLessThan(ROUTE_COUNT);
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
