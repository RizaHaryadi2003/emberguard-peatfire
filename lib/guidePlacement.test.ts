import { describe, expect, it } from "vitest";
import { overlapArea, placeBubble, preferredSides, type Rect } from "./guidePlacement";

const VIEW = { width: 1440, height: 900 };
const BUBBLE = { width: 264, height: 90 };
const none = { controls: [], texts: [] };
const hits = (a: Rect, b: Rect) => overlapArea(a, b) > 0;

describe("overlapArea", () => {
  it("menghitung luas irisan dan nol bila terpisah", () => {
    expect(overlapArea({ left: 0, top: 0, width: 10, height: 10 }, { left: 5, top: 5, width: 10, height: 10 })).toBe(25);
    expect(overlapArea({ left: 0, top: 0, width: 10, height: 10 }, { left: 10, top: 0, width: 5, height: 5 })).toBe(0);
  });
});

describe("placeBubble", () => {
  it("tanpa halangan, memakai sisi yang disukai dan tidak menutupi target", () => {
    const target = { left: 60, top: 400, width: 120, height: 36 };
    const p = placeBubble({ target, bubble: BUBBLE, viewport: VIEW, prefer: preferredSides(target, VIEW, false), obstacles: none });
    expect(p.side).toBe("right");
    expect(hits({ ...p, ...BUBBLE }, target)).toBe(false);
  });

  it("tidak menutupi tombol di samping target (kasus Hutan Rawa babak 02)", () => {
    // Tombol "Hujan" ditunjuk; di sebelah kanannya tidak ada tempat kosong
    // karena ada tombol lain, dan di atasnya ada teks panel.
    const target = { left: 187, top: 782, width: 60, height: 32 };
    const neighbor = { left: 260, top: 782, width: 120, height: 32 };
    const restart = { left: 330, top: 835, width: 110, height: 24 };
    const panelText = { left: 77, top: 360, width: 360, height: 100 };
    const p = placeBubble({
      target,
      bubble: BUBBLE,
      viewport: VIEW,
      prefer: preferredSides(target, VIEW, false),
      obstacles: { controls: [neighbor, restart], texts: [panelText] },
    });
    const r = { ...p, ...BUBBLE };
    expect(hits(r, target)).toBe(false);
    expect(hits(r, neighbor)).toBe(false);
    expect(hits(r, restart)).toBe(false);
  });

  it("bergeser keluar dari panel penuh tombol (kasus Forensik Api babak 01)", () => {
    const target = { left: 73, top: 776, width: 114, height: 30 };
    const buttons = [
      { left: 73, top: 673, width: 68, height: 30 },
      { left: 149, top: 673, width: 77, height: 30 },
      { left: 235, top: 673, width: 70, height: 30 },
      { left: 73, top: 736, width: 75, height: 30 },
      { left: 156, top: 736, width: 90, height: 30 },
      { left: 330, top: 838, width: 110, height: 22 },
    ];
    const p = placeBubble({
      target,
      bubble: BUBBLE,
      viewport: VIEW,
      prefer: preferredSides(target, VIEW, false),
      obstacles: { controls: buttons, texts: [] },
    });
    const r = { ...p, ...BUBBLE };
    expect(hits(r, target)).toBe(false);
    for (const btn of buttons) expect(hits(r, btn)).toBe(false);
  });

  it("di ponsel sempit, berpindah sisi bila sisi pertama tertutup kendali", () => {
    const view = { width: 390, height: 800 };
    const target = { left: 20, top: 600, width: 350, height: 60 };
    const above = { left: 20, top: 470, width: 350, height: 110 };
    const p = placeBubble({
      target,
      bubble: BUBBLE,
      viewport: view,
      prefer: preferredSides(target, view, false),
      obstacles: { controls: [above], texts: [] },
    });
    const r = { ...p, ...BUBBLE };
    expect(hits(r, target)).toBe(false);
    expect(hits(r, above)).toBe(false);
  });

  it("selalu di dalam layar", () => {
    const target = { left: 1400, top: 880, width: 30, height: 15 };
    const p = placeBubble({ target, bubble: BUBBLE, viewport: VIEW, prefer: preferredSides(target, VIEW, false), obstacles: none });
    expect(p.left).toBeGreaterThanOrEqual(12);
    expect(p.top).toBeGreaterThanOrEqual(12);
    expect(p.left + BUBBLE.width).toBeLessThanOrEqual(VIEW.width - 12);
    expect(p.top + BUBBLE.height).toBeLessThanOrEqual(VIEW.height - 12);
  });
});
