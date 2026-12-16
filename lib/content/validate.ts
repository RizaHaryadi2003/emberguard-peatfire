/**
 * Aturan soal yang boleh terbit. Sama dengan batasan di basis data
 * (supabase/migrations/*_panel_admin.sql: quiz_published_complete,
 * quiz_slot_by_role, check_published_question), supaya panel bisa menolak
 * isian dengan pesan yang jelas sebelum basis data menolaknya.
 */
import { ADMIN_TEXT } from "@/config/admin/teks";
import { LANGS } from "@/lib/i18n/locales";
import { MAIN_PER_PART, QUIZ_PARTS, type QuizRecord } from "./quizRecords";

/** Satu masalah isian: kolom yang salah dan pesannya (Bahasa Indonesia). */
export type Issue = { field: string; message: string };

const V = ADMIN_TEXT.validate;

const blank = (s: string | undefined) => !s || s.trim() === "";

/** Masalah yang membuat soal tidak boleh terbit. Kosong bila boleh. */
export function publishIssues(r: QuizRecord): Issue[] {
  const out: Issue[] = [];
  if (!/^[A-Z]-[A-Z0-9-]+$/.test(r.id)) out.push({ field: "id", message: V.id });
  if (r.role === "bank" && r.slot !== null) out.push({ field: "slot", message: V.bankSlot });
  if (r.role === "utama" && r.slot !== 1 && r.slot !== 2) out.push({ field: "slot", message: V.mainSlot });
  if (r.role === "cek" && (r.slot === null || r.slot < 1)) out.push({ field: "slot", message: V.checkSlot });
  if (![0, 1, 2, 3].includes(r.answer)) out.push({ field: "answer", message: V.answer });
  for (const lang of LANGS) {
    const t = r.text[lang];
    for (const f of ["concept", "stem", "core", "takeaway", "act"] as const) {
      if (blank(t[f])) out.push({ field: `${f}_${lang}`, message: V.required(lang) });
    }
    if (t.options.length !== 4) out.push({ field: `options_${lang}`, message: V.fourOptions(lang) });
    t.options.forEach((o, i) => {
      const letter = "ABCD"[i];
      if (blank(o.text)) out.push({ field: `option${i}_${lang}`, message: V.optionEmpty(letter, lang) });
      if (i === r.answer && !blank(o.note)) out.push({ field: `note${i}_${lang}`, message: V.keyNote(letter, lang) });
      if (i !== r.answer && blank(o.note)) out.push({ field: `note${i}_${lang}`, message: V.distractorNote(letter, lang) });
    });
  }
  return out;
}

/**
 * Masalah susunan kuis utama: tiap bagian tepat MAIN_PER_PART soal utama yang
 * terbit, jadi kuis tetap 10 soal dan skornya sesuai Bab III.
 */
export function mainQuizIssues(records: readonly QuizRecord[]): Issue[] {
  const out: Issue[] = [];
  for (const part of QUIZ_PARTS) {
    const n = records.filter((r) => r.status === "terbit" && r.role === "utama" && r.part === part).length;
    if (n !== MAIN_PER_PART) out.push({ field: part, message: V.mainCount(part, n, MAIN_PER_PART) });
  }
  return out;
}
