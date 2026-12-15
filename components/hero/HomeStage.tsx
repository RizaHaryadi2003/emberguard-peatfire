"use client";

import { useEffect, useState } from "react";
import { HERO_POSTER, HERO_VIDEOS } from "@/config/assets";
import { skyDrive } from "@/lib/sky/drive";
import HeroVideo from "./HeroVideo";

/** Video muncul setelah garis selesai melebar (lihat HeroLines: jeda 0,5 s + 1,9 s). */
const VIDEO_REVEAL_MS = 2100;

/**
 * Panggung Beranda: video hutan menempel di layar sepanjang halaman, dan
 * seluruh isi Beranda (hero, "Kenapa ini penting", "Mulai dari mana?")
 * bergulir di atasnya.
 *
 * Caranya hanya CSS: lapisan video `sticky` setinggi layar, lalu isi ditarik
 * naik setinggi layar yang sama (margin negatif) agar dimulai dari atas.
 * Tidak ada JavaScript yang mengikuti gulir, jadi ringan di laptop menengah.
 *
 * Urutan lapisan: langit berbintang situs (di belakang halaman) → video →
 * peredup tipis → isi halaman. Sebelum video tampil (dan tanpa video) latarnya
 * langit berbintang. Begitu video tampil, langit berhenti digambar karena
 * tertutup (skyDrive.covered); saat keluar dari Beranda, video memudar bersama
 * isi halaman dan memperlihatkan langit di bawahnya.
 *
 * Tinggi lapisan memakai lvh (tinggi layar terbesar) supaya di ponsel tidak
 * ada celah saat bilah alamat peramban menyusut.
 *
 * Di ponsel (< 768 px) video tidak dipasang sama sekali, jadi juga tidak
 * diunduh: latarnya langit berbintang yang sama dengan halaman modul dan
 * simulasi (permintaan Riza 15 Des 2026, video di layar sempit dinilai jelek).
 */
export default function HomeStage({ children }: { children: React.ReactNode }) {
  const [wide, setWide] = useState(false);
  const hasVideo = wide && HERO_VIDEOS.length > 0;
  const [videoShown, setVideoShown] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 768px)");
    const update = () => {
      setWide(mq.matches);
      // Layar menyempit saat video sudah tampil: langit harus digambar lagi.
      if (!mq.matches) setVideoShown(false);
    };
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  // Selama video menutupi layar, langit tidak perlu digambar (bingkai terakhirnya tetap).
  useEffect(() => {
    skyDrive.covered = videoShown;
    return () => {
      skyDrive.covered = false;
    };
  }, [videoShown]);

  return (
    <div className="relative">
      <div aria-hidden className="pointer-events-none sticky top-0 h-[100lvh] w-full overflow-clip">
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
              className={`absolute inset-0 z-10 bg-black/35 transition-opacity duration-[900ms] ${
                videoShown ? "opacity-100" : "opacity-0"
              }`}
            />
          </>
        )}
      </div>
      <div className="relative z-10 -mt-[100lvh]">{children}</div>
    </div>
  );
}
