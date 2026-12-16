/**
 * Daftar soal di panel admin (/admin/soal): urutan, saringan, dan ringkasan
 * kesiapan kuis. Murni, tanpa basis data, supaya bisa diuji.
 */
import type { QuizPart } from "@/config/kuis";
import { CHECK_MAX, MAIN_PER_PART, QUIZ_PARTS, type QuizRole, type QuizStatus } from "./quizRecords";

/** Satu baris daftar soal: kolom yang dibaca dari tabel quiz_questions. */
export type QuestionListRow = {
  id: string;
  part_id: string;
  role: QuizRole;
  slot: number | null;
  status: QuizStatus;
  stem_id: string;
  updated_at: string;
  updated_by: string | null;
};

/** Kolom yang diminta halaman daftar soal. */
export const LIST_COLUMNS = "id,part_id,role,slot,status,stem_id,updated_at,updated_by";

export const ROLES: readonly QuizRole[] = ["utama", "cek", "bank"];
export const STATUSES: readonly QuizStatus[] = ["draf", "terbit", "arsip"];

export type ListFilter = { part?: QuizPart; role?: QuizRole; status?: QuizStatus };

const pick = <T extends string>(allowed: readonly T[], v: unknown): T | undefined =>
  typeof v === "string" && (allowed as readonly string[]).includes(v) ? (v as T) : undefined;

/** Saringan dari alamat (?bagian=&peran=&status=). Nilai asing diabaikan. */
export function parseFilter(params: Record<string, string | string[] | undefined>): ListFilter {
  return { part: pick(QUIZ_PARTS, params.bagian), role: pick(ROLES, params.peran), status: pick(STATUSES, params.status) };
}

/** Urut bagian (seperti di situs), lalu peran (utama, cek, bank), slot, dan kode. */
export function sortRows(rows: readonly QuestionListRow[]): QuestionListRow[] {
  const partIndex = (p: string) => {
    const i = (QUIZ_PARTS as readonly string[]).indexOf(p);
    return i < 0 ? QUIZ_PARTS.length : i;
  };
  return [...rows].sort(
    (a, b) =>
      partIndex(a.part_id) - partIndex(b.part_id) ||
      ROLES.indexOf(a.role) - ROLES.indexOf(b.role) ||
      (a.slot ?? 99) - (b.slot ?? 99) ||
      a.id.localeCompare(b.id),
  );
}

export function filterRows(rows: readonly QuestionListRow[], f: ListFilter): QuestionListRow[] {
  return rows.filter((r) => (!f.part || r.part_id === f.part) && (!f.role || r.role === f.role) && (!f.status || r.status === f.status));
}

export type PartReadiness = {
  part: QuizPart;
  /** Soal utama yang terbit; harus MAIN_PER_PART. */
  main: number;
  /** Soal cek yang terbit, dan yang benar-benar tampil (paling banyak CHECK_MAX). */
  checks: number;
  checksShown: number;
};

/** Kesiapan kuis: soal utama per bagian dan cek per bagian, dari soal terbit. */
export function readiness(rows: readonly QuestionListRow[]): { parts: PartReadiness[]; mainTotal: number; mainNeeded: number; mainReady: boolean } {
  const published = rows.filter((r) => r.status === "terbit");
  const parts = QUIZ_PARTS.map((part) => {
    const main = published.filter((r) => r.part_id === part && r.role === "utama").length;
    const checks = published.filter((r) => r.part_id === part && r.role === "cek").length;
    return { part, main, checks, checksShown: Math.min(checks, CHECK_MAX) };
  });
  const mainTotal = parts.reduce((s, p) => s + p.main, 0);
  const mainNeeded = QUIZ_PARTS.length * MAIN_PER_PART;
  return { parts, mainTotal, mainNeeded, mainReady: parts.every((p) => p.main === MAIN_PER_PART) };
}
