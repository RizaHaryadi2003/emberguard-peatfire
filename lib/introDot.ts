// Titik di akhir kata pada pembuka.
//
// Sesudah nama selesai diketik: kursor menyusut ke atas menjadi titik kecil,
// titik jatuh ke garis dasar di kanan huruf terakhir, memantul tiga kali
// dengan tinggi menurun (100%, 35%, 12%) di bawah gravitasi tetap, sedikit
// memanjang saat melaju dan memipih saat menyentuh garis dasar, lalu diam
// sebentar sebelum menjadi rangkong (lib/introBird.ts).
//
// Satuan: 100 = 1 em dari ukuran huruf; asal (0, 0) di garis dasar tepat di
// kanan huruf terakhir; y ke bawah (negatif = di atas garis dasar).

/** Jari-jari titik dan posisi diamnya. */
export const DOT_R = 6.4;
export const REST_X = 7;

/** Kursor: posisi, ujung bawah semula, dan ujung bawah sesudah menyusut ke puncaknya. */
export const CURSOR = { x: 4, top: -80, bottom: 24, shrunk: -78 } as const;

/** Waktu (detik sesudah ketikan selesai) dan bentuk gerak titik. */
export const DOT = {
  /** Kursor menyusut dari bawah ke atas. */
  shrinkAt: 0.35,
  shrinkDur: 0.2,
  /** Sisa kursor membulat menjadi titik di puncaknya. */
  formDur: 0.12,
  /** Lama jatuh dan memantul. */
  bounceDur: 1.2,
  /** Tinggi tiap lompatan relatif terhadap tinggi jatuh pertama. */
  heights: [1, 0.35, 0.12],
  /** Diam sebentar sebelum menjadi burung. */
  rest: 0.4,
  /** Memanjang paling banyak (saat paling cepat) dan memipih saat menyentuh garis dasar. */
  stretch: 0.14,
  squash: 0.24,
  /** Lebar waktu pipih (simpangan baku Gauss, detik). */
  squashWidth: 0.028,
} as const;

/** Saat titik mulai jatuh (detik sesudah ketikan selesai). */
export const DOT_FALL_AT = DOT.shrinkAt + DOT.shrinkDur + DOT.formDur;

/** Seluruh urutan titik sampai siap menjadi burung (detik sesudah ketikan selesai). */
export const DOT_SEQUENCE = DOT_FALL_AT + DOT.bounceDur + DOT.rest;

/** Keadaan titik: pusat, jari-jari, dan skala mendatar/tegak (luas tetap: sx · sy = 1). */
export type DotState = { x: number; y: number; r: number; sx: number; sy: number };

/** Tinggi jatuh pertama: pusat dari puncak kursor sampai titik menyentuh garis dasar. */
const DROP = -DOT_R - CURSOR.top;
const K = DOT.heights[0] + DOT.heights.slice(1).reduce((s, h) => s + 2 * Math.sqrt(h), 0);
/** Gravitasi (satuan/detik²) sehingga jatuh + semua pantulan tepat DOT.bounceDur. */
export const DOT_GRAVITY = 2 * DROP * (K / DOT.bounceDur) ** 2;

/** Saat-saat titik menyentuh garis dasar (detik sejak mulai jatuh) dan laju sentuhnya. */
export const DOT_IMPACTS: { t: number; speed: number }[] = (() => {
  const out: { t: number; speed: number }[] = [];
  let t = Math.sqrt((2 * DROP * DOT.heights[0]) / DOT_GRAVITY);
  out.push({ t, speed: Math.sqrt(2 * DOT_GRAVITY * DROP * DOT.heights[0]) });
  for (const h of DOT.heights.slice(1)) {
    t += 2 * Math.sqrt((2 * DROP * h) / DOT_GRAVITY);
    out.push({ t, speed: Math.sqrt(2 * DOT_GRAVITY * DROP * h) });
  }
  return out;
})();

/** Tinggi sisi bawah titik di atas garis dasar dan laju tegaknya pada waktu t sejak mulai jatuh. */
function ballistic(t: number): { b: number; v: number } {
  const g = DOT_GRAVITY;
  if (t <= DOT_IMPACTS[0].t) return { b: DROP - 0.5 * g * t * t, v: g * t };
  for (let i = 1; i < DOT_IMPACTS.length; i++) {
    if (t <= DOT_IMPACTS[i].t) {
      const dt = t - DOT_IMPACTS[i - 1].t;
      const up = DOT_IMPACTS[i].speed;
      return { b: Math.max(0, up * dt - 0.5 * g * dt * dt), v: Math.abs(up - g * dt) };
    }
  }
  return { b: 0, v: 0 };
}

/**
 * Keadaan titik pada waktu t (detik sejak mulai jatuh; boleh melewati
 * DOT.bounceDur, titik lalu diam). Sisi bawah tidak pernah menembus garis dasar.
 */
export function dotBounce(t: number): DotState {
  const { b, v } = ballistic(Math.max(0, t));
  const v0 = DOT_IMPACTS[0].speed;
  // Memanjang sebanding laju, memipih di sekitar tiap sentuhan sebanding laju sentuhnya.
  let sy = 1 + DOT.stretch * (v / v0);
  for (const hit of DOT_IMPACTS) {
    const d = (t - hit.t) / DOT.squashWidth;
    sy *= 1 - DOT.squash * (hit.speed / v0) * Math.exp(-0.5 * d * d);
  }
  const fall = Math.min(1, Math.max(0, t / DOT_IMPACTS[0].t));
  return {
    x: CURSOR.x + (REST_X - CURSOR.x) * fall * fall * (3 - 2 * fall),
    y: -(b + DOT_R * sy),
    r: DOT_R,
    sx: 1 / sy,
    sy,
  };
}
