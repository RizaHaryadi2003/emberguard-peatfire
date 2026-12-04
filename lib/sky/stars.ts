// Langit berbintang halus di balik pembuka menu Modul dan daftar modul.
//
// Satu fungsi gambar (`paintSky`) dipakai di dua tempat:
//   1. skrip sebaris di HTML (lihat `skyScript`), yang menggambar bingkai
//      pertama SEBELUM halaman tampil, supaya tidak ada momen latar polos lalu
//      bintang muncul tiba-tiba;
//   2. komponen StarSkyMotion, yang melanjutkan gerak pelan (geser dan kedip).
// Karena itu fungsinya harus BERDIRI SENDIRI: tidak memakai impor atau nama
// dari luar badannya (teks fungsinya disalin ke skrip sebaris apa adanya).
//
// Letak bintang ditentukan benih acak tetap, dan geserannya hanya bergantung
// pada waktu halaman (performance.now), jadi skrip sebaris dan komponen
// menggambar langit yang sama persis.

/** Masukan satu gambar langit. */
export type SkyPaint = {
  /** Detik sejak halaman dibuka (performance.now() / 1000). */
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
  /** Bila diisi, data tiap bintang dicatat di sini (untuk pengujian). */
  out?: SkyStar[];
};

/** Satu bintang yang digambar: letak (px CSS), ukuran (px CSS), kejelasan, warna, panjang goresan (px CSS). */
export type SkyStar = { x: number; y: number; size: number; alpha: number; rgb: [number, number, number]; streak: number; layer: number };

/** Jumlah bintang: laptop (pembuka + daftar) dan layar sempit (daftar saja). */
export const SKY_COUNT = { wide: 600, narrow: 250 } as const;
/** Benih acak langit. */
export const SKY_SEED = 20261204;
/** Kecerahan langit di daftar modul (lebih redup dari pembuka; teks adalah fokus). Disalin ke app/globals.css (.star-sky-canvas). */
export const SKY_LIST_DIM = 0.55;
/** Batas gambar per detik di daftar modul. */
export const SKY_LIST_FPS = 30;
/** Lebar layar terkecil yang dianggap laptop (sama dengan gerbang pembuka). */
export const SKY_WIDE_MIN = 1024;

/**
 * Gambar langit ke kanvas (atau hanya catat ke `o.out` bila kanvas null).
 * BERDIRI SENDIRI: lihat catatan di atas.
 */
export function paintSky(canvas: HTMLCanvasElement | null, o: SkyPaint): void {
  // Pembangkit acak mulberry32 (sama dengan lib/random.ts, disalin agar mandiri).
  let s = o.seed >>> 0;
  const rnd = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let q = s;
    q = Math.imul(q ^ (q >>> 15), q | 1);
    q ^= q + Math.imul(q ^ (q >>> 7), q | 61);
    return ((q ^ (q >>> 14)) >>> 0) / 4294967296;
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
    // Setiap bintang selalu memakai tujuh bilangan acak, apa pun cabangnya.
    const x0 = rnd();
    const y0 = rnd();
    const u = rnd();
    const layer = u < 0.55 ? 0 : u < 0.85 ? 1 : 2;
    const size = Math.min(1.5, Math.max(0.5, SIZE[layer] * (0.8 + 0.4 * rnd())));
    const base = 0.15 + 0.45 * Math.pow(rnd(), 1.4);
    const warm = rnd();
    const phase = rnd() * 6.2832;
    // Geser sangat pelan ke kanan-bawah, melingkar di tepi layar.
    let x = (x0 + DRIFT[layer] * o.t) % 1;
    let y = (y0 + DRIFT[layer] * 0.35 * o.t) % 1;
    x *= o.w;
    y *= o.h;
    // Paralaks maju: lapisan dekat merenggang lebih jauh dari tengah layar.
    const k = 1 + SPREAD[layer] * o.spread;
    const dx = (x - cx) * k;
    const dy = (y - cy) * k;
    x = cx + dx;
    y = cy + dy;
    // Kedip sangat samar (paling banyak −20%), lambat dan tidak serempak.
    const tw = o.twinkle ? 1 - 0.2 * (0.5 + 0.5 * Math.sin(o.t * (1.6 + 3.2 * (phase / 6.2832)) + phase)) : 1;
    const alpha = base * tw;
    // Putih hangat, sebagian kecil sedikit amber (tanpa biru atau ungu).
    const m = 0.35 * warm * warm;
    const rgb: [number, number, number] = [Math.round(242 - 2 * m), Math.round(239 - 76 * m), Math.round(233 - 139 * m)];
    const dist = Math.sqrt(dx * dx + dy * dy);
    const streak = o.streak * SPREAD[layer] * 2.2 * dist;
    if (o.out) o.out.push({ x, y, size, alpha, rgb, streak, layer });
    if (!g) continue;
    g.globalAlpha = alpha;
    g.fillStyle = `rgb(${rgb[0]},${rgb[1]},${rgb[2]})`;
    if (streak < 1) {
      g.fillRect((x - size / 2) * d, (y - size / 2) * d, size * d, size * d);
    } else {
      // Goresan dari bintang ke arah tengah layar (arah datangnya gerak kamera).
      const ux = dist > 0 ? dx / dist : 0;
      const uy = dist > 0 ? dy / dist : 0;
      g.strokeStyle = g.fillStyle;
      g.lineWidth = size * d;
      g.beginPath();
      g.moveTo(x * d, y * d);
      g.lineTo((x - ux * streak) * d, (y - uy * streak) * d);
      g.stroke();
    }
  }
  if (g) g.globalAlpha = 1;
}

/** Id kanvas langit (satu per halaman). */
export const SKY_CANVAS_ID = "langit-bintang";

/**
 * Skrip sebaris tepat sesudah kanvas: ukur layar, pilih jumlah bintang, lalu
 * gambar bingkai pertama sebelum halaman tampil. Kecerahannya diatur CSS dari
 * kelas pembuka yang sudah dipasang skrip <head>.
 */
export function skyScript(): string {
  return `(function(){try{var c=document.getElementById("${SKY_CANVAS_ID}");if(!c)return;var n=innerWidth<${SKY_WIDE_MIN}||matchMedia("(pointer: coarse)").matches;var still=matchMedia("(prefers-reduced-motion: reduce)").matches;var d=Math.min(window.devicePixelRatio||1,2);c.width=Math.round(innerWidth*d);c.height=Math.round(innerHeight*d);(${paintSky.toString()})(c,{t:performance.now()/1000,spread:0,streak:0,count:n?${SKY_COUNT.narrow}:${SKY_COUNT.wide},twinkle:!n&&!still,seed:${SKY_SEED},w:innerWidth,h:innerHeight,dpr:d})}catch(e){}})();`;
}
