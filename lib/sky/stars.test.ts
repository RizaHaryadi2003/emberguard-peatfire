import { describe, expect, it } from "vitest";
import { SKY_COUNT, SKY_LIST_DIM, SKY_SEED, paintSky, skyScript, type SkyPaint, type SkyStar } from "./stars";

const base: SkyPaint = { t: 12, spread: 0, streak: 0, count: SKY_COUNT.wide, twinkle: true, seed: SKY_SEED, w: 1440, h: 900, dpr: 1 };
const stars = (o: Partial<SkyPaint> = {}) => {
  const out: SkyStar[] = [];
  paintSky(null, { ...base, ...o, out });
  return out;
};

describe("langit berbintang", () => {
  it("ukuran 0,5–1,5 px, kejelasan 0,15–0,6, tiga lapisan, jumlah sesuai layar", () => {
    const s = stars();
    expect(s).toHaveLength(SKY_COUNT.wide);
    expect(stars({ count: SKY_COUNT.narrow })).toHaveLength(250);
    expect(SKY_COUNT.wide).toBeGreaterThanOrEqual(400);
    expect(SKY_COUNT.wide).toBeLessThanOrEqual(800);
    for (const p of s) {
      expect(p.size).toBeGreaterThanOrEqual(0.5);
      expect(p.size).toBeLessThanOrEqual(1.5);
      expect(p.alpha).toBeGreaterThanOrEqual(0.15 * 0.8 - 1e-9);
      expect(p.alpha).toBeLessThanOrEqual(0.6 + 1e-9);
    }
    expect(new Set(s.map((p) => p.layer)).size).toBe(3);
    // Daftar modul lebih redup dari pembuka.
    expect(SKY_LIST_DIM).toBeLessThan(1);
  });

  it("warna putih hangat sampai amber, tanpa biru atau ungu", () => {
    for (const { rgb } of stars()) {
      const [r, g, b] = rgb;
      expect(r).toBeGreaterThanOrEqual(g);
      expect(g).toBeGreaterThanOrEqual(b);
    }
  });

  it("letak tetap untuk benih dan waktu yang sama (skrip sebaris = komponen)", () => {
    expect(stars()).toEqual(stars());
    // Langit layar sempit = 250 bintang pertama langit laptop (benih sama).
    expect(stars({ count: 250 })).toEqual(stars().slice(0, 250));
    // Geser sangat pelan: dalam satu detik tidak lebih dari ±0,5% lebar layar (sebelum melingkar di tepi).
    const a = stars({ t: 100 });
    const b = stars({ t: 101 });
    a.forEach((p, i) => {
      const dx = Math.abs(b[i].x - p.x);
      if (dx < base.w / 2) expect(dx).toBeLessThanOrEqual(base.w * 0.005);
    });
  });

  it("tanpa kedip: kejelasan tidak berubah terhadap waktu", () => {
    const a = stars({ twinkle: false, t: 3 });
    const b = stars({ twinkle: false, t: 7.3 });
    a.forEach((p, i) => expect(b[i].alpha).toBe(p.alpha));
    // Kedip sangat samar: paling banyak −20%.
    const c = stars({ twinkle: true, t: 7.3 });
    c.forEach((p, i) => expect(p.alpha / a[i].alpha).toBeGreaterThanOrEqual(0.8 - 1e-9));
  });

  it("maju: bintang merenggang dari tengah (lapisan dekat lebih jauh), goresan hanya saat bergerak", () => {
    const rest = stars();
    const far = stars({ spread: 1 });
    rest.forEach((p, i) => {
      const r0 = Math.hypot(p.x - 720, p.y - 450);
      const r1 = Math.hypot(far[i].x - 720, far[i].y - 450);
      expect(r1).toBeGreaterThanOrEqual(r0 - 1e-6);
      expect(p.streak).toBe(0);
    });
    const ratio = (layer: number) => {
      const i = rest.findIndex((p) => p.layer === layer && Math.hypot(p.x - 720, p.y - 450) > 100);
      return Math.hypot(far[i].x - 720, far[i].y - 450) / Math.hypot(rest[i].x - 720, rest[i].y - 450);
    };
    expect(ratio(2)).toBeGreaterThan(ratio(0));
    expect(Math.max(...stars({ streak: 1 }).map((p) => p.streak))).toBeGreaterThan(5);
  });

  it("skrip sebaris memuat fungsi gambar yang sama dan dapat dijalankan", () => {
    const js = skyScript();
    expect(js).toContain(String(SKY_SEED));
    let drawn = 0;
    const ctx = { clearRect() {}, fillRect: () => drawn++, beginPath() {}, moveTo() {}, lineTo() {}, stroke() {}, globalAlpha: 1, fillStyle: "", strokeStyle: "", lineWidth: 1 };
    const canvas = { width: 0, height: 0, getContext: () => ctx };
    new Function("document", "innerWidth", "innerHeight", "matchMedia", "window", "performance", js)(
      { getElementById: () => canvas },
      1440,
      900,
      () => ({ matches: false }),
      { devicePixelRatio: 2 },
      { now: () => 5000 },
    );
    expect(canvas.width).toBe(2880);
    expect(drawn).toBe(SKY_COUNT.wide);
  });
});
