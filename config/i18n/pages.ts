// Judul tab dan alamat alternatif tiap halaman, per bahasa. Satu sumber untuk
// metadata server (generateMetadata di tiap page.tsx) dan untuk judul tab saat
// bahasa diganti di tempat (LocaleProvider).
//
// Catatan tahap: judul modul masih dibaca dari config/modules-content.ts
// (Bahasa Indonesia) sampai daftar modul diterjemahkan (Tahap 1).

import { moduleAt } from "@/config/modules-content";
import type { Metadata } from "next";
import { DEFAULT_LANG, LANGS, LOCALES, isLang, localizePath, type Lang } from "@/lib/i18n/locales";
import { dictFor } from ".";

/** Judul tab untuk jalur tanpa awalan bahasa ("/", "/modul", "/modul/kanal", ...). */
export function pageTitle(path: string, lang: Lang): string | null {
  const c = dictFor(lang).common.meta;
  if (path === "/") return c.siteTitle;
  if (path === "/modul") return c.titleSuffix(c.pages.modules);
  if (path === "/kuis") return c.titleSuffix(c.pages.quiz);
  if (path === "/simulasi") return c.simulationTitle(c.pages.simulation);
  if (path.startsWith("/modul/")) {
    try {
      return c.titleSuffix(moduleAt(path).title);
    } catch {
      return null;
    }
  }
  return null;
}

/**
 * Alamat kanonik dan versi bahasa lain (hreflang) untuk mesin pencari.
 * Bahasa utama juga menjadi x-default.
 */
export function alternatesFor(path: string, lang: Lang) {
  const languages: Record<string, string> = { "x-default": localizePath(path, "id") };
  for (const l of LANGS) languages[LOCALES[l].htmlLang] = localizePath(path, l);
  return { canonical: localizePath(path, lang), languages };
}

/**
 * Metadata satu halaman untuk generateMetadata: judul tab, deskripsi, alamat
 * kanonik dan hreflang, serta locale Open Graph.
 */
export function pageMetadata(path: string, lang: Lang, description?: string): Metadata {
  return {
    title: pageTitle(path, lang) ?? undefined,
    description,
    alternates: alternatesFor(path, lang),
    openGraph: { locale: LOCALES[lang].og },
  };
}

/** Kode bahasa dari params rute; rute selain bahasa terdaftar sudah ditolak tata letak akar. */
export async function langOf(params: Promise<{ lang: string }>): Promise<Lang> {
  const { lang } = await params;
  return isLang(lang) ? lang : DEFAULT_LANG;
}
