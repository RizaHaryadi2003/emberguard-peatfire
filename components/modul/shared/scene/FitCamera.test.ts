import { describe, expect, it } from "vitest";
import { easeInOut, FIT_TRANSITION_S, freeArea } from "./FitCamera";

describe("FitCamera", () => {
  it("perpindahan tata letak paling lama 0,6 detik", () => {
    expect(FIT_TRANSITION_S).toBeLessThanOrEqual(0.6);
  });

  it("perhalusan bergerak dari 0 ke 1 tanpa melampaui", () => {
    expect(easeInOut(-1)).toBe(0);
    expect(easeInOut(0)).toBe(0);
    expect(easeInOut(0.5)).toBeCloseTo(0.5);
    expect(easeInOut(1)).toBe(1);
    expect(easeInOut(3)).toBe(1);
    for (let t = 0; t < 1; t += 0.1) expect(easeInOut(t + 0.1)).toBeGreaterThanOrEqual(easeInOut(t));
  });

  it("ruang kosong pembuka di kanan judul, ruang babak di antara dua kolom", () => {
    const hook = freeArea(1440, true);
    expect(hook.left).toBeGreaterThanOrEqual(0.5);
    const act = freeArea(1440, false);
    expect(act.left).toBeCloseTo(488 / 1440);
    expect(act.right).toBeCloseTo(1 - 328 / 1440);
  });
});
