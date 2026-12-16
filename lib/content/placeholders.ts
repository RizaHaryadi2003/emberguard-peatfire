/**
 * Penanda angka model di teks soal, mis. {pm25PerHair}.
 *
 * Teks soal yang memuat angka dari model disimpan dengan penanda, bukan
 * angkanya, lalu diisi saat tampil. Dengan begitu angka di soal selalu sama
 * dengan angka di model, walau teksnya diubah dari panel admin. Hanya penanda
 * di daftar ini yang dikenal; penanda lain ditolak panel.
 */
import { formatterFor } from "@/lib/i18n/format";
import type { Lang } from "@/lib/i18n/locales";
import { PM10_UM, PM25_PER_HAIR, PM25_UM } from "@/lib/model/haze";

/** Penanda → angka model yang sudah diformat menurut bahasa. */
export const PLACEHOLDERS: Readonly<Record<string, (lang: Lang) => string>> = {
  /** Jumlah butir PM2.5 yang berjajar selebar sehelai rambut (lib/model/haze.ts). */
  pm25PerHair: (lang) => formatterFor(lang).number(PM25_PER_HAIR),
  /** Batas lebar butir PM2.5, mikrometer. */
  pm25Um: (lang) => formatterFor(lang).number(PM25_UM, { decimals: 1 }),
  /** Batas lebar butir PM10, mikrometer. */
  pm10Um: (lang) => formatterFor(lang).number(PM10_UM),
};

const TOKEN = /\{([A-Za-z0-9]+)\}/g;

/** Teks memuat penanda (dikenal atau tidak). */
export function hasPlaceholders(text: string): boolean {
  return [...text.matchAll(TOKEN)].length > 0;
}

/** Penanda di sebuah teks yang tidak dikenal. */
export function unknownPlaceholders(text: string): string[] {
  return [...text.matchAll(TOKEN)].map((m) => m[1]).filter((name) => !(name in PLACEHOLDERS));
}

/** Isi semua penanda yang dikenal. Penanda asing dibiarkan apa adanya. */
export function fillPlaceholders(text: string, lang: Lang): string {
  return text.replace(TOKEN, (whole, name: string) => (name in PLACEHOLDERS ? PLACEHOLDERS[name](lang) : whole));
}
