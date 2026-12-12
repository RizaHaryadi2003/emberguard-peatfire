"use client";

import { useEffect, useState } from "react";
import Link from "@/components/i18n/LocaleLink";
import { HERO_POSTER, HERO_VIDEOS } from "@/config/assets";
import { HERO_HREFS } from "@/config/hero-content";
import { useDict } from "@/components/i18n/LocaleProvider";
import EyebrowRotator from "./EyebrowRotator";
import HeroLines from "./HeroLines";
import HeroVideo from "./HeroVideo";
import { skyDrive } from "@/lib/sky/drive";

/** Video muncul setelah garis selesai melebar (lihat HeroLines: jeda 0,5 s + 1,9 s). */
const VIDEO_REVEAL_MS = 2100;

/**
 * Hero layar penuh beranda.
 * Urutan lapisan (z-index): langit berbintang situs (di belakang halaman) →
 * video (0) → peredup (10) → garis lingkaran (20) → label, judul, dan tombol (50).
 * Navigasi ada di atas semuanya.
 *
 * Hero tembus pandang: sebelum video tampil (dan tanpa video) latarnya langit
 * berbintang. Garis lingkaran selalu terang, di langit maupun di atas video.
 * Begitu video tampil, peredup menjaga teks tetap terbaca dan langit berhenti
 * digambar karena tertutup (skyDrive.covered); saat keluar dari Beranda, video
 * memudar bersama isi halaman dan memperlihatkan langit di bawahnya.
 *
 * Hero tidak ditahan saat digulir: halaman bergulir biasa ke bagian berikutnya
 * (app/[lang]/page.tsx). Teksnya ada di kamus per bahasa
 * (config/i18n/<bahasa>/home.ts).
 */
export default function HeroSection() {
  const hasVideo = HERO_VIDEOS.length > 0;
  const t = useDict().home;
  const [videoShown, setVideoShown] = useState(false);

  // Selama video menutupi layar, langit tidak perlu digambar (bingkai terakhirnya tetap).
  useEffect(() => {
    skyDrive.covered = videoShown;
    return () => {
      skyDrive.covered = false;
    };
  }, [videoShown]);

  return (
    <section
      id="beranda"
      className="relative h-[100dvh] w-full overflow-clip"
    >
      {hasVideo && (
        <>
          <HeroVideo
            clips={HERO_VIDEOS}
            poster={HERO_POSTER}
            revealDelayMs={VIDEO_REVEAL_MS}
            onShown={() => setVideoShown(true)}
          />
          {/* Peredup tipis agar teks putih tetap terbaca di atas video yang terang. */}
          <div
            aria-hidden
            className={`absolute inset-0 z-10 bg-black/35 transition-opacity duration-[900ms] ${
              videoShown ? "opacity-100" : "opacity-0"
            }`}
          />
        </>
      )}

      {/* Garis lingkaran kiri-kanan. */}
      <div className="pointer-events-none absolute inset-0 z-20">
        <HeroLines light />
      </div>

      {/* Label, judul, dan tombol di tengah layar */}
      <div
        className="absolute inset-0 z-50 flex flex-col items-center justify-center px-5 pb-[4vh] text-center"
      >
        <div className="hero-anim hero-fade" style={{ animationDelay: "0.2s" }}>
          <EyebrowRotator prefix={t.eyebrow.prefix} words={t.eyebrow.words} />
        </div>

        <h1
          className="hero-anim hero-reveal type-display mt-5 text-[#f1f1f1]"
          style={{ animationDelay: "0.3s" }}
        >
          <span className="block">{t.heading.line1}</span>
          <span className="block">{t.heading.line2}</span>
        </h1>

        <p
          className="hero-anim hero-fade mt-4 max-w-[34rem] text-[15px] leading-relaxed text-[#f1f1f1]/90"
          style={{ animationDelay: "0.4s" }}
        >
          {t.summary}
        </p>

        <div
          className="hero-anim hero-fade mt-7 flex w-full max-w-[320px] flex-col gap-2.5 sm:w-auto sm:max-w-none sm:flex-row"
          style={{ animationDelay: "0.5s" }}
        >
          <Link
            href={HERO_HREFS.primary}
            className="btn-cream sm:w-[164px]"
          >
            {t.actions.primary}
          </Link>
          <Link
            href={HERO_HREFS.secondary}
            className="btn-line sm:w-[164px]"
          >
            {t.actions.secondary}
          </Link>
        </div>
        <Link
          href={HERO_HREFS.urgent}
          className="hero-anim hero-fade mt-5 text-[13.5px] text-[#f1f1f1]/90 underline decoration-[#f0a35e] underline-offset-[6px] hover:text-white"
          style={{ animationDelay: "0.6s" }}
        >
          {t.urgent}
        </Link>
      </div>
    </section>
  );
}
