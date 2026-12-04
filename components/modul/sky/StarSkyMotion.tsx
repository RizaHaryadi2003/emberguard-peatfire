"use client";

import { useLayoutEffect } from "react";
import { OPENING_PLAY_CLASS, OPENING_STATIC_CLASS } from "@/lib/opening/gate";
import { skyDrive } from "@/lib/sky/drive";
import { SKY_CANVAS_ID, SKY_COUNT, SKY_LIST_FPS, SKY_SEED, SKY_WIDE_MIN, paintSky } from "@/lib/sky/stars";

// Gerak langit berbintang: geser sangat pelan dan kedip samar, dilanjutkan
// dari bingkai pertama yang sudah digambar skrip sebaris (StarSky.tsx).
//
// Beban dijaga rendah:
//   - selama pembuka: satu gambar per bingkai (±600 kotak kecil di kanvas 2D);
//   - di daftar modul: paling banyak 30 gambar per detik, dan BERHENTI selama
//     pengguna menggulir (kanvasnya tetap di layar, jadi tidak perlu digambar
//     ulang untuk gulir);
//   - berhenti saat tab tersembunyi; gerak dikurangi = gambar diam saja.
//
// Kecerahan (penuh selama pembuka, redup di daftar modul) diatur CSS dari
// kelas pembuka pada <html> (app/globals.css, .star-sky-canvas).

/** Gambar ditunda selama sekian milidetik sejak gulir terakhir. */
const SCROLL_PAUSE_MS = 180;

export default function StarSkyMotion() {
  // Efek tata letak: saat berpindah ke /modul dari halaman lain di dalam situs
  // (skrip sebaris tidak berjalan), langit tetap tergambar sebelum tampil.
  useLayoutEffect(() => {
    const canvas = document.getElementById(SKY_CANVAS_ID) as HTMLCanvasElement | null;
    if (!canvas) return;
    const html = document.documentElement.classList;
    const narrow = () => innerWidth < SKY_WIDE_MIN || matchMedia("(pointer: coarse)").matches;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const opening = () => html.contains(OPENING_PLAY_CLASS) || html.contains(OPENING_STATIC_CLASS);
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const draw = () => {
      const n = narrow();
      paintSky(canvas, {
        t: performance.now() / 1000,
        spread: skyDrive.spread,
        streak: skyDrive.streak,
        count: n ? SKY_COUNT.narrow : SKY_COUNT.wide,
        twinkle: !n && !still,
        seed: SKY_SEED,
        w: innerWidth,
        h: innerHeight,
        dpr,
      });
    };
    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.round(innerWidth * dpr);
      const h = Math.round(innerHeight * dpr);
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      draw();
    };
    resize();

    window.addEventListener("resize", resize);

    let lastScroll = -1e9;
    const onScroll = () => {
      lastScroll = performance.now();
    };
    window.addEventListener("scroll", onScroll, { passive: true });

    let raf = 0;
    let last = 0;
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      if (document.hidden) return;
      const playing = opening();
      if (!playing) {
        if (now - lastScroll < SCROLL_PAUSE_MS) return;
        if (now - last < 1000 / SKY_LIST_FPS - 1) return;
      }
      last = now;
      draw();
    };
    if (!still) raf = requestAnimationFrame(loop);

    // Tab tersembunyi: hentikan putaran sama sekali, lanjutkan saat terlihat lagi.
    const onVisible = () => {
      cancelAnimationFrame(raf);
      if (!document.hidden && !still) raf = requestAnimationFrame(loop);
    };
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);
  return null;
}
