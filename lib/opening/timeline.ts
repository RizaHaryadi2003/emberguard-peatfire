// Garis waktu animasi pembuka menu Modul. Murni (tanpa React, Three.js, atau
// DOM): dari satu angka waktu t (detik sejak mulai), hitung semua yang perlu
// digambar pada saat itu. Peneduh partikel dan teks di layar membaca hasil
// yang sama, jadi keduanya selalu serempak.
//
// Urutan bentuk partikel: 0 = sebaran awal, 1 = Kalimantan Barat,
// 2 = Kota Pontianak, 3 = asap, 4 = gumpalan tenang, 5 = kata EDUKASI.
// Adegan k (0–4) membawa partikel dari bentuk k ke bentuk k + 1.

/** Lama tiap adegan (detik); jumlahnya ±15 detik. */
export const SCENE_DURATIONS = [3.4, 3.3, 2.9, 2.3, 3.3] as const;

/** Lama perpindahan bentuk di awal tiap adegan (detik). */
export const MORPH_DURATIONS = [2.0, 1.9, 1.5, 1.6, 1.5] as const;

export const TOTAL_DURATION = SCENE_DURATIONS.reduce((a, b) => a + b, 0);

/**
 * Pembesaran saat "menyelam" dari Kalimantan Barat ke Kota Pontianak. Dipilih
 * supaya kota (±15 km) tampil hampir setinggi daratan Kalbar di layar.
 */
export const DIVE_ZOOM = 38;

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
  /** Pembesaran bentuk Kalimantan Barat (1 = tanpa pembesaran). */
  zoom: number;
  /** Fase penyelaman 0–1 (partikel di luar kota melesat melewati kamera). */
  dive: number;
  /** Titik api di Kalimantan Barat berkedip, 0–1. */
  fire: number;
  /** Bagian titik gambut yang sudah menyala, 0–1. */
  peat: number;
  /** Warna asap, 0–1. */
  smoke: number;
  /** Ketenangan (arus partikel melemah), 0–1. */
  calm: number;
  /** Kekuatan arus partikel. */
  flow: number;
  /** Posisi sapuan bara di kata EDUKASI, −1 (kiri) … 1 (kanan); di luar itu = belum/selesai. */
  wipe: number;
  /** Partikel kata terurai ke atas, 0–1. */
  dissolve: number;
  /** Kecerahan keseluruhan, 0–1. */
  fade: number;
  /** Kejelasan kalimat adegan, 0–1. */
  caption: number;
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
/** Melambat di akhir (penghitung). */
export const easeOutExpo = (x: number) => (x >= 1 ? 1 : 1 - Math.pow(2, -10 * clamp01(x)));
const easeInOutCubic = (x: number) => {
  const k = clamp01(x);
  return k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
};

/** Detik mulai tiap adegan. */
export const SCENE_STARTS = SCENE_DURATIONS.map((_, i) => SCENE_DURATIONS.slice(0, i).reduce((a, b) => a + b, 0));

/** Adegan yang sedang berjalan pada waktu t. */
export function sceneAt(t: number): number {
  for (let i = SCENE_DURATIONS.length - 1; i >= 0; i--) if (t >= SCENE_STARTS[i]) return i;
  return 0;
}

/** Kejelasan kalimat: muncul setelah bentuk mulai terbaca, hilang sebelum adegan berganti. */
export function captionOpacity(sceneT: number, duration: number): number {
  return smooth(0.55, 1.05, sceneT) * (1 - smooth(duration - 0.5, duration - 0.05, sceneT));
}

/** Kejelasan penghitung: muncul lebih awal dari kalimat, hilang bersamanya. */
export function counterOpacity(sceneT: number, duration: number): number {
  return smooth(0.15, 0.55, sceneT) * (1 - smooth(duration - 0.5, duration - 0.05, sceneT));
}

/** Semua nilai gambar pada waktu t (detik). */
export function frameAt(t: number): OpeningFrame {
  const scene = sceneAt(Math.max(0, t));
  const sceneT = Math.max(0, t) - SCENE_STARTS[scene];
  const dur = SCENE_DURATIONS[scene];
  const morph = clamp01(sceneT / MORPH_DURATIONS[scene]);

  // Penyelaman ke kota: pembesaran dipercepat lalu diperlambat (seperti kamera
  // yang menukik), selesai sedikit sebelum partikel mendarat di kota.
  const zoomK = scene === 1 ? easeInOutCubic(sceneT / 1.5) : scene > 1 ? 1 : 0;
  const zoom = 1 + (DIVE_ZOOM - 1) * zoomK;
  const dive = scene === 1 ? clamp01(sceneT / 1.5) : 0;

  const fire = scene === 0 ? smooth(1.2, 2.2, sceneT) : scene === 1 ? 1 - smooth(0, 0.6, sceneT) : 0;
  // Titik gambut menyala satu per satu setelah kota terbentuk, tetap menyala
  // sebagai bara di dasar asap, lalu padam saat partikel menenang.
  const peat = scene === 1 ? smooth(1.4, 2.9, sceneT) : scene === 2 ? 1 : scene === 3 ? 1 - smooth(0, 1.2, sceneT) : 0;
  const smoke = scene === 2 ? smooth(0.2, 1.2, sceneT) : scene === 3 ? 1 - smooth(0, 1.2, sceneT) : 0;
  const calm = scene === 3 ? smooth(0.2, 1.6, sceneT) : scene === 4 ? 1 : 0;

  // Arus: kacau di awal, deras saat berpindah, nyaris diam saat tenang.
  const settle = 1 - smooth(0, 1, morph);
  const flow = (scene === 0 ? 0.22 + 0.25 * settle : 0.05 + 0.16 * settle) * (1 - 0.75 * calm);

  // Sapuan bara dimulai setelah kata utuh terbentuk (perpindahan 1,5 detik).
  const wipe = scene === 4 ? -1.15 + 2.3 * smooth(1.6, 2.5, sceneT) : -2;
  const dissolve = scene === 4 ? smooth(2.6, dur, sceneT) : 0;

  const fade = smooth(0, 0.7, t) * (1 - smooth(TOTAL_DURATION - 0.35, TOTAL_DURATION, t));
  const count = easeOutExpo((sceneT - 0.3) / (dur * 0.62));

  return {
    scene,
    sceneT,
    from: scene,
    to: scene + 1,
    morph,
    zoom,
    dive,
    fire,
    peat,
    smoke,
    calm,
    flow,
    wipe,
    dissolve,
    fade,
    caption: captionOpacity(sceneT, dur),
    count,
    done: t >= TOTAL_DURATION,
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
