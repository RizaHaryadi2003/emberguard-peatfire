/**
 * Tuntunan langkah demi langkah, bagian yang murni (tanpa React).
 *
 * Satu modul menulis naskah arahan per babak: tiap arahan menunjuk satu
 * bagian layar (`target`, nilai atribut `data-guide`) dan menunggu syaratnya
 * (`done`); arahan tanpa syarat ("Perhatikan") pindah sendiri setelah
 * waktu bacanya habis. Komponen `GuideLayer` yang menggambarnya.
 */
export type GuideStep<S> = {
  /** Bagian layar yang ditunjuk; boleh bergantung pada keadaan. */
  target: string | ((s: S) => string);
  text: string;
  /** Syarat selesai; tanpa syarat, arahan pindah sendiri setelah waktu baca. */
  done?: (s: S) => boolean;
};

/** Arahan tanpa teks: letak dan syaratnya (logika, sama untuk semua bahasa). */
export type GuideRule<S> = Omit<GuideStep<S>, "text">;

/**
 * Gabungkan aturan arahan (config/modul/<nama>.ts) dengan teksnya (kamus
 * bahasa, config/i18n/<bahasa>/modul/<nama>.ts). Jumlah babak dan arahan harus
 * sama; uji i18n memastikan semua bahasa punya jumlah teks yang sama.
 */
export function withGuideText<S>(rules: readonly (readonly GuideRule<S>[])[], texts: readonly (readonly string[])[]): GuideStep<S>[][] {
  return rules.map((act, a) => act.map((rule, i) => ({ ...rule, text: texts[a]?.[i] ?? "" })));
}

/**
 * Arahan yang sedang aktif: yang pertama belum selesai dan belum lewat
 * waktu bacanya (`acked` = jumlah arahan yang sudah lewat).
 * Syarat sebaiknya dibaca dari nilai terjauh yang pernah dicapai, supaya
 * menggeser mundur tidak menarik arahan kembali. Arahan terakhir (biasanya
 * menunjuk tombol lanjut) tidak pernah dilewati.
 */
export function guideLevel<S>(steps: readonly GuideRule<S>[], s: S, acked: number): number {
  let level = 0;
  while (level < steps.length - 1 && (level < acked || steps[level].done?.(s))) level++;
  return level;
}

/** Nilai `data-guide` yang ditunjuk arahan dalam keadaan ini. */
export function guideTarget<S>(step: GuideRule<S>, s: S): string {
  return typeof step.target === "function" ? step.target(s) : step.target;
}
