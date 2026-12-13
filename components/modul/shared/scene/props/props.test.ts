import { describe, expect, it } from "vitest";
import * as THREE from "three";
import { createBanana, createGrassTuft, createLeafPile, createOilPalm, createRootTwig, createShrub, createSwampTree } from "./plants";
import { createBoreWell, createCompostBin, createSack, createStiltHouse } from "./structures";

const tris = (g: THREE.BufferGeometry) => g.getAttribute("position").count / 3;
const size = (g: THREE.BufferGeometry) => {
  g.computeBoundingBox();
  return g.boundingBox!.getSize(new THREE.Vector3());
};

describe("benda prosedural", () => {
  it("bentuk sama untuk benih yang sama", () => {
    const a = createSwampTree(4);
    const b = createSwampTree(4);
    expect(Array.from(a.leaf.getAttribute("position").array)).toEqual(Array.from(b.leaf.getAttribute("position").array));
  });

  it("pohon setinggi ±1 dan pohon layu berdaun lebih jarang", () => {
    const fresh = createSwampTree(4);
    const wilted = createSwampTree(4, 1);
    const h = size(fresh.leaf).y + size(fresh.wood).y;
    expect(size(fresh.wood).y).toBeGreaterThan(0.75);
    expect(size(fresh.wood).y).toBeLessThan(1.2);
    expect(h).toBeGreaterThan(0.9);
    expect(tris(wilted.leaf)).toBeLessThan(tris(fresh.leaf) * 0.6);
  });

  it("tiap geometri punya posisi, normal, uv, dan warna titik", () => {
    const all = [
      ...Object.values(createSwampTree(1)),
      ...Object.values(createOilPalm(2)),
      ...Object.values(createBanana(3)),
      ...Object.values(createShrub(4)),
      ...Object.values(createLeafPile(5)),
      createGrassTuft(6),
      createRootTwig(7),
      ...Object.values(createStiltHouse()),
      ...Object.values(createCompostBin()),
      ...Object.values(createSack()),
      ...Object.values(createBoreWell()),
    ];
    for (const g of all) {
      for (const k of ["position", "normal", "uv", "color"]) expect(g.getAttribute(k), k).toBeTruthy();
      expect(tris(g)).toBeGreaterThan(0);
    }
  });

  it("ringan: satu pohon di bawah 1.500 segitiga, rumah di bawah 6.000", () => {
    const t = createSwampTree(9);
    expect(tris(t.leaf) + tris(t.wood)).toBeLessThan(1500);
    const h = createStiltHouse();
    expect(tris(h.wood) + tris(h.roof) + tris(h.glass)).toBeLessThan(6000);
  });

  it("rumah panggung: lantai di atas tanah, bubungan sekitar 5 m", () => {
    const h = createStiltHouse();
    const roof = size(h.roof);
    h.roof.computeBoundingBox();
    expect(h.roof.boundingBox!.max.y).toBeGreaterThan(4.6);
    expect(h.roof.boundingBox!.max.y).toBeLessThan(6);
    expect(roof.x).toBeGreaterThan(6);
  });
});
