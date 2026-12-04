"use client";

import { createContext, startTransition, addTransitionType, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { dictFor, type Dict } from "@/config/i18n";
import { formatterFor, type Formatter } from "@/lib/i18n/format";
import { LANG_COOKIE, LANG_COOKIE_MAX_AGE, LOCALES, localizePath, splitPath, type Lang } from "@/lib/i18n/locales";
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
 * Bahasa awal datang dari alamat (/en/... = English) lewat tata letak akar,
 * jadi HTML statis tiap bahasa sudah benar sejak server. Mengganti bahasa
 * tidak berpindah halaman: kamus berganti di dalam transisi React (isi
 * berpindah halus lewat View Transitions, kelas "lang-swap"), alamat diganti
 * dengan history.replaceState, dan <html lang dir> serta judul tab ikut
 * diperbarui. Langit, navigasi, dan keadaan halaman (kemajuan Kuis atau
 * Simulasi) tetap utuh.
 */
export function LocaleProvider({ initial, children }: { initial: Lang; children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>(initial);
  // Alamat berpindah ke bahasa lain lewat navigasi biasa: ikuti alamatnya.
  const [seen, setSeen] = useState(initial);
  if (initial !== seen) {
    setSeen(initial);
    setLangState(initial);
  }

  // Tombol Kembali/Maju peramban bisa membawa alamat bahasa lain (hasil
  // replaceState sebelumnya): bahasa mengikuti alamat.
  useEffect(() => {
    const onPop = () => setLangState(splitPath(location.pathname).lang);
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  // Atribut bahasa dan arah pada <html> mengikuti bahasa aktif (server sudah
  // menulis nilai yang benar; ini untuk penggantian di tempat).
  useEffect(() => {
    const html = document.documentElement;
    html.lang = LOCALES[lang].htmlLang;
    html.dir = LOCALES[lang].dir;
  }, [lang]);

  const setLang = useCallback(
    (next: Lang) => {
      saveChoice(next);
      if (next === lang) return;
      const here = location.pathname + location.search + location.hash;
      const { path } = splitPath(location.pathname);
      window.history.replaceState(null, "", localizePath(here, next));
      const title = pageTitle(path, next);
      if (title) document.title = title;
      startTransition(() => {
        addTransitionType("lang");
        setLangState(next);
      });
    },
    [lang],
  );

  const value = useMemo<LocaleState>(
    () => ({ lang, dict: dictFor(lang), f: formatterFor(lang), setLang, localize: (href) => localizePath(href, lang) }),
    [lang, setLang],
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
/** Pembuat alamat internal berawalan bahasa aktif. */
export const useLocalize = () => useLocale().localize;
