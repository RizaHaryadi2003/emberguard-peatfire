"use client";

import { useEffect, useRef, useState } from "react";
import { useDict, useLang, useSetLang } from "@/components/i18n/LocaleProvider";
import { LANGS, LOCALES } from "@/lib/i18n/locales";

/** Warna kartu: sama dengan kartu navigasi (Navbar.tsx). */
const CARD = "rounded-lg border border-[#474747]/35 bg-[#f2efe9] text-[#474747] shadow-sm";

/**
 * Tombol bahasa di pojok kanan atas layar: kode singkat bahasa aktif ("ID").
 * Warnanya menyesuaikan latar lewat mix-blend-mode difference: putih di atas
 * latar gelap, gelap di atas latar terang, kebalikan warna di atas latar
 * berwarna, jadi selalu terbaca tanpa perlu tahu latar tiap halaman.
 * Diklik membuka kartu kecil berisi nama tiap bahasa dalam bahasanya sendiri
 * ("Indonesia", "English"), tanpa bendera. Bahasa baru muncul otomatis dari
 * lib/i18n/locales.ts.
 *
 * Tombol dan kartunya dua elemen fixed yang terpisah: elemen fixed membentuk
 * lapisan sendiri, jadi bila kartu berada di dalam lapisan yang ber-blend,
 * kartunya ikut terbalik warnanya.
 *
 * Papan ketik: Enter/Spasi membuka dan memindahkan fokus ke bahasa aktif;
 * panah atas/bawah (juga Home/End) berpindah pilihan; Enter memilih; Esc
 * menutup dan mengembalikan fokus ke tombol. Panah dipakai karena Safari, dengan
 * pengaturan bawaannya, tidak memindahkan fokus Tab ke tombol. Fokus yang
 * keluar dari kartu menutupnya. Tiap pilihan diberi atribut lang bahasanya,
 * jadi pembaca layar melafalkannya dengan benar; sesudah memilih, atribut
 * lang pada <html> ikut berganti (LocaleProvider).
 */
export default function LanguageButton() {
  const lang = useLang();
  const setLang = useSetLang();
  const t = useDict().common.language;
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const inside = (n: Node | null) => !!n && (!!rootRef.current?.contains(n) || !!cardRef.current?.contains(n));
  const buttonRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const options = () => [...(listRef.current?.querySelectorAll<HTMLButtonElement>("button") ?? [])];

  // Saat dibuka, fokus pindah ke bahasa yang sedang aktif.
  useEffect(() => {
    if (!open) return;
    const list = options();
    (list[LANGS.indexOf(lang)] ?? list[0])?.focus();
    // Hanya saat dibuka; bahasa yang berganti menutup kartu lebih dulu.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const onListKey = (e: React.KeyboardEvent) => {
    const list = options();
    const at = list.indexOf(document.activeElement as HTMLButtonElement);
    const go = (i: number) => {
      e.preventDefault();
      list[(i + list.length) % list.length]?.focus();
    };
    if (e.key === "ArrowDown") go(at + 1);
    else if (e.key === "ArrowUp") go(at - 1);
    else if (e.key === "Home") go(0);
    else if (e.key === "End") go(list.length - 1);
  };

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      buttonRef.current?.focus();
    };
    const onDown = (e: PointerEvent) => {
      if (!inside(e.target as Node)) setOpen(false);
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
    <div
      ref={rootRef}
      className="fixed right-2 top-2 z-[110] flex h-11 items-center mix-blend-difference md:right-5 md:top-4 md:h-[50px]"
      onBlur={(e) => {
        if (open && !inside(e.relatedTarget as Node | null)) setOpen(false);
      }}
    >
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls="pilihan-bahasa"
        aria-label={t.button(LOCALES[lang].label)}
        className="type-label cursor-pointer px-2 py-2 tracking-[0.06em] text-white transition-opacity hover:opacity-70"
      >
        {LOCALES[lang].short}
      </button>
    </div>
      <div
        ref={cardRef}
        onBlur={(e) => {
          if (open && !inside(e.relatedTarget as Node | null)) setOpen(false);
        }}
        id="pilihan-bahasa"
        hidden={!open}
        className={`${CARD} font-marcellus fixed right-2 top-[60px] z-[110] w-[150px] overflow-hidden md:right-5 md:top-[72px]`}
      >
        {/* mousedown dicegah supaya klik pada pilihan tidak memindahkan fokus
            (Safari tidak memfokuskan tombol yang diklik): tanpa ini onBlur di
            atas menutup kartu sebelum klik selesai. */}
        <ul ref={listRef} aria-label={t.listLabel} onKeyDown={onListKey} onMouseDown={(e) => e.preventDefault()}>
          {LANGS.map((l) => (
            <li key={l} className="border-b border-[#474747]/20 last:border-b-0">
              <button
                type="button"
                lang={LOCALES[l].htmlLang}
                aria-current={l === lang ? "true" : undefined}
                onClick={() => {
                  setOpen(false);
                  setLang(l);
                  buttonRef.current?.focus();
                }}
                className="flex w-full cursor-pointer items-center justify-between px-3.5 py-2.5 text-left font-marcellus text-[15px] leading-tight transition-colors hover:bg-[#474747]/[0.06]"
              >
                {LOCALES[l].label}
                {l === lang && <span aria-hidden className="h-1 w-1 rounded-full bg-[#474747]" />}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
