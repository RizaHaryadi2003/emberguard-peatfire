import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { SKY_COUNT, SKY_LIST_DIM, SKY_SEED, paintSky, skyFrame, type SkyPaint, type SkyStar } from "./stars";

const base: SkyPaint = { t: 12, spread: 0, streak: 0, count: SKY_COUNT.wide, twinkle: true, seed: SKY_SEED, w: 1440, h: 900, dpr: 1 };
const stars = (o: Partial<SkyPaint> = {}) => {
  const out: SkyStar[] = [];
  paintSky(null, { ...base, ...o, out });
  return out;
};

describe("langit berbintang", () => {
  it("±800 bintang (250 di layar sempit), kejelasan 0,25–0,85, beberapa bintang terang ±2 px", () => {
    const s = stars({ t: 0 });
    expect(s).toHaveLength(800);
    expect(stars({ count: SKY_COUNT.narrow })).toHaveLength(250);
    for (const p of s) {
      expect(p.alpha).toBeGreaterThanOrEqual(0.25 - 1e-9);
      expect(p.alpha).toBeLessThanOrEqual(0.85 + 1e-9);
      if (p.bright) expect(p.size).toBe(2);
      else {
        expect(p.size).toBeGreaterThanOrEqual(0.5);
        expect(p.size).toBeLessThanOrEqual(1.5);
      }
    }
    const bright = s.filter((p) => p.bright).length;
    expect(bright).toBeGreaterThan(5);
    expect(bright).toBeLessThan(40);
    expect(new Set(s.map((p) => p.layer)).size).toBe(3);
    // Kedip paling banyak −20%.
    for (const p of stars({ t: 7.3 })) expect(p.alpha).toBeGreaterThanOrEqual(0.25 * 0.8 - 1e-9);
    // Daftar modul lebih redup dari pembuka.
    expect(SKY_LIST_DIM.stars).toBeLessThan(1);
    expect(SKY_LIST_DIM.fog).toBeLessThan(1);
  });

  it("warna putih hangat sampai amber, tanpa biru atau ungu", () => {
    for (const { rgb } of stars()) {
      const [r, g, b] = rgb;
      expect(r).toBeGreaterThanOrEqual(g);
      expect(g).toBeGreaterThanOrEqual(b);
    }
  });

  it("deterministik: benih dan waktu sama → langit sama; layar sempit = 250 bintang pertama", () => {
    expect(stars()).toEqual(stars());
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
  });

  it("maju: bintang merenggang dari tengah (lapisan dekat lebih jauh), goresan hanya saat bergerak", () => {
    const rest = stars();
    const far = stars({ spread: 1 });
    rest.forEach((p, i) => {
      expect(Math.hypot(far[i].x - 720, far[i].y - 450)).toBeGreaterThanOrEqual(Math.hypot(p.x - 720, p.y - 450) - 1e-6);
      expect(p.streak).toBe(0);
    });
    const ratio = (layer: number) => {
      const i = rest.findIndex((p) => p.layer === layer && Math.hypot(p.x - 720, p.y - 450) > 100);
      return Math.hypot(far[i].x - 720, far[i].y - 450) / Math.hypot(rest[i].x - 720, rest[i].y - 450);
    };
    expect(ratio(2)).toBeGreaterThan(ratio(0));
    expect(Math.max(...stars({ streak: 1 }).map((p) => p.streak))).toBeGreaterThan(5);
  });

  it("bingkai awal SVG = bingkai kanvas pertama (t = 0), deterministik, dan ringkas", () => {
    const f = skyFrame(SKY_COUNT.wide, SKY_SEED);
    expect(skyFrame(SKY_COUNT.wide, SKY_SEED)).toEqual(f);
    // Semua bintang ada, dalam sedikit kelompok <path>.
    const dots = f.groups.reduce((n, g) => n + (g.d.match(/M/g)?.length ?? 0), 0);
    expect(dots).toBe(SKY_COUNT.wide);
    // Paling banyak 13 kejelasan × 5 ukuran × 4 rona (+ bintang terang).
    expect(f.groups.length).toBeLessThanOrEqual(13 * 5 * 4 + 4);
    // Letak dan kejelasan sama dengan kanvas pada t = 0 di layar mana pun (koordinat 0–1000 → layar).
    const t0 = stars({ t: 0 });
    const byKey = new Map<string, number>();
    for (const g of f.groups) for (const m of g.d.matchAll(/M([\d.]+) ([\d.]+)h0/g)) byKey.set(`${Number(m[1]).toFixed(1)}|${Number(m[2]).toFixed(1)}`, g.alpha);
    for (const p of t0) {
      const key = `${((p.x / 1440) * 1000).toFixed(1)}|${((p.y / 900) * 1000).toFixed(1)}`;
      expect(byKey.get(key)).toBeCloseTo(p.alpha, 2);
    }
    expect(f.halos.length).toBe(t0.filter((p) => p.bright).length);
  });
});

/** Semua berkas .tsx di bawah folder. */
function tsxFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) return tsxFiles(p);
    return p.endsWith(".tsx") ? [p] : [];
  });
}

describe("tanpa <script> di komponen", () => {
  it("skrip sebaris hanya boleh di <head> app/[lang]/layout.tsx (komponen klien tidak pernah menjalankannya)", () => {
    const root = join(__dirname, "..", "..");
    const offenders = [...tsxFiles(join(root, "components")), ...tsxFiles(join(root, "app"))]
      .filter((p) => !p.endsWith(join("app", "[lang]", "layout.tsx")))
      .filter((p) => /<script[\s>]|next\/script/.test(readFileSync(p, "utf8")));
    expect(offenders).toEqual([]);
  });
});
