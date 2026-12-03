import { describe, expect, it } from "vitest";
import * as THREE from "three";
import { breath, inhaled } from "@/lib/model/haze";
import {
  LARYNX,
  LUNG_CAMERA,
  MEMBRANE,
  ROUTE_COUNT,
  TURN_STEP,
  TURN_STEP_SMALL,
  frameSrc,
  gapOf,
  isClearZone,
  larynxShift,
  planBreath,
  project,
  routesAt,
  toThree,
} from "./airwayPlan";

describe("airwayPlan", () => {
  it("putaran penuh 360° dengan langkah yang membagi habis dan nama berkas terbungkus", () => {
    expect(360 % TURN_STEP).toBe(0);
    expect(TURN_STEP_SMALL % TURN_STEP).toBe(0);
    expect(frameSrc(0)).toBe("/images/kabut-asap/putar/paru_000.webp");
    expect(frameSrc(27)).toBe("/images/kabut-asap/putar/paru_027.webp");
    expect(frameSrc(-3)).toBe("/images/kabut-asap/putar/paru_357.webp");
    expect(frameSrc(372, true)).toBe("/images/kabut-asap/putar-hp/paru_012.webp");
  });

  it("proyeksi 0° sama dengan ekspor gambar tegak lama (pintu laring)", () => {
    // Nilai dari world_to_camera_view Blender pada ekspor sebelumnya.
    expect(LARYNX.x).toBeCloseTo(0.5032, 3);
    expect(LARYNX.y).toBeCloseTo(0.2401, 3);
  });

  it("di semua sudut, jalur dimulai di pintu laring dan berada di dalam gambar", () => {
    expect(ROUTE_COUNT).toBeGreaterThan(100);
    for (const deg of [0, 90, 180, 270]) {
      for (const r of routesAt(deg)) {
        expect(Math.abs(r[0].x - (LARYNX.x + larynxShift(deg)))).toBeLessThan(0.001);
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

  it("butir udara tersebar di seluruh bidang (bukan hanya di atas), di luar lajur masker", () => {
    const field = { x0: -0.1, x1: 1.1, y0: 0, y1: 1 };
    const plan = planBreath(breath("kain"), "kain", field);
    const below = plan.filter((p) => p.home.y > 0.5).length;
    expect(below).toBeGreaterThan(plan.length * 0.3);
    for (const p of plan) {
      expect(isClearZone(p.home)).toBe(false);
      expect(p.home.x).toBeGreaterThanOrEqual(field.x0);
      expect(p.home.x).toBeLessThanOrEqual(field.x1);
    }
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

  it("kamera three.js dari ekspor memproyeksikan titik 3D sama dengan rumus web (model tepat di bawah butir)", () => {
    const cam = new THREE.PerspectiveCamera(LUNG_CAMERA.fovDeg, LUNG_CAMERA.aspect, 0.1, 100);
    cam.position.set(...LUNG_CAMERA.position);
    cam.up.set(...LUNG_CAMERA.up);
    cam.lookAt(...LUNG_CAMERA.target);
    cam.updateMatrixWorld();
    const group = new THREE.Group();
    for (const deg of [0, 47, 180, 301]) {
      group.rotation.y = (deg * Math.PI) / 180;
      group.updateMatrixWorld();
      for (const p of [[0.3, -0.2, 0.9], [-0.8, 0.4, -0.5], [0, -0.07, 1.4]] as [number, number, number][]) {
        const q = new THREE.Vector3(...toThree(p)).applyMatrix4(group.matrixWorld).project(cam);
        const ref = project(p, deg);
        expect((q.x + 1) / 2).toBeCloseTo(ref.x, 4);
        expect((1 - q.y) / 2).toBeCloseTo(ref.y, 4);
      }
    }
  });
});
