// Garis waktu animasi pembuka menu Modul. Murni (tanpa React, Three.js, atau
// DOM): dari satu angka waktu t (detik sejak mulai), hitung semua yang perlu
// digambar pada saat itu. Peneduh partikel dan teks di layar membaca hasil
// yang sama, jadi keduanya selalu serempak.
//
// Bentuk partikel (lib/opening/shapes.ts): 0 = pita 3D, 1 = Kota Pontianak,
// 2 = jaringan, 3 = letupan, 4 = grafik musim api, 5 = huruf EDUKASI bercincin.
// Adegan 0 menampilkan pita saja; adegan k (1–5) membawa partikel dari bentuk
// k − 1 ke bentuk k.
//
// Irama mengikuti video acuan (showreel partikel ±15 detik): bentuk pertama
// muncul dari gelap, garis cahaya menyapu ke kanan sambil mengganti bentuk,
// lalu partikel meletup menjadi goresan panjang sebelum membentuk jaringan,
// grafik, dan huruf.

/** Lama tiap adegan (detik); jumlahnya ±15 detik. */
export const SCENE_DURATIONS = [3.0, 2.6, 3.0, 0.8, 3.0, 2.8] as const;

/** Bentuk asal dan tujuan tiap adegan. */
export const SCENE_SHAPES: readonly (readonly [number, number])[] = [
  [0, 0],
  [0, 1],
  [1, 2],
  [2, 3],
  [3, 4],
  [4, 5],
];

/** Lama perpindahan bentuk di awal tiap adegan (detik). Adegan 1 diatur garis sapuan. */
export const MORPH_DURATIONS = [1, 1, 1.25, 0.8, 1.25, 1.2] as const;

/** Kekuatan "ledakan" goresan saat berpindah bentuk (0 = mengalir saja). */
export const BURST = [0, 0, 0.75, 1, 0.55, 0.6] as const;

export const TOTAL_DURATION = SCENE_DURATIONS.reduce((a, b) => a + b, 0);

/** Detik mulai tiap adegan. */
export const SCENE_STARTS = SCENE_DURATIONS.map((_, i) => SCENE_DURATIONS.slice(0, i).reduce((a, b) => a + b, 0));

// --- Garis sapuan (adegan 1) ------------------------------------------------
// Posisi garis dan partikel diukur dalam lebar layar (0 = tepi kiri, 1 = kanan).

/** Garis mulai bergerak sekian detik setelah adegan 1 dimulai. */
export const SWIPE_START = 0.25;
/** Kecepatan garis (lebar layar per detik). */
export const SWIPE_SPEED = 0.95;
/** Letak garis saat mulai (sedikit di luar tepi kiri). */
export const SWIPE_FROM = -0.04;
/** Lama satu partikel berpindah setelah garis melewatinya (detik). */
export const SWIPE_RAMP = 0.45;
/** Jeda acak terbesar per partikel, SETELAH garis lewat (detik). */
export const SWIPE_MAX_DELAY = 0.25;

/** Letak garis sapuan pada adegan 1, detik ke-sceneT (bisa di luar 0–1). */
export function swipeFront(sceneT: number): number {
  return SWIPE_FROM + Math.max(0, sceneT - SWIPE_START) * SWIPE_SPEED;
}

/**
 * Kemajuan perpindahan satu partikel saat garis sapuan lewat. `particleX`
 * adalah letak partikel di layar (yang terjauh ke kanan di antara letak lama
 * dan barunya), `frontX` letak garis, `delay` jeda acak partikel
 * (0–0,25 detik).
 *
 * Nilainya 0 selama garis belum melewati partikel (jadi tidak ada perubahan di
 * kanan garis), naik monoton setelah garis lewat, dan 1 setelah rampa selesai.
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
const CAPTION_DELAY = [0.7, 0.35, 0.45, 0, 0.5, 0] as const;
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
  /** Letak garis sapuan (lebar layar); di luar adegan 1 bernilai −1 (tidak aktif). */
  front: number;
  /** Putaran pita (radian): menoleh ±25° (yaw) dan sedikit berguling (roll). */
  yaw: number;
  roll: number;
  /** Kemajuan perubahan wujud pita: V/hati → pita terpelintir → daun. */
  form: number;
  /** Label di sekeliling bentuk (adegan 1), 0–1. */
  labels: number;
  /** Garis, simpul, dan label jaringan (adegan 2), 0–1. */
  net: number;
  /** Sumbu, legenda, dan keterangan grafik (adegan 4), 0–1. */
  chart: number;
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
  const morph = scene === 1 ? 1 : clamp01(sceneT / MORPH_DURATIONS[scene]);

  // Pita menoleh ±25° dan sedikit berguling, seperti benda 3D di video acuan.
  const yaw = 0.44 * Math.sin(tt * 0.62 - 0.6);
  const roll = 0.1 * Math.sin(tt * 0.41 + 0.4);
  // Wujud pita berubah terus selama ia tampil (adegan 0–1).
  const form = clamp01(tt / (SCENE_STARTS[2] - 0.2));

  const outro = (a: number, b: number) => 1 - smooth(dur - a, dur - b, sceneT);
  const labels = scene === 1 ? smooth(1.0, 1.6, sceneT) * outro(0.45, 0.1) : 0;
  const net = scene === 2 ? smooth(1.0, 1.7, sceneT) * outro(0.4, 0.05) : 0;
  const chart = scene === 4 ? smooth(1.05, 1.6, sceneT) * outro(0.45, 0.1) : 0;
  const closing = scene === 5 ? smooth(1.25, 1.75, sceneT) : 0;
  const sweep = scene === 5 ? clamp01((sceneT - 0.9) / 1.3) : 0;

  const fade = smooth(0, 1.05, tt) * (1 - smooth(TOTAL_DURATION - FADE_OUT, TOTAL_DURATION, tt));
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
    front: scene === 1 ? swipeFront(sceneT) : -1,
    yaw,
    roll,
    form,
    labels,
    net,
    chart,
    closing,
    sweep,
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

/** Nilai penghitung yang tampil (dibulatkan ke banyak desimalnya). */
export function counterValue(target: number, decimals: number, progress: number): string {
  const p = clamp01(progress);
  const scale = Math.pow(10, decimals);
  return formatId(Math.round(target * p * scale) / scale, decimals);
}
