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

/**
 * Alamat dua tombol di bawah judul dan tautan mendesak di bawahnya; labelnya
 * di kamus (config/i18n/<bahasa>/home.ts). Tautan mendesak ("Melihat api atau
 * asap?") langsung membuka keadaan "Ada api kecil di lahan kosong" di Panduan.
 */
export const HERO_HREFS = { primary: "/modul", secondary: "/simulasi", urgent: "/panduan#api-kecil" } as const;

/** Alamat tautan di bagian "Kenapa ini penting"; teksnya di kamus (home.why). */
export const WHY_HREF = "/modul/bara";
