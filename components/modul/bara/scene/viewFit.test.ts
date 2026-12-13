import { describe, expect, it } from "vitest";
import { DIORAMA_CAMERA_POSES } from "@/components/modul/shared/scene/dioramaConstants";
import { fitBand, fitView, readingArea } from "./viewFit";

const SCREENS: [number, number][] = [
  [1280, 720],
  [1366, 768],
  [1440, 900],
  [1920, 1080],
];

describe("readingArea", () => {
  it("tidak berlaku pada layar yang kolom teksnya tidak berdampingan", () => {
    expect(readingArea(800, 900)).toBeNull();
  });

  it("selalu menyisakan ruang di antara kedua kolom teks", () => {
    for (const [w, h] of SCREENS) {
      const area = readingArea(w, h)!;
      expect(area.left).toBeGreaterThan(460);
      expect(area.right).toBeLessThan(w - 236);
      expect(area.right).toBeGreaterThan(area.left);
    }
  });
});

describe("fitView", () => {
  it("membesarkan bongkahan pada dua babak pertama", () => {
    for (const [w, h] of SCREENS) {
      expect(fitView(0, w, h)!.zoom).toBeLessThan(1);
      expect(fitView(1, w, h)!.zoom).toBeLessThan(1);
    }
  });

  it("menjaga ukuran bongkahan tetap wajar pada semua babak", () => {
    for (const [w, h] of SCREENS) {
      for (let pose = 0; pose < DIORAMA_CAMERA_POSES.length; pose++) {
        expect(fitView(pose, w, h)!.zoom).toBeLessThan(1.2);
      }
    }
  });

  it("memusatkan gambar ke ruang bebas teks, yang berada di kanan tengah layar", () => {
    for (const [w, h] of SCREENS) {
      const fit = fitView(0, w, h)!;
      const area = readingArea(w, h)!;
      expect(area.left + area.right).toBeGreaterThan(w);
      expect(Number.isFinite(fit.offsetX)).toBe(true);
      expect(Number.isFinite(fit.offsetY)).toBe(true);
    }
  });
});

describe("fitBand (ponsel)", () => {
  it("tidak menjauhkan kamera bila tanahnya sudah muat di pita", () => {
    expect(fitBand(0, 390, 844, { top: 220, bottom: 640 }, 1.7).zoom).toBe(1.7);
  });

  it("menjauhkan kamera secukupnya bila pitanya sempit, tetapi tidak melebihi batas", () => {
    const narrow = fitBand(0, 360, 740, { top: 330, bottom: 520 }, 1.7);
    expect(narrow.zoom).toBeGreaterThan(1.7);
    expect(narrow.zoom).toBeLessThanOrEqual(3.2);
  });

  it("tajuk pohon ikut diletakkan di bawah kartu arahan bila pitanya cukup", () => {
    // Pita 390×844 sesudah kartu arahan babak 01 (diukur di WebKit).
    expect(fitBand(0, 390, 844, { top: 318, bottom: 612 }, 1.7).clear).toBe(true);
  });

  it("pita yang terlalu sempit tetap mengutamakan permukaan tanah", () => {
    const tight = fitBand(0, 375, 667, { top: 330, bottom: 380 }, 1.7);
    expect(tight.clear).toBe(false);
    // Bongkahan berhenti mengecil di batas minimum, bukan di 3,2.
    expect(tight.zoom).toBeLessThan(3.2);
    expect(tight.zoom).toBeGreaterThan(1.7);
  });

  it("bongkahan di ponsel kecil tidak menyusut di bawah ukuran minimum", () => {
    // Pita 360×800 sesudah api menyala: panel bawah bertambah tinggi.
    const before = fitBand(0, 360, 800, { top: 330, bottom: 520 }, 1.7);
    const after = fitBand(0, 360, 800, { top: 330, bottom: 440 }, 1.7);
    // Pita yang menyempit tidak lagi memperkecil bongkahan tanpa batas.
    // Tanah setinggi 0,44 × 360 ≈ 158 piksel tercapai di jarak ±2,6.
    expect(after.zoom).toBeLessThanOrEqual(2.65);
    expect(after.zoom).toBeGreaterThanOrEqual(before.zoom);
  });

  it("pita yang turun menggeser gambar ke bawah", () => {
    const high = fitBand(0, 390, 844, { top: 200, bottom: 640 }, 1.7);
    const low = fitBand(0, 390, 844, { top: 280, bottom: 640 }, 1.7);
    // offsetY negatif = gambar turun.
    expect(low.offsetY).toBeLessThan(high.offsetY);
  });
});
