// Jeda otomatis Modul Bara di Bawah Tanah.
//
// Waktu simulasi berhenti sendiri pada dua saat, masing-masing sekali saja,
// supaya pembaca tidak melewatkan kejadian yang menjadi bahan babak
// berikutnya. Pembaca tetap bisa menjalankan waktu lagi sesudahnya.
//
// 1. Babak 01–02: bara berumur dua hari. Babak 03 butuh bara yang masih hidup.
// 2. Babak 03: permukaan menyala lagi dari bawah sesudah disiram. Pada
//    kecepatan "Cepat" kejadian ini dahulu lewat dalam sepersekian detik:
//    pesannya langsung tertimpa pesan berikutnya, dan bara sudah habis sendiri
//    sebelum Babak 04 sempat menguji pembasahan.
//
// Hanya waktu yang dihentikan; cara bara merambat dan padam tidak berubah.

/** Jam simulasi saat waktu dihentikan otomatis pada dua babak pertama. */
export const FIRST_PAUSE_HOURS = 48;

/** Indeks babak "Tak terlihat dari atas" (Babak 03). */
export const REKINDLE_ACT = 2;

/** Jeda mana yang sudah pernah terjadi. */
export type AutoPauseDone = { first: boolean; rekindle: boolean };

/**
 * Jeda yang harus terjadi sekarang, atau null.
 *
 * @param act babak yang sedang tampil (0 = Babak 01)
 * @param hours jam simulasi yang sudah berjalan
 * @param rekindled permukaan sudah menyala lagi sesudah disiram (stats.rekindleX ≠ null)
 * @param done jeda yang sudah pernah terjadi
 */
export function autoPause(act: number, hours: number, rekindled: boolean, done: AutoPauseDone): keyof AutoPauseDone | null {
  if (!done.first && act <= 1 && hours >= FIRST_PAUSE_HOURS) return "first";
  if (!done.rekindle && act === REKINDLE_ACT && rekindled) return "rekindle";
  return null;
}
