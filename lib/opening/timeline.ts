// Garis waktu animasi pembuka menu Modul. Murni (tanpa React, Three.js, atau
// DOM): dari satu angka waktu t (detik sejak mulai), hitung semua yang perlu
// digambar pada saat itu. Peneduh partikel dan teks di layar membaca hasil
// yang sama, jadi keduanya selalu serempak.
//
// Bentuk partikel (lib/opening/shapes.ts): 0 = pita 3D, 1 = jaringan hub,
// 2 = kubah letupan, 3 = grafik titik, 4 = huruf EDUKASI bercincin.
//
// Urutan dan irama disalin dari video acuan (diputar bingkai demi bingkai):
//   0,0–3,4  pita 3D muncul dari gelap, melintir dan berubah wujud;
//   3,4–6,0  pita miring; garis cahaya menyapu ke kanan dan MEWARNAI goresan
//            (bentuk tidak berubah); label sumber samar muncul satu per satu;
//   6,0–8,9  goresan memanjang, berpusar, lalu pecah menjadi hub-hub;
//   8,9–9,5  hub terlempar menjadi kubah goresan panjang;
//   9,5–12,0 kubah jatuh dan mengendap menjadi grafik titik, lalu keterangan;
//  12,0–15,2 goresan mengumpul menjadi huruf, huruf menjadi padat, memudar.

/** Lama tiap adegan (detik); jumlahnya ±15 detik. */
export const SCENE_DURATIONS = [3.4, 2.6, 2.9, 0.6, 2.5, 3.2] as const;

/** Bentuk asal dan tujuan tiap adegan. */
export const SCENE_SHAPES: readonly (readonly [number, number])[] = [
  [0, 0],
  [0, 0],
  [0, 1],
  [1, 2],
  [2, 3],
  [3, 4],
];

/** Lama perpindahan bentuk di awal tiap adegan (detik). */
export const MORPH_DURATIONS = [1, 1, 1.3, 0.6, 1.15, 1.1] as const;

/** Kekuatan "ledakan" goresan saat berpindah bentuk (0 = mengalir saja). */
export const BURST = [0, 0, 0.6, 0.45, 0.25, 0.5] as const;

export const TOTAL_DURATION = SCENE_DURATIONS.reduce((a, b) => a + b, 0);

/** Detik mulai tiap adegan. */
export const SCENE_STARTS = SCENE_DURATIONS.map((_, i) => SCENE_DURATIONS.slice(0, i).reduce((a, b) => a + b, 0));

// --- Garis sapuan (adegan 1) ------------------------------------------------
// Seperti video acuan: garis cahaya menyapu ke kanan dan mengganti WARNA
// goresan (putih → berwarna); bentuk pita tidak berubah. Posisi garis dan
// partikel diukur dalam lebar layar (0 = tepi kiri, 1 = kanan).

/** Garis mulai bergerak sekian detik setelah adegan 1 dimulai. */
export const SWIPE_START = 0.05;
/** Kecepatan garis (lebar layar per detik): melintasi layar ±0,65 detik. */
export const SWIPE_SPEED = 1.6;
/** Letak garis saat mulai (sedikit di luar tepi kiri). */
export const SWIPE_FROM = -0.04;
/** Lama satu goresan berganti warna setelah garis melewatinya (detik). */
export const SWIPE_RAMP = 0.12;
/** Jeda acak terbesar per goresan, SETELAH garis lewat (detik). */
export const SWIPE_MAX_DELAY = 0.1;
/** Letak garis "sudah lewat semua" (adegan sesudah sapuan). */
export const SWIPE_DONE = 99;

/** Letak garis sapuan pada adegan 1, detik ke-sceneT (bisa di luar 0–1). */
export function swipeFront(sceneT: number): number {
  return SWIPE_FROM + Math.max(0, sceneT - SWIPE_START) * SWIPE_SPEED;
}

/**
 * Kemajuan pergantian warna satu goresan saat garis sapuan lewat.
 * `particleX` = letak goresan di layar, `frontX` = letak garis, `delay` =
 * jeda acak goresan (0–0,1 detik).
 *
 * Nilainya 0 selama garis belum melewati goresan (jadi di kanan garis tetap
 * putih), naik monoton setelah garis lewat, dan 1 setelah rampa selesai.
 * Peneduh partikel memakai rumus yang sama.
 */
export function transitionProgress(particleX: number, frontX: number, delay: number): number {
  const d = Math.min(SWIPE_MAX_DELAY, Math.max(0, delay));
  const elapsed = (frontX - particleX) / SWIPE_SPEED - d;
  const k = clamp01(elapsed / SWIPE_RAMP);
  return clamp01(k * k * k * (k * (k * 6 - 15) + 10));
}

// --- Kalimat ----------------------------------------------------------------

/** Kata per detik saat kalimat muncul dan saat memudar. */
const WORD_IN_RATE = 7.5;
const WORD_OUT_RATE = 20;
/** Lama satu kata menyala atau memudar (detik). */
const WORD_SOFT = 0.16;
/** Kejelasan kata yang belum muncul (redup, sudah terlihat samar). */
export const WORD_DIM = 0.16;
/** Tunda munculnya kalimat sejak adegan mulai. */
export const CAPTION_DELAY = [0.6, 0.2, 0.4, 0, 0.3, 0] as const;
/** Kalimat mulai memudar sekian detik sebelum adegan berakhir. */
const CAPTION_EXIT = 0.6;

/**
 * Kejelasan kata ke-`index` kalimat adegan: semua kata hadir redup, lalu
 * menyala satu per satu dari kiri; saat keluar, kata memudar dari kiri ke
 * kanan sampai hilang.
 */
export function wordOpacity(scene: number, sceneT: number, index: number): number {
  const dur = SCENE_DURATIONS[scene];
  const t0 = CAPTION_DELAY[scene];
  const base = WORD_DIM * smooth(t0 - 0.2, t0, sceneT);
  const lit = clamp01((sceneT - t0 - index / WORD_IN_RATE) / WORD_SOFT);
  const gone = clamp01((sceneT - (dur - CAPTION_EXIT) - index / WORD_OUT_RATE) / WORD_SOFT);
  return (base + (1 - base) * lit) * (1 - gone);
}

// --- Bingkai ----------------------------------------------------------------

export type OpeningFrame = {
  /** Adegan 0–5. */
  scene: number;
  /** Detik sejak adegan ini mulai. */
  sceneT: number;
  /** Bentuk asal dan tujuan partikel. */
  from: number;
  to: number;
  /** Kemajuan perpindahan bentuk 0–1 (linear; tiap partikel menunda sendiri). */
  morph: number;
  /** Kekuatan ledakan goresan untuk perpindahan ini. */
  burst: number;
  /** Letak garis sapuan (lebar layar): −1 sebelum sapuan, SWIPE_DONE sesudahnya. */
  front: number;
  /** Putaran pita (radian): menoleh ±25° (yaw) dan berguling (roll). */
  yaw: number;
  roll: number;
  /** Kemajuan perubahan wujud pita: V/hati → kacang/daun → lengan memanjang. */
  form: number;
  /** Label sumber di sekeliling pita (adegan 1), 0–1 per waktu adegan. */
  labels: number;
  /** Garis dan simpul hub (adegan 2), 0–1. */
  net: number;
  /** Sumbu dan legenda grafik (adegan 4), 0–1. */
  chart: number;
  /** Keterangan grafik: judul lalu baris keterangan (adegan 4), 0–1. */
  calloutTitle: number;
  calloutNote: number;
  /** Huruf padat menggantikan huruf dari partikel (adegan 5), 0–1. */
  solid: number;
  /** Kalimat kecil di bawah huruf penutup, 0–1. */
  closing: number;
  /** Sapuan bara di huruf penutup, 0–1 dari kiri ke kanan. */
  sweep: number;
  /** Kecerahan keseluruhan, 0–1 (masuk dari gelap, keluar ke hitam). */
  fade: number;
  /** Bagian penghitung yang sudah tercapai, 0–1. */
  count: number;
  done: boolean;
};

export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
/** Naik halus 0 → 1 di antara a dan b. */
export const smooth = (a: number, b: number, x: number) => {
  const k = clamp01((x - a) / (b - a));
  return k * k * (3 - 2 * k);
};

/** Adegan yang sedang berjalan pada waktu t. */
export function sceneAt(t: number): number {
  for (let i = SCENE_DURATIONS.length - 1; i >= 0; i--) if (t >= SCENE_STARTS[i]) return i;
  return 0;
}

/** Layar memudar ke hitam selama sekian detik terakhir. */
export const FADE_OUT = 0.7;
/** Penghitung mencapai angkanya tepat saat layar mulai memudar ke hitam. */
export const COUNT_END = TOTAL_DURATION - FADE_OUT;

/** Semua nilai gambar pada waktu t (detik). */
export function frameAt(t: number): OpeningFrame {
  const tt = Math.max(0, t);
  const scene = sceneAt(tt);
  const sceneT = tt - SCENE_STARTS[scene];
  const dur = SCENE_DURATIONS[scene];
  const [from, to] = SCENE_SHAPES[scene];
  const morph = clamp01(sceneT / MORPH_DURATIONS[scene]);

  // Pita menoleh ±25°; di adegan 1 ia miring turun ke kanan, lalu memanjang
  // naik ke kanan seperti lengan (video acuan 3,7 dan 5,4 detik).
  const yaw = 0.44 * Math.sin(tt * 0.62 - 0.6);
  const s1 = SCENE_STARTS[1];
  const roll = 0.08 * Math.sin(tt * 0.41) - 0.6 * smooth(s1 - 0.6, s1 + 0.5, tt) + 0.85 * smooth(s1 + 1.0, s1 + 2.2, tt);
  const form = clamp01(tt / SCENE_STARTS[2]);

  const outro = (a: number, b: number) => 1 - smooth(dur - a, dur - b, sceneT);
  const labels = scene === 1 ? sceneT : -1;
  const net = scene === 2 ? smooth(1.0, 1.7, sceneT) * outro(0.35, 0.05) : 0;
  const chart = scene === 4 ? smooth(0.15, 0.6, sceneT) * outro(0.4, 0.05) : 0;
  const calloutTitle = scene === 4 ? smooth(0.95, 1.25, sceneT) * outro(0.4, 0.05) : 0;
  const calloutNote = scene === 4 ? smooth(1.25, 1.55, sceneT) * outro(0.4, 0.05) : 0;
  const solid = scene === 5 ? smooth(1.15, 1.6, sceneT) : 0;
  const closing = scene === 5 ? smooth(1.55, 2.0, sceneT) : 0;
  const sweep = scene === 5 ? clamp01((sceneT - 1.3) / 1.2) : 0;

  const fade = smooth(0, 0.6, tt) * (1 - smooth(TOTAL_DURATION - FADE_OUT, TOTAL_DURATION, tt));
  // Naik mulus sepanjang tayangan, melambat menjelang angka akhir.
  const x = clamp01((tt - 0.3) / (COUNT_END - 0.3));
  const count = 1 - Math.pow(1 - x, 2.2);

  return {
    scene,
    sceneT,
    from,
    to,
    morph,
    burst: BURST[scene],
    front: scene === 0 ? -1 : scene === 1 ? swipeFront(sceneT) : SWIPE_DONE,
    yaw,
    roll,
    form,
    labels,
    net,
    chart,
    calloutTitle,
    calloutNote,
    solid,
    closing,
    sweep,
    fade,
    count,
    done: tt >= TOTAL_DURATION,
  };
}

/** Kejelasan label sumber ke-`index` (adegan 1): muncul berurutan, memudar bersama di akhir adegan. */
export function labelOpacity(sceneT: number, index: number): number {
  if (sceneT < 0) return 0;
  const dur = SCENE_DURATIONS[1];
  return smooth(0.25 + index * 0.22, 0.6 + index * 0.22, sceneT) * (1 - smooth(dur - 0.45, dur - 0.1, sceneT));
}

/**
 * Angka gaya Indonesia: titik pemisah ribuan, koma desimal
 * (38310.86 → "38.310,86"). Ditulis sendiri supaya tidak bergantung pada data
 * lokal mesin.
 */
export function formatId(value: number, decimals: number): string {
  const fixed = Math.abs(value).toFixed(decimals);
  const [whole, frac] = fixed.split(".");
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return (value < 0 ? "−" : "") + grouped + (frac ? "," + frac : "");
}

/** Nilai penghitung yang tampil (dibulatkan ke banyak desimalnya). */
export function counterValue(target: number, decimals: number, progress: number): string {
  const p = clamp01(progress);
  const scale = Math.pow(10, decimals);
  return formatId(Math.round(target * p * scale) / scale, decimals);
}
