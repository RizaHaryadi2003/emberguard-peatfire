// Penentu tayang-tidaknya animasi pembuka menu Modul. Murni: tidak menyentuh
// DOM sendiri; skrip teks di bawah dijalankan apa adanya di <head> tata letak
// akar (sebelum halaman digambar), dan fungsi `openingMode` dipakai komponen
// saat pengguna berpindah ke /modul dari halaman lain di dalam situs.
//
// Kelas pada <html>:
//   - `modul-opening-play`   : animasi diputar, daftar modul menunggu;
//   - `modul-opening-static` : versi diam (pengguna meminta gerak dikurangi);
//   - `modul-opening-reveal` : pembuka sedang memudar, daftar modul tampil di baliknya.
// Tanpa kelas: langsung daftar modul (sudah dilihat dalam sesi ini, bukan
// halaman /modul, atau ponsel/tablet).

import { LANG_PREFIX_PATTERN, splitPath } from "@/lib/i18n/locales";

/** Kunci sessionStorage: pembuka menu Modul sudah dilihat dalam sesi ini. */
export const OPENING_SEEN_KEY = "emberguard-pembuka-modul";

/** Peristiwa jendela saat pembuka selesai dan daftar modul mulai tampil. */
export const OPENING_DONE = "emberguard:pembuka-modul-selesai";

export const OPENING_PLAY_CLASS = "modul-opening-play";
export const OPENING_STATIC_CLASS = "modul-opening-static";
/** Kelas saat pembuka memudar dan daftar modul sudah mulai tampil di baliknya. */
export const OPENING_REVEAL_CLASS = "modul-opening-reveal";

/** Lebar jendela terkecil (px CSS) yang memutar pembuka; laptop adalah sasaran utama. */
export const OPENING_MIN_WIDTH = 1024;

export type OpeningMode = "play" | "static" | "none";

export type OpeningEnv = {
  path: string;
  seen: boolean;
  reducedMotion: boolean;
  coarse: boolean;
  width: number;
};

/** Apakah alamat ini halaman daftar modul (bukan modul di dalamnya)? */
export function isModuleIndex(pathname: string): boolean {
  // Awalan bahasa (/en/modul) diabaikan.
  const path = splitPath(pathname).path;
  return path === "/modul" || path === "/modul/";
}

/** Keputusan yang sama dengan skrip <head>, untuk perpindahan di dalam situs. */
export function openingMode(env: OpeningEnv): OpeningMode {
  if (!isModuleIndex(env.path) || env.seen) return "none";
  if (env.coarse || env.width < OPENING_MIN_WIDTH) return "none";
  return env.reducedMotion ? "static" : "play";
}

/** Baca tanda "sudah dilihat"; penyimpanan yang diblokir dianggap belum. */
export function readSeen(storage: Pick<Storage, "getItem"> | null | undefined): boolean {
  try {
    return storage?.getItem(OPENING_SEEN_KEY) === "1";
  } catch {
    return false;
  }
}

/** Tulis tanda "sudah dilihat"; kegagalan (mode privat, dsb.) diabaikan. */
export function writeSeen(storage: Pick<Storage, "setItem"> | null | undefined): void {
  try {
    storage?.setItem(OPENING_SEEN_KEY, "1");
  } catch {
    // Tanpa penyimpanan, pembuka tampil lagi di kunjungan berikutnya; tidak apa.
  }
}

/** Skrip penentu sebelum halaman digambar (isinya sama dengan `openingMode`). */
export const OPENING_GATE_SCRIPT = `(function(){try{var p=location.pathname.replace(new RegExp("${LANG_PREFIX_PATTERN}"),"")||"/";if(p!=="/modul"&&p!=="/modul/")return;if(sessionStorage.getItem("${OPENING_SEEN_KEY}")==="1")return;if(matchMedia("(pointer: coarse)").matches||innerWidth<${OPENING_MIN_WIDTH})return;document.documentElement.classList.add(matchMedia("(prefers-reduced-motion: reduce)").matches?"${OPENING_STATIC_CLASS}":"${OPENING_PLAY_CLASS}")}catch(e){}})();`;

/**
 * Jumlah garis yang digambar menurut kecepatan yang terukur di awal: bila
 * laptop tidak sanggup ±50 gambar per detik, garis dikurangi supaya gerak
 * tetap mulus (lebih baik sedikit lebih jarang daripada tersendat).
 */
export function particleBudget(fps: number, full: number): number {
  if (!Number.isFinite(fps) || fps >= 50) return full;
  if (fps >= 38) return Math.round(full * 0.7);
  return Math.round(full * 0.45);
}
