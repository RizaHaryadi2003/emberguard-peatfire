// Garis waktu animasi pembuka menu Modul. Murni (tanpa React, Three.js, atau
// DOM): dari satu angka waktu t (detik sejak mulai), hitung semua yang perlu
// digambar pada saat itu. Peneduh partikel dan teks di layar membaca hasil
// yang sama, jadi keduanya selalu serempak.
//
// Bentuk partikel (lib/opening/shapes.ts): 0 = pita 3D, 1 = jaringan hub,
// 2 = kubah letupan, 3 = grafik titik.
//
// Urutan dan irama disalin dari video acuan (diputar bingkai demi bingkai):
//   0,0–3,4   pita 3D muncul dari gelap, melintir dan berubah wujud;
//   3,4–6,0   pita miring; garis cahaya menyapu ke kanan dan MEWARNAI goresan
//             (bentuk tidak berubah);
//   6,0–8,9   goresan memanjang, berpusar, lalu pecah menjadi hub-hub;
//   8,9–9,5   hub terlempar menjadi kubah goresan panjang;
//   9,5–12,7  kubah jatuh dan mengendap menjadi grafik titik, lalu keterangan;
//  12,7–14,0  kamera maju menembus titik-titik grafik (titik melesat melewati
//             kamera sebagai goresan; bintang merenggang dan sedikit
//             memanjang), lalu tinggal langit berbintang yang sama dengan latar
//             daftar modul, dan daftar modul tampil.

import { formatterFor } from "@/lib/i18n/format";
import type { Lang } from "@/lib/i18n/locales";

/** Lama tiap adegan (detik); jumlahnya 14 detik. */
export const SCENE_DURATIONS = [3.4, 2.6, 2.9, 0.6, 3.2, 1.3] as const;

/** Bentuk asal dan tujuan tiap adegan. */
export const SCENE_SHAPES: readonly (readonly [number, number])[] = [
  [0, 0],
  [0, 0],
  [0, 1],
  [1, 2],
  [2, 3],
  // Maju menembus grafik: bentuknya tetap, kamera yang bergerak.
  [3, 3],
];

/** Lama perpindahan bentuk di awal tiap adegan (detik). */
export const MORPH_DURATIONS = [1, 1, 1.3, 0.6, 1.15, 1] as const;

/** Kekuatan "ledakan" goresan saat berpindah bentuk (0 = mengalir saja). */
export const BURST = [0, 0, 0.6, 0.45, 0.25, 0] as const;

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

// --- Maju menembus grafik (adegan 5) ----------------------------------------

/** Titik-titik grafik merenggang ke depan-belakang sejauh ini (satuan dunia) supaya melewati kamera bergantian. */
export const ZOOM_DEPTH = 3;
/** Kamera berakhir sejauh ini di belakang bidang grafik (satuan dunia). */
export const ZOOM_PAST = 0.6;
/** Lama lapisan pembuka memudar di atas langit yang sama, di akhir tayangan (detik). */
export const REVEAL = 0.35;
/** Lama lapisan pembuka memudar saat dilewati dengan klik atau tombol (detik). */
export const SKIP_FADE = 0.45;
/** Kalimat mulai memudar sekian detik sebelum adegan berakhir. */
const CAPTION_EXIT = 0.6;

/**
 * Kejelasan kata ke-`index` kalimat adegan: semua kata hadir redup, lalu
 * menyala satu per satu dari kiri; saat keluar, kata memudar dari kiri ke
 * kanan sampai hilang.
 */
export function wordOpacity(scene: number, sceneT: number, index: number, pace = 1): number {
  // pace > 1: kalimat terjemahan lebih banyak katanya, jadi tiap kata menyala
  // lebih cepat supaya seluruh kalimat tetap selesai dalam durasi adegan.
  const dur = SCENE_DURATIONS[scene];
  const t0 = CAPTION_DELAY[scene];
  const base = WORD_DIM * smooth(t0 - 0.2, t0, sceneT);
  const lit = clamp01((sceneT - t0 - index / (WORD_IN_RATE * pace)) / WORD_SOFT);
  const gone = clamp01((sceneT - (dur - CAPTION_EXIT) - index / (WORD_OUT_RATE * pace)) / WORD_SOFT);
  return (base + (1 - base) * lit) * (1 - gone);
}

// --- Bingkai ----------------------------------------------------------------

export type OpeningFrame = {
  /** Adegan 0–5 (5 = maju menembus grafik). */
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
  /** Garis dan simpul hub (adegan 2), 0–1. */
  net: number;
  /** Sumbu dan legenda grafik (adegan 4), 0–1. */
  chart: number;
  /** Keterangan grafik: judul lalu baris keterangan (adegan 4), 0–1. */
  calloutTitle: number;
  calloutNote: number;
  /** Kamera maju menembus grafik (adegan 5): 0 diam, 1 sudah melewati bidang grafik; mulai pelan lalu melaju. */
  zoom: number;
  /** Bintang merenggang dari tengah selama maju (paralaks), 0–1; tetap 1 sesudahnya. */
  skySpread: number;
  /** Bintang memanjang searah gerak kamera, 0–1; kembali 0 di akhir maju. */
  skyStreak: number;
  /** Kecerahan keseluruhan, 0–1 (masuk dari gelap). */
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

/** Penghitung mencapai angkanya tepat saat kamera mulai maju menembus grafik. */
export const COUNT_END = SCENE_STARTS[5];

/** Kamera maju dari kemajuan adegan 0–1: mulai dari diam (kecepatan 0), lalu melaju. */
export function zoomEase(x: number): number {
  const k = clamp01(x);
  return k * k * k;
}

/**
 * Bintang selama maju (x = kemajuan adegan 0–1). Renggangan naik halus dan
 * berhenti dengan kecepatan nol, jadi daftar modul melanjutkan langit yang
 * diam di keadaan akhirnya; goresan naik lalu kembali nol di akhir maju.
 */
export function skyOf(x: number): { spread: number; streak: number } {
  const k = clamp01(x);
  return { spread: smooth(0, 1, k), streak: Math.pow(Math.sin(Math.PI * k), 2) };
}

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
  const net = scene === 2 ? smooth(1.0, 1.7, sceneT) * outro(0.35, 0.05) : 0;
  // Sumbu dan keterangan grafik bertahan sampai kamera mulai maju, lalu
  // memudar cepat di awal maju (tumpang-tindih, tanpa jeda kosong).
  const zx = scene === 5 ? sceneT / dur : 0;
  const away = scene === 5 ? 1 - smooth(0, 0.3, sceneT) : 1;
  const chartOn = scene === 4 || scene === 5;
  const chart = chartOn ? (scene === 4 ? smooth(0.15, 0.6, sceneT) : 1) * away : 0;
  const calloutTitle = chartOn ? (scene === 4 ? smooth(0.95, 1.25, sceneT) : 1) * away : 0;
  const calloutNote = chartOn ? (scene === 4 ? smooth(1.25, 1.55, sceneT) : 1) * away : 0;
  const zoom = scene === 5 ? zoomEase(zx) : 0;
  const sky = skyOf(tt >= TOTAL_DURATION ? 1 : zx);

  const fade = smooth(0, 0.6, tt);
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
    net,
    chart,
    calloutTitle,
    calloutNote,
    zoom,
    skySpread: sky.spread,
    skyStreak: sky.streak,
    fade,
    count,
    done: tt >= TOTAL_DURATION,
  };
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

/** Nilai penghitung yang tampil (dibulatkan ke banyak desimalnya), diformat sesuai bahasa. */
export function counterValue(target: number, decimals: number, progress: number, lang: Lang = "id"): string {
  const p = clamp01(progress);
  const scale = Math.pow(10, decimals);
  return formatterFor(lang).number(Math.round(target * p * scale) / scale, { decimals, fixed: true });
}

/** Laju kata kalimat terjemahan terhadap kalimat sumber: banyak kata terjemahan ÷ sumber, paling kecil 1. */
export function wordPace(source: string, translated: string): number {
  const count = (s: string) => (s ? s.split(" ").length : 0);
  return Math.max(1, count(translated) / Math.max(1, count(source)));
}
