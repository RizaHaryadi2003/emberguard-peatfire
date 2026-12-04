// Pintu tunggal ke kamus semua bahasa.
//
// Tiap area teks punya satu berkas per bahasa (config/i18n/<kode>/<area>.ts).
// Bentuknya ditetapkan kamus Indonesia; kamus bahasa lain wajib sama persis
// (diperiksa TypeScript dan uji i18n). Bahasa baru: tambah kodenya di
// lib/i18n/locales.ts, salin folder id/ menjadi <kode>/, terjemahkan, lalu
// daftarkan di DICTS di bawah.
//
// Sekarang semua bahasa dimuat bersama (dua bahasa, beberapa KB per halaman).
// Bila bahasa bertambah banyak, cukup ubah dictFor menjadi pemuat per bahasa;
// pemanggilnya tidak berubah.

import type { Lang } from "@/lib/i18n/locales";
import { common as enCommon } from "./en/common";
import { home as enHome } from "./en/home";
import { modules as enModules } from "./en/modules";
import { opening as enOpening } from "./en/opening";
import { common as idCommon, type CommonDict } from "./id/common";
import { home as idHome, type HomeDict } from "./id/home";
import { modules as idModules, type ModulesDict } from "./id/modules";
import { opening as idOpening, type OpeningDict } from "./id/opening";

export type Dict = {
  common: CommonDict;
  home: HomeDict;
  modules: ModulesDict;
  opening: OpeningDict;
};

export const DICTS: Record<Lang, Dict> = {
  id: { common: idCommon, home: idHome, modules: idModules, opening: idOpening },
  en: { common: enCommon, home: enHome, modules: enModules, opening: enOpening },
};

/** Kamus satu bahasa. */
export function dictFor(lang: Lang): Dict {
  return DICTS[lang];
}
