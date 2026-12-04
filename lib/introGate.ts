// Penanda keadaan pembuka situs.
//
// Skrip kecil di <head> tata letak akar (app/layout.tsx) berjalan sekali saat
// halaman dimuat, sebelum digambar, dan memberi kelas pada <html>:
//   - `intro-playing` : pembuka akan diputar (beranda adalah halaman pertama
//                       yang dibuka dalam sesi ini);
//   - `intro-skip`    : pembuka dilewati (sudah pernah dilihat, halaman pertama
//                       bukan beranda, pengguna meminta gerak dikurangi, atau
//                       perangkatnya ponsel/tablet: layar sentuh atau jendela
//                       lebih sempit dari INTRO_MIN_WIDTH). Di ponsel beranda
//                       langsung tampil utuh tanpa pembuka.
// Berpindah ke beranda dari halaman lain di dalam situs tidak memutar pembuka.
// Selama `intro-playing`, animasi beranda ditahan; saat pembuka selesai,
// kelas itu dilepas dan peristiwa INTRO_DONE dikirim.

import { LANG_PREFIX_PATTERN } from "@/lib/i18n/locales";

/** Kunci sessionStorage: pembuka sudah ditonton dalam sesi ini. */
export const INTRO_SEEN_KEY = "emberguard-pembuka";

/** Peristiwa jendela saat pembuka selesai dan beranda mulai tampil. */
export const INTRO_DONE = "emberguard:pembuka-selesai";

/** Lebar jendela terkecil (px CSS) yang memutar pembuka; di bawahnya dianggap ponsel/tablet. */
export const INTRO_MIN_WIDTH = 768;

/**
 * Skrip penentu sebelum halaman digambar (dijalankan apa adanya di <script>).
 * Pemeriksaan ponsel ada di skrip yang sama supaya pembuka tidak sempat
 * berkedip muncul lalu hilang.
 */
export const INTRO_GATE_SCRIPT = `(function(){var d=document.documentElement;try{if((location.pathname.replace(new RegExp("${LANG_PREFIX_PATTERN}"),"")||"/")==="/"&&sessionStorage.getItem("${INTRO_SEEN_KEY}")!=="1"&&!matchMedia("(prefers-reduced-motion: reduce)").matches&&!matchMedia("(pointer: coarse)").matches&&innerWidth>=${INTRO_MIN_WIDTH}){d.classList.add("intro-playing");return}}catch(e){}d.classList.add("intro-skip")})();`;

/** Apakah pembuka sedang ditayangkan (animasi beranda harus menunggu)? */
export function introPlaying(): boolean {
  return typeof document !== "undefined" && document.documentElement.classList.contains("intro-playing");
}

/** Jalankan `fn` sekarang, atau setelah pembuka selesai bila sedang ditayangkan. */
export function afterIntro(fn: () => void): () => void {
  if (!introPlaying()) {
    fn();
    return () => {};
  }
  const handler = () => fn();
  window.addEventListener(INTRO_DONE, handler, { once: true });
  return () => window.removeEventListener(INTRO_DONE, handler);
}
