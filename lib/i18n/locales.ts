// Daftar bahasa situs dan pembantu alamat (URL) per bahasa.
//
// Bahasa Indonesia adalah bahasa utama dan tinggal di akar alamat (/modul);
// bahasa lain memakai awalan (/en/modul). Menambah bahasa cukup menambah satu
// entri di LOCALES beserta kamusnya di config/i18n/<kode>/; proxy.ts, tombol
// bahasa, dan halaman statis membaca daftar ini.
//
// Berkas ini murni (tanpa React, tanpa peramban) supaya bisa dipakai di
// proxy.ts, Komponen Server, Komponen Klien, dan uji Vitest.

/** Kode bahasa yang didukung. Urutan = urutan di tombol bahasa. */
export const LANGS = ["id", "en"] as const;
export type Lang = (typeof LANGS)[number];

/** Bahasa utama: tanpa awalan alamat, dipakai bila belum ada pilihan. */
export const DEFAULT_LANG: Lang = "id";

/** Arah tulisan. Semua bahasa sekarang kiri-ke-kanan; "rtl" disiapkan untuk Arab nanti. */
export type TextDir = "ltr" | "rtl";

type LocaleInfo = {
  /** Nama bahasa dalam bahasanya sendiri, untuk tombol bahasa (tanpa bendera). */
  label: string;
  /** Kode singkat di tombol bahasa yang tertutup. */
  short: string;
  /** Nilai atribut lang pada <html>. */
  htmlLang: string;
  /** Locale untuk Intl (angka, tanggal, bentuk jamak). */
  intl: string;
  dir: TextDir;
  /** Locale Open Graph (og:locale). */
  og: string;
};

export const LOCALES: Record<Lang, LocaleInfo> = {
  id: { label: "Indonesia", short: "ID", htmlLang: "id", intl: "id-ID", dir: "ltr", og: "id_ID" },
  en: { label: "English", short: "EN", htmlLang: "en-US", intl: "en-US", dir: "ltr", og: "en_US" },
};

/** Nama cookie pilihan bahasa (dibaca proxy.ts, ditulis tombol bahasa). */
export const LANG_COOKIE = "emberguard-bahasa";
/** Umur cookie pilihan bahasa: satu tahun (detik). */
export const LANG_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

export function isLang(value: unknown): value is Lang {
  return typeof value === "string" && (LANGS as readonly string[]).includes(value);
}

/**
 * Pola awalan bahasa non-utama untuk skrip <head> (teks regex, tanpa garis miring
 * pembatas), mis. "^/(en)(?=/|$)". Skrip memakainya untuk membuang awalan
 * sebelum mencocokkan halaman.
 */
export const LANG_PREFIX_PATTERN = `^/(${LANGS.filter((l) => l !== DEFAULT_LANG).join("|")})(?=/|$)`;

/**
 * Pisahkan alamat menjadi bahasa dan jalur tanpa awalan.
 * "/en/modul" → { lang: "en", path: "/modul" }; "/modul" → { lang: "id", path: "/modul" }.
 * Awalan bahasa utama ("/id/...") juga dikenali (alamat internal hasil proxy).
 */
export function splitPath(pathname: string): { lang: Lang; path: string } {
  const m = pathname.match(/^\/([a-z]{2})(?=\/|$)(.*)$/);
  if (m && isLang(m[1])) return { lang: m[1], path: m[2] || "/" };
  return { lang: DEFAULT_LANG, path: pathname || "/" };
}

/**
 * Alamat internal untuk bahasa tertentu. Bahasa utama tanpa awalan.
 * localizePath("/modul", "en") → "/en/modul"; localizePath("/", "en") → "/en".
 * Alamat yang sudah berawalan bahasa diganti awalannya, jadi aman dipanggil dua kali.
 * Pecahan (#) dan kueri (?) dipertahankan. Alamat luar (https:, mailto:) tidak diubah.
 */
export function localizePath(href: string, lang: Lang): string {
  if (!href.startsWith("/") || href.startsWith("//")) return href;
  const cut = href.search(/[?#]/);
  const pathname = cut === -1 ? href : href.slice(0, cut);
  const rest = cut === -1 ? "" : href.slice(cut);
  const { path } = splitPath(pathname);
  if (lang === DEFAULT_LANG) return path + rest;
  return (path === "/" ? `/${lang}` : `/${lang}${path}`) + rest;
}

/**
 * Bahasa aktif = bahasa di ALAMAT yang sedang tampil. Parameter [lang] milik
 * Next (fallback) hanya dipakai bila alamat belum ada; sesudah bahasa diganti
 * di tempat, pohon rute Next masih membawa nilai lama, jadi parameter itu tidak
 * boleh menang atas alamat (bug Kembali/Maju: alamat /en/kuis, isi Indonesia).
 */
export function activeLang(pathname: string | null | undefined, fallback: Lang): Lang {
  return pathname ? splitPath(pathname).lang : fallback;
}
