"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import Link from "@/components/i18n/LocaleLink";
import { HERO_POSTER, HERO_VIDEOS } from "@/config/assets";
import { FACTOR_FOCUS, HERO_HREFS } from "@/config/hero-content";
import { useDict, useLang } from "@/components/i18n/LocaleProvider";
import EyebrowRotator from "./EyebrowRotator";
import RingLogo from "@/components/layout/RingLogo";
import FactorWheel from "./FactorWheel";
import HeroLines from "./HeroLines";
import HeroVideo from "./HeroVideo";
import { useHeroScroll } from "./useHeroScroll";
import { skyDrive } from "@/lib/sky/drive";

const noopSubscribe = () => () => {};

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
 * Saat digulir, hero ditahan di layar (useHeroScroll): judul pergi, lalu
 * kalimat pembuka, kutipan, dan satu paragraf bergantian muncul di tengah
 * garis lingkaran, disusul roda faktor yang diperbesar ke satu faktor.
 * Teksnya ada di kamus per bahasa (config/i18n/<bahasa>/home.ts).
 */
export default function HeroSection() {
  const hasVideo = HERO_VIDEOS.length > 0;
  const lang = useLang();
  const t = useDict().home;
  const [videoShown, setVideoShown] = useState(false);
  const pinRef = useRef<HTMLDivElement>(null);
  const heroRef = useRef<HTMLDivElement>(null);
  const blocksRef = useRef<(HTMLElement | null)[]>([]);
  const wheelRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<SVGPathElement>(null);
  const ghostRef = useRef<HTMLDivElement>(null);
  const wavesRef = useRef<HTMLCanvasElement>(null);
  const linesRef = useRef<HTMLDivElement>(null);
  // Salinan logo dipasang lewat portal ke body (di depan navigasi), jadi baru
  // ada sesudah komponen terpasang di peramban.
  const mounted = useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );
  // Pengali lebar garis kiri-kanan; diubah urutan gulir, dibaca HeroLines.
  const spreadRef = useRef(1);
  const markersRef = useRef<(HTMLDivElement | null)[]>([]);
  const coverRef = useRef<HTMLDivElement>(null);
  const coverTitleRef = useRef<HTMLHeadingElement>(null);
  // Objek stabil supaya urutan gulir tidak dibangun ulang tiap render.
  const wheel = useMemo(
    () => ({
      root: wheelRef,
      ring: ringRef,
      markers: markersRef,
      focusIndex: FACTOR_FOCUS,
      ghost: ghostRef,
      waves: wavesRef,
      lines: linesRef,
      cover: coverRef,
      coverTitle: coverTitleRef,
    }),
    [],
  );
  // Bahasa ikut sebagai pemicu: teks yang dipecah per baris (SplitText) dibuat
  // ulang (key={lang}) dan urutan gulirnya dibangun ulang sebelum digambar.
  useHeroScroll({ pin: pinRef, hero: heroRef, blocks: blocksRef, wheel, spread: spreadRef, ready: mounted, lang });

  // Selama video menutupi layar, langit tidak perlu digambar (bingkai terakhirnya tetap).
  useEffect(() => {
    skyDrive.covered = videoShown;
    return () => {
      skyDrive.covered = false;
    };
  }, [videoShown]);

  return (
    // Pembungkus yang ditahan; transform pembuka (#beranda) tetap di section.
    <div ref={pinRef}>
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

        {/* Riak bulat bertimbul di latar saat logo turun dan lingkaran faktor
            terbentuk (useHeroScroll, lib/heroWaves.ts). */}
        <canvas ref={wavesRef} aria-hidden className="pointer-events-none absolute inset-0 z-[15] h-full w-full" />

        {/* Garis lingkaran kiri-kanan; memudar saat lingkaran faktor dimulai. */}
        <div ref={linesRef} className="pointer-events-none absolute inset-0 z-20">
          <HeroLines light spread={spreadRef} />
        </div>

        {/* Label, judul, dan tombol di tengah layar */}
        <div
          ref={heroRef}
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

        {/* Urutan teks gulir: tersembunyi sampai digerakkan useHeroScroll. */}
        <div
          aria-label={t.story.label}
          className="pointer-events-none absolute inset-0 z-40 flex items-center justify-center px-5 text-center text-[#f1f1f1] [perspective:900px]"
        >
          <div ref={(el) => { blocksRef.current[0] = el; }} className="story-block absolute">
            <h2 data-split className="story-opening font-marcellus">
              {t.story.opening}
            </h2>
          </div>
          <figure ref={(el) => { blocksRef.current[1] = el; }} className="story-block absolute">
            <blockquote data-split className="story-quote font-marcellus">
              “{t.story.quote.text}”
            </blockquote>
            <figcaption className="story-author font-marcellus">
              {t.story.quote.author}
            </figcaption>
          </figure>
          <div ref={(el) => { blocksRef.current[2] = el; }} className="story-block absolute">
            <p key={lang} data-split className="story-paragraph font-marcellus">
              {t.story.paragraph}
            </p>
          </div>
          {t.story.bridge.map((line, i) => (
            <div
              key={line}
              ref={(el) => { blocksRef.current[3 + i] = el; }}
              data-pace="short"
              className="story-block absolute"
            >
              <p data-split className="story-bridge font-marcellus">
                {line}
              </p>
            </div>
          ))}

          <FactorWheel
            factors={t.factors}
            rootRef={wheelRef}
            ringRef={ringRef}
            markerRefs={markersRef}
          />
        </div>

        {/* Salinan logo navigasi yang turun dan menggambar lingkaran faktor.
            Dipasang di body agar berada di depan kartu navigasi, sehingga
            yang tampak lepas adalah logo itu sendiri. */}
        {mounted &&
          createPortal(
            <div ref={ghostRef} aria-hidden className="factor-ghost pointer-events-none">
              <RingLogo className="h-full w-full" />
            </div>,
            document.body,
          )}

        {/* Layar krem hasil pembesaran faktor: jembatan ke bagian berikutnya
            (rancangannya belum ditentukan pengguna). */}
        <div aria-hidden className="factor-cover pointer-events-none absolute left-1/2 top-1/2 z-[45]" ref={coverRef} />
        <div className="pointer-events-none absolute inset-0 z-[46] flex items-center justify-center">
          <h2 ref={coverTitleRef} className="factor-cover-title font-marcellus">
            {t.factors[FACTOR_FOCUS]}
          </h2>
        </div>
      </section>
    </div>
  );
}
