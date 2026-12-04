"use client";

import { useEffect, useRef, useState } from "react";
import { useDict, useLang, useSetLang } from "@/components/i18n/LocaleProvider";
import { LANGS, LOCALES } from "@/lib/i18n/locales";

/** Warna kartu: sama dengan kartu navigasi (Navbar.tsx). */
const CARD = "rounded-lg border border-[#474747]/35 bg-[#f2efe9] text-[#474747] shadow-sm";

/**
 * Tombol bahasa di kartu navigasi: kode singkat bahasa aktif ("ID"), bergaya
 * sama dengan Suara dan Menu. Diklik membuka kartu kecil berisi nama tiap
 * bahasa dalam bahasanya sendiri ("Indonesia", "English"), tanpa bendera.
 * Bahasa baru muncul otomatis dari lib/i18n/locales.ts.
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
    <div
      ref={rootRef}
      className="relative flex items-center"
      onBlur={(e) => {
        if (open && !rootRef.current?.contains(e.relatedTarget as Node | null)) setOpen(false);
      }}
    >
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls="pilihan-bahasa"
        aria-label={t.button(LOCALES[lang].label)}
        className="type-label cursor-pointer tracking-[0.06em] transition-opacity hover:opacity-70"
      >
        {LOCALES[lang].short}
      </button>
      <div
        id="pilihan-bahasa"
        hidden={!open}
        className={`${CARD} absolute right-0 top-[calc(100%+14px)] z-10 w-[150px] overflow-hidden md:top-[calc(100%+17px)]`}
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
    </div>
  );
}
