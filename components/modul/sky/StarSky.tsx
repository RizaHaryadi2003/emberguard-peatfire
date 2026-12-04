"use client";

import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { OPENING_PLAY_CLASS, OPENING_STATIC_CLASS } from "@/lib/opening/gate";
import { skyDrive } from "@/lib/sky/drive";
import { SKY_COUNT, SKY_HALO, SKY_HALO_GAIN, SKY_LIST_FPS, SKY_SEED, SKY_WIDE_MIN, paintSky, skyFrame } from "@/lib/sky/stars";

// Latar halaman daftar modul (dan pembuka di atasnya): hitam, bintang halus,
// dan kabut hijau hutan yang tipis di tepi bawah serta sudut atas. Dipasang
// tetap di layar (fixed, z-0, sebelum <main>), jadi tidak digambar ulang saat
// digulir. Halaman lain tetap memakai SectionBackdrop.
//
// Tanpa kedipan, tanpa tag skrip:
//   1. Server merender bingkai awal sebagai SVG (lapisan laptop, 800 bintang;
//      layar sempit memakai 250 bintang pertama lewat CSS). Hasilnya
//      deterministik (benih tetap), jadi markup server = klien.
//   2. Sebelum peramban menggambar (efek tata letak), kanvas menggambar
//      bingkai t = 0 yang sama persis, lalu SVG dilepas dari DOM oleh React.
//   3. Kanvas melanjutkan geser dan kedip pelan.
//
// Beban dijaga rendah: selama pembuka satu gambar per bingkai; di daftar modul
// paling banyak 30 gambar per detik dan BERHENTI selama pengguna menggulir;
// berhenti saat tab tersembunyi; gerak dikurangi = gambar diam. Kecerahan
// (penuh selama pembuka, lebih redup di daftar) diatur CSS dari kelas pembuka
// pada <html> (app/globals.css, .star-sky-*).

/** Gambar ditunda selama sekian milidetik sejak gulir terakhir. */
const SCROLL_PAUSE_MS = 180;

/** Bingkai awal SVG (server dan klien menghasilkan markup yang sama). */
function StarFrame() {
  const wide = useMemo(() => skyFrame(SKY_COUNT.wide, SKY_SEED), []);
  const narrow = useMemo(() => skyFrame(SKY_COUNT.narrow, SKY_SEED), []);
  const svg = (frame: typeof wide, cls: string) => (
    <svg className={`star-sky-frame ${cls} absolute inset-0 size-full`} viewBox="0 0 1000 1000" preserveAspectRatio="none">
      {frame.groups.map((g) => (
        // Ujung persegi, tebal tetap dalam px, tanpa isi: diatur CSS (.star-sky-frame path) supaya HTML ringkas.
        <path key={`${g.size}|${g.alpha}|${g.color}`} d={g.d} stroke={g.color} strokeOpacity={g.alpha} strokeWidth={g.size} />
      ))}
    </svg>
  );
  return (
    <>
      {svg(wide, "star-sky-frame-wide")}
      {svg(narrow, "star-sky-frame-narrow")}
      <div className="star-sky-frame star-sky-frame-wide absolute inset-0">
        {wide.halos.map((h, i) => (
          <span
            key={i}
            className="absolute rounded-full"
            style={{
              left: `calc(${(h.x * 100).toFixed(3)}% - ${SKY_HALO}px)`,
              top: `calc(${(h.y * 100).toFixed(3)}% - ${SKY_HALO}px)`,
              width: SKY_HALO * 2,
              height: SKY_HALO * 2,
              background: `radial-gradient(circle closest-side, rgb(${h.rgb.join(" ")} / ${(h.alpha * SKY_HALO_GAIN).toFixed(3)}), rgb(${h.rgb.join(" ")} / 0))`,
            }}
          />
        ))}
      </div>
    </>
  );
}

export default function StarSky() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  // Setelah kanvas menggambar bingkai pertamanya, SVG awal dilepas dari DOM.
  const [live, setLive] = useState(false);

  useLayoutEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const html = document.documentElement.classList;
    const narrow = () => innerWidth < SKY_WIDE_MIN || matchMedia("(pointer: coarse)").matches;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const opening = () => html.contains(OPENING_PLAY_CLASS) || html.contains(OPENING_STATIC_CLASS);
    // Waktu langit dihitung sejak dipasang: bingkai pertama (t = 0) sama dengan SVG awal.
    const origin = performance.now();
    skyDrive.spread = 0;
    skyDrive.streak = 0;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const draw = (now: number) => {
      const n = narrow();
      paintSky(canvas, {
        t: (now - origin) / 1000,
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
    let last = origin;
    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(innerWidth * dpr);
      canvas.height = Math.round(innerHeight * dpr);
      draw(last);
    };
    resize();
    // SVG awal dilepas tepat setelah kanvas tergambar, sebelum peramban menggambar.
    setLive(true);
    window.addEventListener("resize", resize);

    let lastScroll = -1e9;
    const onScroll = () => {
      lastScroll = performance.now();
    };
    window.addEventListener("scroll", onScroll, { passive: true });

    let raf = 0;
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      if (document.hidden) return;
      if (!opening()) {
        if (now - lastScroll < SCROLL_PAUSE_MS) return;
        if (now - last < 1000 / SKY_LIST_FPS - 1) return;
      }
      last = now;
      draw(now);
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

  return (
    <div aria-hidden className="star-sky pointer-events-none fixed inset-0 z-0">
      {/* Kabut hijau hutan: tepi bawah naik ±38% tinggi layar, dan pendar samar di sudut atas. */}
      <div className="star-sky-fogwrap absolute inset-0">
        <div className="star-sky-fog absolute inset-0" />
      </div>
      <div className="star-sky-stars absolute inset-0">
        {!live && <StarFrame />}
        <canvas ref={canvasRef} className="absolute inset-0 size-full" />
      </div>
    </div>
  );
}
