/**
 * ============================================================================
 *  HALAMAN AWAL: nama situs, menu, dan alamat tombol.
 *  Teks Beranda ada di kamus per bahasa: config/i18n/<bahasa>/home.ts.
 * ============================================================================
 */

export const BRAND_NAME = "Emberguard";

/**
 * Menu navigasi. Setiap butir adalah satu halaman (section) tersendiri;
 * menu aktif ditentukan otomatis dari alamat halaman. Labelnya ada di kamus
 * (config/i18n/<bahasa>/common.ts, nav.links), alamatnya tanpa awalan bahasa.
 */
export const NAV_LINKS = [
  { key: "home", href: "/" },
  { key: "modules", href: "/modul" },
  { key: "guide", href: "/panduan" },
  { key: "simulation", href: "/simulasi" },
  { key: "quiz", href: "/kuis" },
] as const;

/** Alamat dua tombol di bawah judul; labelnya di kamus (config/i18n/<bahasa>/home.ts). */
export const HERO_HREFS = { primary: "/modul", secondary: "/simulasi", urgent: "/panduan" } as const;

/**
 * Roda faktor karhutla (teksnya di kamus, home.factors): faktor yang
 * diperbesar di akhir urutan gulir, sebagai indeks (2 = Edukasi).
 */
export const FACTOR_FOCUS = 2;
