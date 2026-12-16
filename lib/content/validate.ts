/**
 * Aturan soal yang boleh terbit. Sama dengan batasan di basis data
 * (supabase/migrations/*_panel_admin.sql: quiz_published_complete,
 * quiz_slot_by_role, check_published_question), supaya panel bisa menolak
 * isian dengan pesan yang jelas sebelum basis data menolaknya.
 */
import { LANGS } from "@/lib/i18n/locales";
import { MAIN_PER_PART, QUIZ_PARTS, type QuizRecord } from "./quizRecords";

/** Satu masalah isian: kolom yang salah dan pesannya (Bahasa Indonesia). */
export type Issue = { field: string; message: string };

const LANG_NAME = { id: "Indonesia", en: "Inggris" } as const;

const blank = (s: string | undefined) => !s || s.trim() === "";

/** Masalah yang membuat soal tidak boleh terbit. Kosong bila boleh. */
export function publishIssues(r: QuizRecord): Issue[] {
  const out: Issue[] = [];
  if (!/^[A-Z]-[A-Z0-9-]+$/.test(r.id)) out.push({ field: "id", message: "Kode soal berbentuk huruf besar, tanda hubung, dan angka, mis. B-GAM-01." });
  if (r.role === "bank" && r.slot !== null) out.push({ field: "slot", message: "Soal bank tidak punya slot." });
  if (r.role === "utama" && r.slot !== 1 && r.slot !== 2) out.push({ field: "slot", message: "Soal kuis utama hanya slot 1 atau 2." });
  if (r.role === "cek" && (r.slot === null || r.slot < 1)) out.push({ field: "slot", message: "Soal cek perlu slot 1 atau lebih." });
  if (![0, 1, 2, 3].includes(r.answer)) out.push({ field: "answer", message: "Pilih satu kunci jawaban." });
  for (const lang of LANGS) {
    const t = r.text[lang];
    const L = LANG_NAME[lang];
    for (const f of ["concept", "stem", "core", "takeaway", "act"] as const) {
      if (blank(t[f])) out.push({ field: `${f}_${lang}`, message: `Isian ini wajib diisi dalam bahasa ${L}.` });
    }
    if (t.options.length !== 4) out.push({ field: `options_${lang}`, message: `Soal harus punya tepat 4 pilihan (bahasa ${L}).` });
    t.options.forEach((o, i) => {
      const letter = "ABCD"[i];
      if (blank(o.text)) out.push({ field: `option${i}_${lang}`, message: `Pilihan ${letter} kosong (bahasa ${L}).` });
      if (i === r.answer && !blank(o.note)) out.push({ field: `note${i}_${lang}`, message: `Kunci (${letter}) tidak diberi pembahasan pengecoh (bahasa ${L}).` });
      if (i !== r.answer && blank(o.note)) out.push({ field: `note${i}_${lang}`, message: `Pengecoh ${letter} perlu pembahasan (bahasa ${L}).` });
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
    if (n !== MAIN_PER_PART) out.push({ field: part, message: `Bagian ${part} punya ${n} soal utama terbit; harus ${MAIN_PER_PART}.` });
  }
  return out;
}
