"use client";

import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { splitPath } from "@/lib/i18n/locales";
import { OPENING_PLAY_CLASS, OPENING_STATIC_CLASS } from "@/lib/opening/gate";
import { skyDrive } from "@/lib/sky/drive";
import { SKY_COUNT, SKY_HALO, SKY_HALO_GAIN, SKY_LIST_FPS, SKY_SEED, SKY_WIDE_MIN, paintSky, skyFrame } from "@/lib/sky/stars";

// Latar SATU untuk seluruh situs: hitam, bintang halus, dan kabut hijau hutan
// yang tipis di tepi bawah serta sudut atas. Dipasang sekali di tata letak akar
// (app/layout.tsx), jadi tidak dibuat ulang saat berpindah halaman: yang
// berganti hanya isi halaman di atasnya. Letaknya tetap di layar (fixed) dan di
// belakang semua isi (z-index negatif; <body> tembus pandang, lihat globals.css).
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
// berhenti saat tab tersembunyi; gerak dikurangi = gambar diam. Langit juga
// berhenti digambar selama tertutup isi yang buram: di subhalaman modul (latar
// gelapnya sendiri) dan selama video Beranda tampil (skyDrive.covered). Kanvas
// tidak dihapus, jadi bingkai terakhir tetap ada; jam langit juga ikut berhenti,
// sehingga saat terlihat lagi bintang melanjutkan dari posisi yang sama. Kecerahan
// (penuh selama pembuka, lebih redup di daftar) diatur CSS dari kelas pembuka
// pada <html> (app/globals.css, .star-sky-*).
//
// Dipasang ulang tanpa terlihat: berpindah halaman pertama kali sesudah bahasa
// diganti di tempat membuat Next memasang ulang tata letak akar (nilai [lang]
// berubah). Kanvas dan jam langit disimpan di tingkat modul (`kept`), jadi
// pemasangan baru memindahkan KANVAS YANG SAMA (gambarnya utuh) ke wadah baru
// sebelum peramban menggambar, lalu melanjutkan jam dari detik yang sama.
// Tidak ada bingkai kosong dan bintang tidak melompat.

/** Gambar ditunda selama sekian milidetik sejak gulir terakhir. */
const SCROLL_PAUSE_MS = 180;

/** Langkah jam langit terpanjang per bingkai (ms): jeda panjang tidak membuat bintang melompat. */
const MAX_STEP_MS = 100;

/** Subhalaman modul (/modul/<nama>) menutupi langit dengan latarnya sendiri. */
const coversSky = (pathname: string) => /^\/modul\/[^/]+/.test(splitPath(pathname).path);

/** Kanvas dan jam langit yang bertahan melewati pemasangan ulang (lihat di atas). */
const kept: { canvas: HTMLCanvasElement | null; clock: number } = { canvas: null, clock: 0 };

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
  // Wadah kanvas. Kanvasnya sendiri dibuat dan dipindahkan di luar React
  // (`kept.canvas`), supaya gambar di dalamnya bertahan saat dipasang ulang.
  const holderRef = useRef<HTMLDivElement>(null);
  // Setelah kanvas menggambar bingkai pertamanya, SVG awal dilepas dari DOM.
  // Pemasangan ulang langsung memakai kanvas yang sudah tergambar.
  const [live, setLive] = useState(() => kept.canvas !== null);
  // Dibaca putaran gambar tiap bingkai, tanpa memasang ulang efeknya.
  const pathname = usePathname();
  const pathRef = useRef(pathname);
  useLayoutEffect(() => {
    pathRef.current = pathname;
  }, [pathname]);

  useLayoutEffect(() => {
    const holder = holderRef.current;
    if (!holder) return;
    const reused = kept.canvas !== null;
    const canvas = (kept.canvas ??= Object.assign(document.createElement("canvas"), { className: "absolute inset-0 size-full" }));
    holder.append(canvas);
    const html = document.documentElement.classList;
    const narrow = () => innerWidth < SKY_WIDE_MIN || matchMedia("(pointer: coarse)").matches;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const opening = () => html.contains(OPENING_PLAY_CLASS) || html.contains(OPENING_STATIC_CLASS);
    // Jam langit (detik) mulai dari 0 saat pertama dipasang: bingkai pertama sama
    // dengan SVG awal. Jam hanya maju selama langit terlihat dan tab aktif, dan
    // berlanjut dari kept.clock saat dipasang ulang.
    let clock = kept.clock;
    let prev = performance.now();
    const hidden = () => skyDrive.covered || coversSky(pathRef.current);
    if (!reused) {
      skyDrive.spread = 0;
      skyDrive.streak = 0;
    }
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const draw = () => {
      const n = narrow();
      paintSky(canvas, {
        t: clock / 1000,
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
    let last = prev;
    // Mengubah ukuran kanvas menghapus isinya, jadi langsung digambar ulang
    // (juga saat tertutup) supaya bingkai terakhir tetap ada.
    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(innerWidth * dpr);
      canvas.height = Math.round(innerHeight * dpr);
      draw();
    };
    // Kanvas lama yang ukurannya masih cocok tidak disentuh: gambarnya tetap.
    if (!reused || canvas.width !== Math.round(innerWidth * dpr) || canvas.height !== Math.round(innerHeight * dpr)) resize();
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
      const step = Math.min(now - prev, MAX_STEP_MS);
      prev = now;
      if (document.hidden || hidden()) return;
      clock += step;
      kept.clock = clock;
      if (!opening()) {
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

  return (
    <div aria-hidden className="star-sky pointer-events-none fixed inset-0">
      {/* Kabut hijau hutan: tepi bawah naik ±38% tinggi layar, dan pendar samar di sudut atas. */}
      <div className="star-sky-fogwrap absolute inset-0">
        <div className="star-sky-fog absolute inset-0" />
      </div>
      <div className="star-sky-stars absolute inset-0">
        {!live && <StarFrame />}
        <div ref={holderRef} className="absolute inset-0" />
      </div>
    </div>
  );
}
