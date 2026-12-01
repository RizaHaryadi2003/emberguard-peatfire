import { describe, expect, it } from "vitest";
import { typingTimes } from "./introFlight";

describe("typingTimes", () => {
  it("satu waktu per huruf, selalu naik, dengan jeda yang tidak seragam", () => {
    const t = typingTimes("Emberguard", 1, 0.1);
    expect(t).toHaveLength(10);
    expect(t[0]).toBe(1);
    const gaps = t.slice(1).map((v, i) => v - t[i]);
    gaps.forEach((g) => expect(g).toBeGreaterThan(0.05));
    expect(new Set(gaps.map((g) => g.toFixed(3))).size).toBeGreaterThan(3);
  });
});
