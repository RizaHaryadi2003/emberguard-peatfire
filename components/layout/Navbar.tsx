"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import Link from "@/components/i18n/LocaleLink";
import { useDict } from "@/components/i18n/LocaleProvider";
import { NAV_LINKS } from "@/config/hero-content";
import { splitPath } from "@/lib/i18n/locales";
import LanguageButton from "./LanguageButton";
import RingLogo from "./RingLogo";
import SiteSoundButton from "./SiteSoundButton";

/** Menu aktif: "/" hanya untuk beranda, halaman lain juga mencakup sub-halamannya. Awalan bahasa diabaikan. */
function isActive(pathname: string, href: string) {
  const path = splitPath(pathname).path;
  return href === "/" ? path === "/" : path === href || path.startsWith(`${href}/`);
}

/** Warna kartu navigasi: krem, teks abu tua, garis tepi tipis. */
const CARD = "rounded-lg border border-[#474747]/35 bg-[#f2efe9] text-[#474747]";

/**
 * Navigasi tetap di semua halaman, berupa kartu krem kecil:
 * kiri tombol Suara, tengah logo bulat (kembali ke beranda), kanan tombol Menu.
 * Menu membuka daftar bernomor di kartu kedua tepat di bawahnya.
 *
 * Kartu berada di tengah atas di semua ukuran layar; di ponsel ia dibuat
 * ringkas (196 px) supaya tidak bertemu tombol bahasa di pojok kanan atas.
 */
export default function Navbar() {
  const pathname = usePathname();
  const t = useDict().common;
  const [open, setOpen] = useState(false);
  // Ditutup karena memilih halaman: menu hilang seketika (tanpa animasi tutup),
  // supaya cuplikan perpindahan halaman tidak merekam menu yang setengah terbuka.
  const [instant, setInstant] = useState(false);
  const rootRef = useRef<HTMLElement>(null);

  // Tutup menu saat pindah halaman.
  const [lastPath, setLastPath] = useState(pathname);
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setOpen(false);
  }

  // Tutup menu dengan Escape atau klik di luar navigasi.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    const onDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onDown);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onDown);
    };
  }, [open]);

  return (
    <>
    {/* Tombol bahasa di pojok kanan atas, di luar kartu navigasi (LanguageButton). */}
    <LanguageButton />
    {/* Navigasi tidak ikut beranimasi saat pindah halaman (globals.css, kelas
        site-nav). Namanya berganti tiap halaman supaya navigasi lama menjadi
        cuplikan "lama" sendiri: Safari menumpuk cuplikan lama di atas semua yang
        baru dan mengabaikan z-index, jadi hanya cuplikan lama yang bisa berada di
        atas isi halaman yang sedang memudar keluar. */}
    <nav
      ref={rootRef}
      aria-label={t.nav.label}
      style={{ viewTransitionName: `site-nav${pathname.replace(/[^a-z0-9]+/gi, "-")}`, viewTransitionClass: "site-nav" }}
      className="site-nav font-marcellus fixed left-1/2 top-2 z-[110] w-[196px] -translate-x-1/2 md:top-4 md:w-[300px]"
    >
      {/* Kartu utama */}
      <div className={`${CARD} relative flex h-11 items-center justify-between px-3 md:h-[50px]`}>
        <SiteSoundButton />

        <Link
          href="/"
          aria-label={t.nav.home(t.brand)}
          className="absolute left-1/2 -translate-x-1/2 transition-transform duration-500 hover:rotate-45"
        >
          <RingLogo className="h-[30px] w-[30px]" />
        </Link>

        <div className="flex items-center gap-3 md:gap-3.5">
        <button
          type="button"
          onClick={() => {
            setInstant(false);
            setOpen((v) => !v);
          }}
          aria-expanded={open}
          aria-controls="menu-utama"
          className="type-label flex cursor-pointer items-center gap-2 transition-opacity hover:opacity-70"
        >
          <span>{open ? t.nav.close : t.nav.menu}</span>
          {/* Dua titik: tegak saat tertutup, mendatar saat terbuka */}
          <span
            aria-hidden
            className={`flex flex-col gap-[3px] transition-transform duration-300 ${open ? "rotate-90" : ""}`}
          >
            <span className="h-1 w-1 rounded-full bg-current" />
            <span className="h-1 w-1 rounded-full bg-current" />
          </span>
        </button>
        </div>
      </div>

      {/* Kartu daftar menu: tinggi membuka mulus, lalu butir muncul bergiliran (lihat .nav-menu di globals.css) */}
      {/* Daftar menu lebih lebar daripada kartu di ponsel, jadi ia dipusatkan
          terhadap kartu (sama dengan tengah layar) lewat pembungkus ini;
          .nav-menu sendiri memakai transform untuk animasinya. */}
      <div className="relative left-1/2 mt-1.5 w-[calc(100vw-1rem)] max-w-[300px] -translate-x-1/2 md:w-full">
      <div id="menu-utama" inert={!open} data-open={open} data-instant={instant} className="nav-menu w-full">
        <div className="min-h-0 overflow-hidden">
          <ol className={CARD}>
            {NAV_LINKS.map((link, i) => {
              const active = isActive(pathname, link.href);
              return (
                <li
                  key={link.href}
                  className="nav-menu-item border-b border-[#474747]/20 last:border-b-0"
                  style={{ "--i": i } as React.CSSProperties}
                >
                  <Link
                    href={link.href}
                    onClick={() => {
                      setInstant(true);
                      setOpen(false);
                    }}
                    aria-current={active ? "page" : undefined}
                    className="flex items-baseline gap-3.5 px-3.5 py-2.5 transition-colors hover:bg-[#474747]/[0.06]"
                  >
                    <span className="w-4 text-[10px] text-[#474747]/65">{i + 1}.</span>
                    <span className="text-[17px] leading-tight">{t.nav.links[link.key]}</span>
                    {active && <span aria-hidden className="ml-auto h-1 w-1 self-center rounded-full bg-[#474747]" />}
                  </Link>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
      </div>
    </nav>
    </>
  );
}
