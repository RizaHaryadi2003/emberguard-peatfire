import { describe, expect, it } from "vitest";
import * as THREE from "three";
import { BASE_Y, BLOCK_D, BLOCK_W } from "./yardBlock";
import { PERIMETER, SHOULDER_IN, createBottomCap, createTopSurface, createWallSlice, rimAt, wallInset } from "./yardSlab";

const W = BLOCK_W / 2;

describe("bongkahan halaman bersudut membulat", () => {
  it("keliling tapak bersambung tanpa loncatan", () => {
    let prev = rimAt(0);
    for (let i = 1; i <= 2000; i++) {
      const p = rimAt((i / 2000) * PERIMETER);
      expect(Math.hypot(p.x - prev.x, p.z - prev.z)).toBeLessThan((PERIMETER / 2000) * 1.01 + 1e-6);
      prev = p;
    }
  });

  it("dinding tidak pernah menonjol keluar dari tapak, dan masuk di bahu atas", () => {
    for (let i = 0; i < 400; i++) {
      const s = (i / 400) * PERIMETER;
      for (let y = 0; y >= BASE_Y; y -= 0.37) expect(wallInset(s, y)).toBeGreaterThanOrEqual(0);
      expect(wallInset(s, 0)).toBeCloseTo(SHOULDER_IN, 6);
    }
  });

  it("muka dinding menghadap keluar", () => {
    const g = createWallSlice(0, 0.6, { wavyTop: false, wavyBottom: true });
    const pos = g.attributes.position as THREE.BufferAttribute;
    const nor = g.attributes.normal as THREE.BufferAttribute;
    let outward = 0;
    for (let k = 0; k < pos.count; k++) {
      const dx = pos.getX(k);
      const dz = pos.getZ(k) + BLOCK_D / 2;
      if (nor.getX(k) * dx + nor.getZ(k) * dz > 0) outward++;
    }
    expect(outward / pos.count).toBeGreaterThan(0.97);
    // Tepi depan dekat z = 0, tepi kanan dekat x = W.
    const bounds = new THREE.Box3().setFromBufferAttribute(pos);
    expect(bounds.max.z).toBeLessThanOrEqual(1e-6);
    expect(bounds.max.x).toBeLessThanOrEqual(W + 1e-6);
  });

  it("permukaan menghadap ke atas dan dasar ke bawah", () => {
    const top = createTopSurface();
    const bottom = createBottomCap();
    const meanY = (g: THREE.BufferGeometry) => {
      const n = g.attributes.normal as THREE.BufferAttribute;
      let sum = 0;
      for (let k = 0; k < n.count; k++) sum += n.getY(k);
      return sum / n.count;
    };
    expect(meanY(top)).toBeGreaterThan(0.95);
    expect(meanY(bottom)).toBeLessThan(-0.95);
    const bb = new THREE.Box3().setFromBufferAttribute(bottom.attributes.position as THREE.BufferAttribute);
    expect(bb.max.z).toBeLessThan(0);
    expect(bb.min.z).toBeGreaterThan(-BLOCK_D);
    const b = new THREE.Box3().setFromBufferAttribute(top.attributes.position as THREE.BufferAttribute);
    expect(b.max.z).toBeCloseTo(-SHOULDER_IN, 5);
    expect(b.min.z).toBeCloseTo(-BLOCK_D + SHOULDER_IN, 5);
    expect(b.max.x).toBeCloseTo(W - SHOULDER_IN, 5);
  });
});
