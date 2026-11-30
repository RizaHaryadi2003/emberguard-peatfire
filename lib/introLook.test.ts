import { describe, expect, it } from "vitest";
import { parseLook, shadowStyle } from "./introLook";

describe("parseLook", () => {
  it("bawaan flat; varian dikenali, termasuk '+' yang terbaca sebagai spasi", () => {
    expect(parseLook("")).toMatchObject({ name: "flat", shade: false, shadow: false });
    expect(parseLook("?look=flat")).toMatchObject({ name: "flat" });
    expect(parseLook("?look=shade")).toMatchObject({ name: "shade", shade: true, shadow: false });
    expect(parseLook("?look=shadow")).toMatchObject({ name: "shadow", shade: false, shadow: true });
    expect(parseLook("?look=shade+shadow")).toMatchObject({ name: "shade+shadow", shade: true, shadow: true });
    expect(parseLook("?look=shade%2Bshadow")).toMatchObject({ name: "shade+shadow" });
    expect(parseLook("?debug-intro&look=SHADE,shadow")).toMatchObject({ name: "shade+shadow" });
    expect(parseLook("?look=aneh")).toMatchObject({ name: "flat" });
  });
});

describe("shadowStyle", () => {
  it("opasitas 0,12–0,18; makin tinggi makin pudar, buram, dan bergeser", () => {
    let prev = shadowStyle(0);
    expect(prev.opacity).toBeCloseTo(0.18, 9);
    for (let s = 0.1; s <= 4; s += 0.1) {
      const cur = shadowStyle(s);
      expect(cur.opacity).toBeGreaterThanOrEqual(0.12 - 1e-9);
      expect(cur.opacity).toBeLessThanOrEqual(0.18 + 1e-9);
      expect(cur.opacity).toBeLessThanOrEqual(prev.opacity);
      expect(cur.blurDiv).toBeGreaterThanOrEqual(prev.blurDiv);
      expect(cur.dy).toBeGreaterThanOrEqual(prev.dy);
      prev = cur;
    }
    expect(shadowStyle(3).opacity).toBeCloseTo(0.12, 9);
  });
});
