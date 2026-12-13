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
  /** Teks yang diucapkan; angka dan satuan sudah dieja. */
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
 * Teks yang aman diucapkan pembangkit suara: tanpa angka, tanda persen,
 * singkatan satuan, atau penanda emosi dalam kurung siku (gaya dokumenter
 * yang tenang, bukan gaya lama dengan "[excited]" dan sejenisnya).
 */
export function isSpeakable(text: string): boolean {
  return !/\d|%|°|\bcm\b|\bkm\b|\bkg\b|\bm²|\bha\b|\[[^\]]*\]/.test(text);
}

/** Seruan gaya lama yang tidak dipakai lagi di naskah narator. */
const CASUAL = /\b(eh|wah|lho|nah|kok|yuk|dong|sih)\b/i;

export function isCalm(text: string): boolean {
  return !CASUAL.test(text);
}
