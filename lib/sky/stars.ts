// Langit berbintang halus di balik pembuka menu Modul dan daftar modul.
//
// Satu fungsi (`paintSky`) menentukan semua bintang. Dipakai dua kali:
//   1. `skyFrame` membangun bingkai awal sebagai SVG yang dirender server, jadi
//      langit sudah tampil sebelum skrip apa pun berjalan (termasuk saat
//      berpindah dari Beranda lewat navigasi sisi klien), tanpa <script>;
//   2. komponen StarSky menggambar kelanjutannya di kanvas (geser dan kedip
//      pelan), lalu SVG awal dilepas dari halaman.
// Letak bintang ditentukan benih acak tetap (bukan Math.random), jadi server
// dan peramban menghasilkan langit yang sama persis. Pada t = 0 bintang tepat
// di letak dan kecerahan bingkai SVG, sehingga pergantian SVG → kanvas tidak
// terlihat.

/** Masukan satu gambar langit. */
export type SkyPaint = {
  /** Detik sejak langit dipasang di halaman. */
  t: number;
  /** Kamera maju menembus grafik: 0 diam, 1 bintang sudah merenggang dari tengah (paralaks per lapisan). */
  spread: number;
  /** Goresan bintang searah gerak kamera, 0–1 (0 = titik). */
  streak: number;
  count: number;
  twinkle: boolean;
  seed: number;
  /** Ukuran layar (px CSS) dan kerapatan piksel. */
  w: number;
  h: number;
  dpr: number;
  /** Bila diisi, data tiap bintang dicatat di sini (untuk SVG awal dan pengujian). */
  out?: SkyStar[];
};

/**
 * Satu bintang yang digambar: letak (px CSS), ukuran (px CSS), kejelasan,
 * warna, panjang goresan (px CSS), lapisan, dan apakah bintang terang berhalo.
 */
export type SkyStar = {
  x: number;
  y: number;
  size: number;
  alpha: number;
  rgb: [number, number, number];
  streak: number;
  layer: number;
  bright: boolean;
};

/** Jumlah bintang: laptop (pembuka + daftar) dan layar sempit (daftar saja). */
export const SKY_COUNT = { wide: 800, narrow: 250 } as const;
/** Benih acak langit. */
export const SKY_SEED = 20261204;
/** Kecerahan bintang dan kabut hijau di daftar modul (pembuka = 1). Disalin ke app/globals.css. */
export const SKY_LIST_DIM = { stars: 0.75, fog: 0.8 } as const;
/** Batas gambar per detik di daftar modul. */
export const SKY_LIST_FPS = 30;
/** Lebar layar terkecil yang dianggap laptop (sama dengan gerbang pembuka). */
export const SKY_WIDE_MIN = 1024;
/** Jari-jari halo bintang terang (px CSS). */
export const SKY_HALO = 5;
/** Kejelasan halo dibanding inti bintang terang. */
export const SKY_HALO_GAIN = 0.35;

/** Langkah pembulatan kejelasan, ukuran, dan rona: bingkai SVG awal cukup beberapa kelompok <path>. */
const ALPHA_STEP = 0.05;
const SIZE_STEP = 0.25;
const WARM_STEPS = 4;
const q = (v: number, step: number) => Math.round(v / step) * step;

/** Gambar langit ke kanvas (atau hanya catat ke `o.out` bila kanvas null). */
export function paintSky(canvas: HTMLCanvasElement | null, o: SkyPaint): void {
  // Pembangkit acak mulberry32 ber-benih: hasilnya sama di server dan peramban.
  let s = o.seed >>> 0;
  const rnd = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let r = s;
    r = Math.imul(r ^ (r >>> 15), r | 1);
    r ^= r + Math.imul(r ^ (r >>> 7), r | 61);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
  // Tiga lapisan kedalaman: jauh (kecil, lambat), tengah, dekat (besar, sedikit lebih cepat).
  const SIZE = [0.6, 0.9, 1.25];
  const DRIFT = [0.0012, 0.002, 0.0032];
  const SPREAD = [0.025, 0.05, 0.09];
  const g = canvas ? canvas.getContext("2d") : null;
  const d = o.dpr;
  if (g && canvas) g.clearRect(0, 0, canvas.width, canvas.height);
  const cx = o.w / 2;
  const cy = o.h / 2;
  for (let i = 0; i < o.count; i++) {
    // Setiap bintang selalu memakai delapan bilangan acak, apa pun cabangnya.
    const x0 = rnd();
    const y0 = rnd();
    const u = rnd();
    const sizeR = rnd();
    const alphaR = rnd();
    const warmR = rnd();
    const phase = rnd() * 6.2832;
    const brightR = rnd();
    const layer = u < 0.55 ? 0 : u < 0.85 ? 1 : 2;
    // ±2,5% bintang terang berhalo, tersebar jarang.
    const bright = brightR < 0.025;
    const size = bright ? 2 : q(Math.min(1.5, Math.max(0.5, SIZE[layer] * (0.8 + 0.4 * sizeR))), SIZE_STEP);
    const base = bright ? 0.85 : q(0.25 + 0.6 * Math.pow(alphaR, 1.3), ALPHA_STEP);
    // Geser sangat pelan ke kanan-bawah, melingkar di tepi layar.
    let x = ((x0 + DRIFT[layer] * o.t) % 1) * o.w;
    let y = ((y0 + DRIFT[layer] * 0.35 * o.t) % 1) * o.h;
    // Paralaks maju: lapisan dekat merenggang lebih jauh dari tengah layar.
    const k = 1 + SPREAD[layer] * o.spread;
    const dx = (x - cx) * k;
    const dy = (y - cy) * k;
    x = cx + dx;
    y = cy + dy;
    // Kedip sangat samar (paling banyak −20%), lambat, tidak serempak; nol pada t = 0.
    // Tiap bintang punya laju (periode ±3–8 detik) dan kedalaman kedip sendiri.
    const rate = 0.8 + 1.6 * (phase / 6.2832);
    const depth = 0.5 + 0.5 * Math.sin(phase);
    const tw = o.twinkle ? 1 - 0.2 * depth * 0.5 * (1 - Math.cos(o.t * rate)) : 1;
    const alpha = base * tw;
    // Putih hangat, sebagian kecil sedikit amber (tanpa biru atau ungu).
    const m = 0.35 * (Math.round(warmR * warmR * (WARM_STEPS - 1)) / (WARM_STEPS - 1));
    const rgb: [number, number, number] = [Math.round(242 - 2 * m), Math.round(239 - 76 * m), Math.round(233 - 139 * m)];
    const dist = Math.sqrt(dx * dx + dy * dy);
    const streak = o.streak * SPREAD[layer] * 2.2 * dist;
    if (o.out) o.out.push({ x, y, size, alpha, rgb, streak, layer, bright });
    if (!g) continue;
    const col = `rgb(${rgb[0]},${rgb[1]},${rgb[2]})`;
    if (bright) {
      // Halo lembut di sekitar bintang terang (sama dengan halo HTML di bingkai awal).
      const halo = g.createRadialGradient(x * d, y * d, 0, x * d, y * d, SKY_HALO * d);
      halo.addColorStop(0, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${alpha * SKY_HALO_GAIN})`);
      halo.addColorStop(1, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},0)`);
      g.globalAlpha = 1;
      g.fillStyle = halo;
      g.fillRect((x - SKY_HALO) * d, (y - SKY_HALO) * d, SKY_HALO * 2 * d, SKY_HALO * 2 * d);
    }
    g.globalAlpha = alpha;
    g.fillStyle = col;
    if (streak < 1) {
      g.fillRect((x - size / 2) * d, (y - size / 2) * d, size * d, size * d);
    } else {
      // Goresan dari bintang ke arah tengah layar (arah datangnya gerak kamera).
      const ux = dist > 0 ? dx / dist : 0;
      const uy = dist > 0 ? dy / dist : 0;
      g.strokeStyle = col;
      g.lineWidth = size * d;
      g.beginPath();
      g.moveTo(x * d, y * d);
      g.lineTo((x - ux * streak) * d, (y - uy * streak) * d);
      g.stroke();
    }
  }
  if (g) g.globalAlpha = 1;
}

/** Satu kelompok titik pada bingkai SVG awal: semua bintang dengan ukuran, kejelasan, dan warna yang sama. */
export type SkyGroup = { size: number; alpha: number; color: string; d: string };
/** Bintang terang berhalo pada bingkai awal: letak 0–1 dari kiri atas. */
export type SkyHaloDot = { x: number; y: number; alpha: number; rgb: [number, number, number] };

/** Satu desimal tanpa ".0" di belakang (HTML lebih ringkas). */
const short = (v: number) => String(Number(v.toFixed(1)));

/**
 * Bingkai awal (t = 0, tanpa renggangan) dalam koordinat 0–1000 untuk SVG
 * viewBox 0 0 1000 1000. Tiap kelompok menjadi satu <path> berisi titik-titik
 * "M x y h0" dengan ujung goresan persegi selebar ukuran bintang.
 */
export function skyFrame(count: number, seed: number): { groups: SkyGroup[]; halos: SkyHaloDot[] } {
  const stars: SkyStar[] = [];
  paintSky(null, { t: 0, spread: 0, streak: 0, count, twinkle: true, seed, w: 1000, h: 1000, dpr: 1, out: stars });
  const map = new Map<string, SkyGroup>();
  const halos: SkyHaloDot[] = [];
  for (const s of stars) {
    const color = `rgb(${s.rgb[0]},${s.rgb[1]},${s.rgb[2]})`;
    const key = `${s.size}|${s.alpha.toFixed(2)}|${color}`;
    let grp = map.get(key);
    if (!grp) {
      grp = { size: s.size, alpha: Number(s.alpha.toFixed(2)), color, d: "" };
      map.set(key, grp);
    }
    grp.d += `M${short(s.x)} ${short(s.y)}h0`;
    if (s.bright) halos.push({ x: s.x / 1000, y: s.y / 1000, alpha: s.alpha, rgb: s.rgb });
  }
  return { groups: [...map.values()], halos };
}
