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
import { common as idCommon, type CommonDict } from "./id/common";

export type Dict = {
  common: CommonDict;
};

export const DICTS: Record<Lang, Dict> = {
  id: { common: idCommon },
  en: { common: enCommon },
};

/** Kamus satu bahasa. */
export function dictFor(lang: Lang): Dict {
  return DICTS[lang];
}
