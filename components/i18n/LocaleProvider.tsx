"use client";

import { createContext, startTransition, addTransitionType, useCallback, useContext, useEffect, useMemo } from "react";
import { usePathname } from "next/navigation";
import { dictFor, type Dict } from "@/config/i18n";
import { formatterFor, type Formatter } from "@/lib/i18n/format";
import { LANG_COOKIE, LANG_COOKIE_MAX_AGE, LOCALES, activeLang, localizePath, splitPath, type Lang } from "@/lib/i18n/locales";
import { pageTitle } from "@/config/i18n/pages";

type LocaleState = {
  lang: Lang;
  dict: Dict;
  f: Formatter;
  /** Ganti bahasa DI TEMPAT: teks berganti, alamat ikut berganti, halaman tidak dimuat ulang. */
  setLang: (next: Lang) => void;
  /** Alamat internal untuk bahasa yang sedang dipakai. */
  localize: (href: string) => string;
};

const LocaleContext = createContext<LocaleState | null>(null);

/** Tulis pilihan bahasa ke cookie (ditimpa, tidak dihapus), dibaca proxy.ts pada kunjungan berikutnya. */
function saveChoice(lang: Lang) {
  try {
    document.cookie = `${LANG_COOKIE}=${lang}; path=/; max-age=${LANG_COOKIE_MAX_AGE}; samesite=lax`;
  } catch {
    // Cookie diblokir: pilihan tetap berlaku sampai halaman ditutup.
  }
}

/**
 * Penyedia bahasa untuk seluruh situs (dipasang di app/[lang]/layout.tsx).
 *
 * Bahasa SELALU dibaca dari alamat (usePathname): "/en/..." = English, tanpa
 * awalan = Indonesia. Server (halaman statis /en) dan peramban membaca alamat
 * yang sama, jadi tidak ada hydration mismatch. Parameter [lang] dari Next
 * tidak dipakai di klien, karena sesudah bahasa diganti di tempat pohon rute
 * Next masih membawa nilai lama: tombol Kembali/Maju ke entri itu dulu
 * menampilkan bahasa yang salah.
 *
 * Mengganti bahasa tidak berpindah halaman: alamat diganti dengan
 * history.replaceState (Next menyelaraskan usePathname), sehingga kamus
 * berganti di dalam transisi React. Langit, navigasi, dan keadaan halaman
 * (kemajuan Kuis, Simulasi, babak modul) tetap utuh. <html lang dir>, judul
 * tab, dan cookie pilihan ikut diperbarui.
 */
export function LocaleProvider({ initial, children }: { initial: Lang; children: React.ReactNode }) {
  const pathname = usePathname();
  const lang = activeLang(pathname, initial);

  // Atribut bahasa dan arah pada <html> mengikuti bahasa aktif (server sudah
  // menulis nilai yang benar; ini untuk penggantian di tempat dan Kembali/Maju).
  useEffect(() => {
    const html = document.documentElement;
    html.lang = LOCALES[lang].htmlLang;
    html.dir = LOCALES[lang].dir;
    const title = pageTitle(splitPath(location.pathname).path, lang);
    if (title && document.title !== title) document.title = title;
  }, [lang]);

  const setLang = useCallback((next: Lang) => {
    saveChoice(next);
    if (next === splitPath(location.pathname).lang) return;
    const here = location.pathname + location.search + location.hash;
    startTransition(() => {
      addTransitionType("lang");
      // Keadaan `null` disengaja: Next mengabaikan replaceState yang membawa
      // penanda keadaannya sendiri, sedangkan dengan `null` ia menyalin pohon
      // rute ke entri ini dan menyelaraskan usePathname (Kembali/Maju tetap jalan).
      window.history.replaceState(null, "", localizePath(here, next));
    });
  }, []);

  const value = useMemo<LocaleState>(
    () => ({ lang, dict: dictFor(lang), f: formatterFor(lang), setLang, localize: (href) => localizePath(href, lang) }),
    [lang, setLang],
  );
  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

/**
 * Bahasa tetap untuk pratinjau di panel admin: komponen situs (mis. kartu soal
 * kuis) bisa dirender dalam bahasa pilihan tanpa mengubah alamat, <html lang>,
 * judul tab, atau cookie bahasa.
 */
export function FixedLocaleProvider({ lang, children }: { lang: Lang; children: React.ReactNode }) {
  const value = useMemo<LocaleState>(
    () => ({ lang, dict: dictFor(lang), f: formatterFor(lang), setLang: () => {}, localize: (href) => localizePath(href, lang) }),
    [lang],
  );
  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

function useLocale(): LocaleState {
  const v = useContext(LocaleContext);
  if (!v) throw new Error("useLocale dipakai di luar LocaleProvider");
  return v;
}

/** Bahasa aktif. */
export const useLang = () => useLocale().lang;
/** Kamus bahasa aktif. */
export const useDict = () => useLocale().dict;
/** Pemformat angka/tanggal/jamak bahasa aktif. */
export const useFormat = () => useLocale().f;
/** Pengganti bahasa (tombol bahasa). */
export const useSetLang = () => useLocale().setLang;
/**
 * Kamus satu modul untuk bahasa aktif. Kamus modul tidak masuk DICTS supaya
 * teks semua modul tidak ikut dimuat di setiap halaman; tiap modul mengimpor
 * pasangannya sendiri (config/i18n/modul/<nama>.ts).
 */
export function useModuleDict<T>(pair: Readonly<Record<Lang, T>>): T {
  return pair[useLocale().lang];
}
/** Pembuat alamat internal berawalan bahasa aktif. */
export const useLocalize = () => useLocale().localize;
