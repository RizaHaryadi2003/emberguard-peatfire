import { describe, expect, it } from "vitest";
import * as THREE from "three";
import { BASE_Y, BLOCK_LENGTH, CANAL_BED_Y, CANAL_WIDTH } from "./longSection";
import { ROUND_R, edgeWarp, roundPoint } from "./roundBlock";

const L = BLOCK_LENGTH / 2;

describe("bongkahan bersudut membulat", () => {
  it("titik di tengah bidang tidak berpindah", () => {
    const p = new THREE.Vector3(0, -10, 0);
    expect(roundPoint(p.clone()).distanceTo(p)).toBeLessThan(1e-9);
    const top = new THREE.Vector3(5, 0, -10);
    expect(roundPoint(top.clone()).distanceTo(top)).toBeLessThan(1e-9);
  });

  it("rusuk atas dinding tanah dibulatkan ke dalam dan ke bawah", () => {
    const p = roundPoint(new THREE.Vector3(0, 0, 0));
    expect(p.y).toBeLessThan(0);
    expect(p.z).toBeLessThan(0);
    expect(Math.hypot(p.y + ROUND_R, p.z + ROUND_R)).toBeCloseTo(ROUND_R, 6);
  });

  it("tanah dasar di bawah kanal dan ujung lahan tetap menyambung", () => {
    // Ujung lahan di bawah dasar kanal, tepat di garis dinding: tidak bergeser.
    const p = new THREE.Vector3(L, (CANAL_BED_Y + BASE_Y) / 2, 0);
    expect(roundPoint(p.clone()).distanceTo(p)).toBeLessThan(1e-9);
    // Pojok depan tanah dasar membulat.
    const c = roundPoint(new THREE.Vector3(L, (CANAL_BED_Y + BASE_Y) / 2, CANAL_WIDTH));
    expect(c.x).toBeLessThan(L);
    expect(c.z).toBeLessThan(CANAL_WIDTH);
  });

  it("pembagian rapat di tepi tetap berurutan dan berujung 0 dan 1", () => {
    expect(edgeWarp(0)).toBeCloseTo(0, 9);
    expect(edgeWarp(1)).toBeCloseTo(1, 9);
    let prev = -1;
    for (let i = 0; i <= 100; i++) {
      const v = edgeWarp(i / 100);
      expect(v).toBeGreaterThan(prev);
      prev = v;
    }
  });
});
