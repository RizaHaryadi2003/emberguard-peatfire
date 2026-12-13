/**
 * Narator per babak: satu klip penjelasan untuk tiap babak, diputar hanya
 * saat pembaca menekan "Dengarkan" (tidak pernah otomatis).
 *
 * Naskahnya di config/narasi/<modul>.ts, audionya di
 * public/audio/narasi/<modul>/babak-01.mp3 dan seterusnya, dibangkitkan
 * dengan scripts/build-narration.mts.
 */

/** Satu klip naskah narator. */
export type NarrationClip = {
  /**
   * Teks yang diucapkan; angka dan satuan sudah dieja. Boleh memuat tag
   * ekspresi Eleven v3 dalam kurung siku (lihat EXPRESSION_TAGS) yang ikut
   * dikirim ke ElevenLabs tetapi tidak pernah tampil di layar.
   */
  text: string;
  /** Catatan arahan nada untuk manusia; tidak dikirim ke pembangkit suara. */
  direction: string;
};

/** Kunci klip babak ke-`act` (dihitung dari 0): "babak-01", "babak-02", … */
export function actClipKey(act: number): string {
  return `babak-${String(act + 1).padStart(2, "0")}`;
}

/** Semua kunci klip untuk modul dengan `actCount` babak. */
export function actClipKeys(actCount: number): string[] {
  return Array.from({ length: actCount }, (_, i) => actClipKey(i));
}

/** Alamat berkas audio sebuah klip. */
export function clipSrc(modul: string, act: number): string {
  return `/audio/narasi/${modul}/${actClipKey(act)}.mp3`;
}

/**
 * Tag ekspresi Eleven v3 yang boleh dipakai di naskah. Tag berbahasa Inggris
 * sesuai dokumentasi ElevenLabs, dan dibatasi pada nada narator dokumenter
 * untuk usia 17 tahun ke atas: tanpa [excited], [laughs], dan sejenisnya.
 */
export const EXPRESSION_TAGS = ["warmly", "curious", "serious", "softly", "ominous", "hopeful", "encouraging"] as const;

/** Paling banyak tag per klip, supaya bacaan tidak berlebihan. */
export const MAX_TAGS_PER_CLIP = 3;

/** Tag dalam kurung siku yang ada di teks, tanpa kurungnya. */
export function audioTags(text: string): string[] {
  return [...text.matchAll(/\[([^\]]*)\]/g)].map((m) => m[1]);
}

/** Teks tanpa tag dan tanpa jeda "..." (yang benar-benar diucapkan). */
export function spokenText(text: string): string {
  return text
    .replace(/\[[^\]]*\]\s*/g, "")
    .replace(/\s*\.\.\.\s*/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Teks yang aman diucapkan pembangkit suara: tanpa angka, tanda persen, atau
 * singkatan satuan. Tag ekspresi diperiksa terpisah (audioTags).
 */
export function isSpeakable(text: string): boolean {
  return !/\d|%|°|\bcm\b|\bkm\b|\bkg\b|\bm²|\bha\b|\[|\]/.test(spokenText(text));
}

/** Seruan gaya lama yang tidak dipakai lagi di naskah narator. */
const CASUAL = /\b(eh|wah|lho|nah|kok|yuk|dong|sih)\b/i;

export function isCalm(text: string): boolean {
  return !CASUAL.test(text);
}
