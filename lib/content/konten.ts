/**
 * Isi yang dikelola panel admin (susunan modul dan soal kuis), dan cadangannya.
 *
 * Cadangan (data/konten-cadangan.json) dipakai bila basis data tidak bisa
 * dibaca: belum tersambung, dijeda, terlambat, atau isinya tidak lolos
 * pemeriksaan. Isi awalnya dibuat dari config yang ada, dan uji
 * lib/content/konten.test.ts memastikan keduanya sama persis.
 */
import cadangan from "@/data/konten-cadangan.json";
import { DEFAULT_LAYOUT, MODULE_REGISTRY, normalizeLayout } from "@/config/modules-content";
import { unknownPlaceholders } from "./placeholders";
import { recordsFromConfig, type QuizRecord } from "./quizRecords";
import type { Konten } from "./rows";
import { mainQuizIssues, publishIssues } from "./validate";

/** Isi cadangan yang ikut di repo. */
export const KONTEN_CADANGAN = cadangan as unknown as Konten;

/** Isi dari config lama (sebelum ada panel): sumber cadangan pertama. */
export function kontenFromConfig(): Konten {
  return { layout: DEFAULT_LAYOUT, questions: recordsFromConfig() };
}

const knownModule = (key: string) => MODULE_REGISTRY.some((m) => m.key === key);

/** Soal terbit yang aman ditampilkan: lolos aturan terbit, penandanya dikenal, modulnya terdaftar. */
export function safeToShow(r: QuizRecord): boolean {
  return r.status === "terbit" && knownModule(r.moduleKey) && publishIssues(r).length === 0 && unknownPlaceholders(JSON.stringify(r.text)).length === 0;
}

/**
 * Isi yang dipakai situs. Susunan selalu diselaraskan dengan kode. Soal yang
 * tidak aman dibuang; bila kuis utama tidak lagi 10 soal (2 per bagian),
 * seluruh soal memakai cadangan, supaya skor tetap sesuai Bab III.
 * `fallback` = bagian mana yang memakai cadangan.
 */
export function usableKonten(k: Konten, backup: Konten = KONTEN_CADANGAN): Konten & { fallback: { quiz: boolean } } {
  const shown = k.questions.filter(safeToShow);
  const quizOk = mainQuizIssues(shown).length === 0;
  return {
    layout: normalizeLayout(k.layout),
    questions: quizOk ? shown : backup.questions.filter(safeToShow),
    fallback: { quiz: !quizOk },
  };
}
