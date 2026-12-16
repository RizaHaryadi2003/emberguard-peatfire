/**
 * Terjemahan antara baris basis data (tabel parts, modules, quiz_questions,
 * quiz_options) dan data situs (ModuleLayout, QuizRecord).
 *
 * Berkas ini sengaja hanya memakai `import type` dari alias "@/", supaya bisa
 * dijalankan langsung oleh Node di skrip konten (scripts/konten.mts) tanpa
 * alat tambahan.
 */
import type { ModuleLayout } from "@/config/modules-content";
import type { ModuleKey, PartKey } from "@/config/i18n/id/modules";
import type { QuizOptionText } from "@/config/i18n/id/kuis";
import type { QuizPart, QuizProcess } from "@/config/kuis";
import type { QuizRecord, QuizRole, QuizStatus } from "./quizRecords";

export type PartRow = { id: string; position: number; visible: boolean };
export type ModuleRow = { key: string; part_id: string; position: number; visible: boolean; coming_soon: boolean };

export type QuestionRow = {
  id: string;
  part_id: string;
  role: QuizRole;
  slot: number | null;
  process: QuizProcess;
  module_key: string;
  answer: number;
  concept_id: string;
  concept_en: string;
  stem_id: string;
  stem_en: string;
  core_id: string;
  core_en: string;
  takeaway_id: string;
  takeaway_en: string;
  act_id: string;
  act_en: string;
  source_note: string;
  status: QuizStatus;
  /** Hanya dibaca (diisi pemicu basis data). */
  updated_at?: string;
  updated_by?: string | null;
};

export type OptionRow = {
  question_id: string;
  position: number;
  text_id: string;
  text_en: string;
  note_id: string | null;
  note_en: string | null;
};

/** Isi yang dikelola panel: susunan modul dan soal kuis. */
export type Konten = { layout: ModuleLayout; questions: QuizRecord[] };

export function layoutToRows(layout: ModuleLayout): { parts: PartRow[]; modules: ModuleRow[] } {
  const parts = layout.parts.map((p, i) => ({ id: p.id, position: i + 1, visible: p.visible }));
  const count = new Map<string, number>();
  const modules = layout.modules.map((m) => {
    const position = (count.get(m.part) ?? 0) + 1;
    count.set(m.part, position);
    return { key: m.key, part_id: m.part, position, visible: m.visible, coming_soon: m.comingSoon };
  });
  return { parts, modules };
}

export function rowsToLayout(parts: readonly PartRow[], modules: readonly ModuleRow[]): ModuleLayout {
  const sortedParts = [...parts].sort((a, b) => a.position - b.position);
  const partIndex = new Map(sortedParts.map((p, i) => [p.id, i]));
  const sortedModules = [...modules].sort(
    (a, b) => (partIndex.get(a.part_id) ?? 99) - (partIndex.get(b.part_id) ?? 99) || a.position - b.position,
  );
  return {
    parts: sortedParts.map((p) => ({ id: p.id as PartKey, visible: p.visible })),
    modules: sortedModules.map((m) => ({ key: m.key as ModuleKey, part: m.part_id as PartKey, visible: m.visible, comingSoon: m.coming_soon })),
  };
}

export function recordToRows(r: QuizRecord, sourceNote = ""): { question: QuestionRow; options: OptionRow[] } {
  const { id: ti, en: te } = r.text;
  return {
    question: {
      id: r.id,
      part_id: r.part,
      role: r.role,
      slot: r.slot,
      process: r.process,
      module_key: r.moduleKey,
      answer: r.answer,
      concept_id: ti.concept,
      concept_en: te.concept,
      stem_id: ti.stem,
      stem_en: te.stem,
      core_id: ti.core,
      core_en: te.core,
      takeaway_id: ti.takeaway,
      takeaway_en: te.takeaway,
      act_id: ti.act,
      act_en: te.act,
      source_note: sourceNote,
      status: r.status,
    },
    options: [0, 1, 2, 3].map((i) => ({
      question_id: r.id,
      position: i,
      text_id: ti.options[i]?.text ?? "",
      text_en: te.options[i]?.text ?? "",
      note_id: ti.options[i]?.note ?? null,
      note_en: te.options[i]?.note ?? null,
    })),
  };
}

const option = (text: string, note: string | null): QuizOptionText => (note === null || note === "" ? { text } : { text, note });

/**
 * Baris basis data → soal. Soal yang pilihannya bukan tepat empat dilewati
 * (basis data seharusnya sudah menolaknya; ini jaring kedua).
 */
export function rowsToRecords(questions: readonly QuestionRow[], options: readonly OptionRow[]): QuizRecord[] {
  const out: QuizRecord[] = [];
  for (const q of questions) {
    const opts = options.filter((o) => o.question_id === q.id).sort((a, b) => a.position - b.position);
    if (opts.length !== 4 || opts.some((o, i) => o.position !== i)) continue;
    if (![0, 1, 2, 3].includes(q.answer)) continue;
    const four = <T,>(f: (o: OptionRow) => T) => opts.map(f) as unknown as readonly [T, T, T, T];
    out.push({
      id: q.id,
      part: q.part_id as QuizPart,
      role: q.role,
      slot: q.slot,
      process: q.process,
      moduleKey: q.module_key as ModuleKey,
      answer: q.answer as 0 | 1 | 2 | 3,
      status: q.status,
      text: {
        id: { concept: q.concept_id, stem: q.stem_id, options: four((o) => option(o.text_id, o.note_id)), core: q.core_id, takeaway: q.takeaway_id, act: q.act_id },
        en: { concept: q.concept_en, stem: q.stem_en, options: four((o) => option(o.text_en, o.note_en)), core: q.core_en, takeaway: q.takeaway_en, act: q.act_en },
      },
    });
  }
  return out;
}
