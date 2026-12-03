// Garis waktu animasi pembuka menu Modul. Murni (tanpa React, Three.js, atau
// DOM): dari satu angka waktu t (detik sejak mulai), hitung semua yang perlu
// digambar pada saat itu. Peneduh partikel dan teks di layar membaca hasil
// yang sama, jadi keduanya selalu serempak.
//
// Urutan bentuk partikel: 0 = sebaran awal, 1 = pita 3D putih kebiruan,
// 2 = pita yang sama berwarna-warni, 3 = jaringan, 4 = grafik titik,
// 5 = kata judul bercincin.
// Adegan k (0–4) membawa partikel dari bentuk k ke bentuk k + 1.
//
// Irama mengikuti video acuan (showreel partikel ±15 detik): bentuk pertama
// muncul dari kegelapan, bentuk kedua berganti warna sambil berputar, lalu
// tiga kali partikel meledak menjadi goresan panjang sebelum membentuk
// jaringan, grafik, dan cincin di sekeliling judul.

/** Lama tiap adegan (detik); jumlahnya ±15 detik. */
export const SCENE_DURATIONS = [3.0, 3.0, 3.0, 3.0, 3.2] as const;

/** Lama perpindahan bentuk di awal tiap adegan (detik). */
export const MORPH_DURATIONS = [0.9, 1.2, 1.15, 1.2, 1.0] as const;

/** Kekuatan "ledakan" goresan saat berpindah bentuk (0 = mengalir saja). */
export const BURST = [0, 0.3, 1, 1, 0.85] as const;

export const TOTAL_DURATION = SCENE_DURATIONS.reduce((a, b) => a + b, 0);

/** Detik mulai tiap adegan. */
export const SCENE_STARTS = SCENE_DURATIONS.map((_, i) => SCENE_DURATIONS.slice(0, i).reduce((a, b) => a + b, 0));

/** Huruf per detik saat kalimat muncul dan saat menghilang. */
const TYPE_IN_RATE = 46;
const TYPE_OUT_RATE = 80;
/** Banyak huruf yang sedang "menyala" bersamaan di ujung ketikan. */
const TYPE_SOFT = 7;
/** Tunda munculnya kalimat sejak adegan mulai (adegan pertama menunggu bentuk terbaca). */
const CAPTION_DELAY = [0.55, 0.2, 0.2, 0.2, 0] as const;
/** Kalimat mulai menghilang sekian detik sebelum adegan berakhir. */
const CAPTION_EXIT = 0.7;

export type OpeningFrame = {
  /** Adegan 0–4. */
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
  /** Putaran pita 3D (radian): mengangguk (x) dan menoleh (y). */
  pitch: number;
  yaw: number;
  /** Pita berganti dari putih kebiruan ke warna-warni, 0–1. */
  palette: number;
  /** Garis dan simpul pusat jaringan, 0–1. */
  net: number;
  /** Label di sekeliling bentuk (adegan 2 dan 3), 0–1. */
  labels: number;
  /** Sumbu, legenda, dan anotasi grafik (adegan 4), 0–1. */
  chart: number;
  /** Penghitung dan siku bingkai (hilang saat judul), 0–1. */
  chrome: number;
  /** Kemajuan kartu judul, detik sejak judul mulai (negatif = belum). */
  title: number;
  /** Judul padat menggantikan kata dari partikel, 0–1. */
  solid: number;
  /** Garis pindai yang menyapu layar saat pita berganti warna, 0–1 (di luar itu = tidak tampil). */
  sweep: number;
  /** Kecerahan keseluruhan, 0–1. */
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
const easeOutCubic = (x: number) => 1 - Math.pow(1 - clamp01(x), 3);

/** Adegan yang sedang berjalan pada waktu t. */
export function sceneAt(t: number): number {
  for (let i = SCENE_DURATIONS.length - 1; i >= 0; i--) if (t >= SCENE_STARTS[i]) return i;
  return 0;
}

/**
 * Kejelasan huruf ke-`index` kalimat adegan: huruf muncul berurutan dari kiri
 * seperti diketik, lalu menghilang juga dari kiri (seperti video acuan).
 */
export function charOpacity(scene: number, sceneT: number, index: number): number {
  const dur = SCENE_DURATIONS[scene];
  const shown = (sceneT - CAPTION_DELAY[scene]) * TYPE_IN_RATE - index;
  const gone = (sceneT - (dur - CAPTION_EXIT)) * TYPE_OUT_RATE - index;
  return clamp01(shown / TYPE_SOFT) * (1 - clamp01(gone / TYPE_SOFT));
}

/** Penghitung mencapai angkanya sedikit sebelum kartu judul. */
export const COUNT_END = SCENE_STARTS[4] - 0.4;

/** Semua nilai gambar pada waktu t (detik). */
export function frameAt(t: number): OpeningFrame {
  const tt = Math.max(0, t);
  const scene = sceneAt(tt);
  const sceneT = tt - SCENE_STARTS[scene];
  const morph = clamp01(sceneT / MORPH_DURATIONS[scene]);

  // Pita berputar sepanjang dua adegan pertama, seperti benda 3D di video acuan.
  const pitch = -0.45 + 0.3 * Math.sin(tt * 0.55);
  const yaw = -0.8 + 0.34 * tt;

  const palette = scene === 1 ? smooth(0.35, 1.6, sceneT) : scene > 1 ? 1 : 0;
  const net = scene === 2 ? smooth(0.95, 1.6, sceneT) : scene === 3 ? 1 - smooth(0, 0.35, sceneT) : 0;
  const labels =
    scene === 1 || scene === 2 || scene === 3
      ? smooth(scene === 1 ? 0.35 : 1.0, scene === 1 ? 1.1 : 1.5, sceneT) *
        (1 - smooth(SCENE_DURATIONS[scene] - 0.55, SCENE_DURATIONS[scene] - 0.15, sceneT))
      : 0;
  const chart = scene === 3 ? smooth(1.0, 1.5, sceneT) * (1 - smooth(SCENE_DURATIONS[3] - 0.5, SCENE_DURATIONS[3] - 0.1, sceneT)) : 0;
  const chrome = scene < 4 ? 1 : 1 - smooth(0, 0.35, sceneT);
  const title = scene === 4 ? sceneT - 0.55 : -1;
  const solid = scene === 4 ? smooth(1.5, 2.1, sceneT) : 0;
  const sweep = scene === 1 ? (sceneT - 0.15) / 0.8 : -1;

  const fade = smooth(0, 0.9, tt);
  const count = easeOutCubic((tt - 0.2) / (COUNT_END - 0.2));

  return {
    scene,
    sceneT,
    from: scene,
    to: scene + 1,
    morph,
    burst: BURST[scene],
    pitch,
    yaw,
    palette,
    net,
    labels,
    chart,
    chrome,
    title,
    solid,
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
