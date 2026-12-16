/**
 * ============================================================================
 *  SUSUNAN KUIS — kunci jawaban, bagian, dan modul tiap soal
 * ============================================================================
 *  Teks soal ada di kamus per bahasa (config/i18n/{id,en}/kuis.ts), yang
 *  disalin dari docs/md/acuan-kuis.md §8. Di sini hanya yang harus sama di
 *  semua bahasa: kunci jawaban (`answer`), bagian, proses berpikir, dan modul
 *  yang membahasnya. Dengan begitu kunci jawaban tidak mungkin berbeda
 *  antarbahasa.
 * ============================================================================
 */

import type { QuizItemText } from "@/config/i18n/id/kuis";
import { kuis as ID_KUIS } from "@/config/i18n/id/kuis";
import { fillPlaceholders } from "@/lib/content/placeholders";
import type { Lang } from "@/lib/i18n/locales";

/** Bagian materi, sama dengan `id` di config/modules-content.ts. */
export type QuizPart = "gambut" | "kering" | "api" | "dampak" | "mencegah";

/** Proses berpikir menurut taksonomi Bloom revisi (acuan-kuis §3). Tidak tampil di layar. */
export type QuizProcess = "Memahami" | "Menerapkan" | "Menganalisis" | "Mengevaluasi";

export type QuizOption = {
  text: string;
  /** Penjelasan khusus bila pilihan ini dipilih. Kosong pada kunci. */
  note?: string;
};

/** Susunan satu soal, sama untuk semua bahasa. */
export type QuizKey = {
  id: string;
  part: QuizPart;
  process: QuizProcess;
  /** Indeks pilihan yang benar (0 = A). */
  answer: 0 | 1 | 2 | 3;
  /** Modul yang membahasnya. */
  href: string;
};

/** Soal lengkap dalam satu bahasa: susunan + teks dari kamus. */
export type QuizItem = {
  id: string;
  part: QuizPart;
  process: QuizProcess;
  /** Konsep yang diuji, ditampilkan di halaman hasil bila jawabannya salah. */
  concept: string;
  stem: string;
  options: readonly [QuizOption, QuizOption, QuizOption, QuizOption];
  answer: 0 | 1 | 2 | 3;
  core: string;
  takeaway: string;
  module: { href: string; act: string };
};

/** Huruf pilihan A–D. */
export const OPTION_LETTERS = ["A", "B", "C", "D"] as const;

/** Batas skor kategori "Paham" (Bab III). */
export const PASS_SCORE = 70;

/** Nilai tiap jawaban benar (Bab III). */
export const POINTS_PER_ITEM = 10;

/** Kuis utama: 10 soal dari kelima bagian. */
export const MAIN_QUIZ_KEYS: readonly QuizKey[] = [
  { id: "U-01", part: "gambut", process: "Mengevaluasi", answer: 2, href: "/modul/sekitarmu" },
  { id: "U-02", part: "gambut", process: "Memahami", answer: 1, href: "/modul/anatomi" },
  { id: "U-03", part: "kering", process: "Mengevaluasi", answer: 3, href: "/modul/kanal" },
  { id: "U-04", part: "kering", process: "Menerapkan", answer: 2, href: "/modul/musim-api" },
  { id: "U-05", part: "api", process: "Menganalisis", answer: 0, href: "/modul/bara" },
  { id: "U-06", part: "api", process: "Memahami", answer: 1, href: "/modul/bara" },
  { id: "U-07", part: "dampak", process: "Menerapkan", answer: 3, href: "/modul/karbon" },
  { id: "U-08", part: "dampak", process: "Menganalisis", answer: 0, href: "/modul/karbon" },
  { id: "U-09", part: "mencegah", process: "Mengevaluasi", answer: 2, href: "/modul/bara" },
  { id: "U-10", part: "mencegah", process: "Memahami", answer: 1, href: "/modul/kanal" },
];

/**
 * Cek singkat per bagian (acuan-kuis §7): tanpa skor, tampil sesudah modul
 * terakhir sebuah bagian. Mencegah menyusul setelah modulnya dibuat.
 */
export const PART_CHECK_KEYS: Readonly<Partial<Record<QuizPart, readonly QuizKey[]>>> = {
  gambut: [
    { id: "C-GAM-01", part: "gambut", process: "Menganalisis", answer: 2, href: "/modul/hutan-rawa" },
    { id: "C-GAM-02", part: "gambut", process: "Memahami", answer: 0, href: "/modul/anatomi" },
    { id: "C-GAM-03", part: "gambut", process: "Mengevaluasi", answer: 1, href: "/modul/sekitarmu" },
  ],
  kering: [
    { id: "C-KER-01", part: "kering", process: "Memahami", answer: 3, href: "/modul/musim-api" },
    { id: "C-KER-02", part: "kering", process: "Menganalisis", answer: 1, href: "/modul/musim-api" },
    { id: "C-KER-03", part: "kering", process: "Memahami", answer: 2, href: "/modul/kanal" },
  ],
  // Bara sudah diuji tiga soal kuis utama (U-05, U-06, U-09), jadi cek Api memakai Forensik Api.
  api: [
    { id: "C-API-01", part: "api", process: "Mengevaluasi", answer: 1, href: "/modul/forensik-api" },
    { id: "C-API-02", part: "api", process: "Menganalisis", answer: 3, href: "/modul/forensik-api" },
    { id: "C-API-03", part: "api", process: "Mengevaluasi", answer: 0, href: "/modul/forensik-api" },
  ],
  // Karbon sudah diuji dua soal kuis utama (U-07, U-08).
  dampak: [
    { id: "C-DAM-01", part: "dampak", process: "Mengevaluasi", answer: 2, href: "/modul/kabut-asap" },
    { id: "C-DAM-02", part: "dampak", process: "Memahami", answer: 0, href: "/modul/kabut-asap" },
    { id: "C-DAM-03", part: "dampak", process: "Menganalisis", answer: 1, href: "/modul/suksesi-gagal" },
  ],
};

/**
 * Gabungkan susunan soal dengan teksnya dalam satu bahasa. Penanda angka model
 * di teks (mis. {pm25PerHair}, lib/content/placeholders.ts) diisi di sini.
 */
export function buildItems(keys: readonly QuizKey[], texts: Readonly<Record<string, QuizItemText>>, lang: Lang = "id"): QuizItem[] {
  const fill = (text: string) => fillPlaceholders(text, lang);
  return keys.map((k) => {
    const t = texts[k.id];
    if (!t) throw new Error(`Teks soal ${k.id} tidak ada di kamus`);
    return {
      id: k.id,
      part: k.part,
      process: k.process,
      concept: fill(t.concept),
      stem: fill(t.stem),
      options: t.options.map((o) => (o.note === undefined ? { text: fill(o.text) } : { text: fill(o.text), note: fill(o.note) })) as unknown as QuizItem["options"],
      answer: k.answer,
      core: fill(t.core),
      takeaway: fill(t.takeaway),
      module: { href: k.href, act: fill(t.act) },
    };
  });
}

/** Soal yang sama dengan teks dalam bahasa lain (dipakai komponen). */
export function localizeItems(items: readonly QuizItem[], texts: Readonly<Record<string, QuizItemText>>, lang: Lang): QuizItem[] {
  return buildItems(
    items.map((i) => ({ id: i.id, part: i.part, process: i.process, answer: i.answer, href: i.module.href })),
    texts,
    lang,
  );
}

/** Kuis utama dalam Bahasa Indonesia (bahasa sumber); tampilan per bahasa memakai localizeItems. */
export const MAIN_QUIZ: readonly QuizItem[] = buildItems(MAIN_QUIZ_KEYS, ID_KUIS.items);

/** Cek singkat dalam Bahasa Indonesia. */
export const PART_CHECKS: Readonly<Partial<Record<QuizPart, readonly QuizItem[]>>> = Object.fromEntries(
  Object.entries(PART_CHECK_KEYS).map(([part, keys]) => [part, buildItems(keys, ID_KUIS.items)]),
);
