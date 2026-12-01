// Jadwal animasi pembuka situs dan ukuran layar yang dipakai lintasan.
//
// Urutan: kursor berkedip → "Emberguard" diketik → titik memantul menjadi
// koma → koma menjadi rangkong badak yang lepas landas, terbang satu
// lintasan 3D kontinu (lib/introPath.ts), lalu menyapu dari depan (kiri ke
// kanan) sambil menghapus teks → layar masuk ke beranda.

/**
 * Waktu adegan (detik). Temponya tenang dan sabar seperti acuan: kursor
 * berkedip cukup lama, huruf diketik pelan, lalu koreografi koma
 * (lib/introComma.ts) sebelum rangkong masuk.
 */
export const INTRO = {
  cursorIn: 0.5,
  typeStart: 2.1,
  /** Jeda rata-rata antarhuruf; tiap huruf diberi selisih kecil seperti orang mengetik. */
  keyGap: 0.19,
  /** Jeda sesudah koma duduk sebelum rangkong masuk. */
  holdAfterComma: 0.5,
  /** Lama layar masuk ke beranda sesudah rangkong keluar. */
  exit: 1.4,
} as const;

/** Selisih kecil per huruf (pecahan dari keyGap) supaya ketikan tidak terasa mesin. */
const KEY_JITTER = [0.1, -0.25, 0.35, -0.1, 0.2, -0.3, 0.05, 0.4, -0.2, 0.15, -0.05, 0.3];

/** Waktu munculnya tiap huruf (detik), selalu naik. */
export function typingTimes(text: string, start: number = INTRO.typeStart, gap: number = INTRO.keyGap): number[] {
  const times: number[] = [];
  let t = start;
  for (let i = 0; i < text.length; i++) {
    times.push(t);
    t += gap * (1 + KEY_JITTER[i % KEY_JITTER.length]);
  }
  return times;
}

/**
 * Ukuran yang dipakai menyusun lintasan: layar, kotak teks, dan panjang
 * rangkong di bidang teks (dari titik asal model ke ujung paruh dan ke ujung ekor, px).
 */
export type FlightLayout = {
  vw: number;
  vh: number;
  textW: number;
  textH: number;
  birdFront: number;
  birdBack: number;
  /** Pusat koma dari pusat teks (px): rangkong muncul di sini. */
  comma: { x: number; y: number };
};
