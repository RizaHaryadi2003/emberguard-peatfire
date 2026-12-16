"use server";

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { QUESTION_ACTION_TEXT as T, ADMIN_TEXT } from "@/config/admin/teks";
import { dictFor } from "@/config/i18n";
import { MODULE_REGISTRY, buildCatalog } from "@/config/modules-content";
import { sourceIssues } from "@/lib/content/layoutPlan";
import { LIST_COLUMNS, type QuestionListRow } from "@/lib/content/questionList";
import { QUIZ_PARTS } from "@/lib/content/quizRecords";
import { recordToRows, rowsToLayout, type ModuleRow, type PartRow } from "@/lib/content/rows";
import { contentIssues, parseRecord, planSave } from "@/lib/content/savePlan";
import { CONTENT_TAGS } from "@/lib/content/source";
import type { Issue } from "@/lib/content/validate";
import { createClient, currentAdmin } from "@/lib/supabase/server";

export type SaveInput = { record: unknown; sourceNote: unknown; isNew: boolean; replace: boolean };
export type SaveResult = { ok: true; id: string; displaced: string | null } | { ok: false; issues: Issue[]; occupant?: string | null };

const fail = (message: string, field = "form"): SaveResult => ({ ok: false, issues: [{ field, message }] });

/**
 * Simpan satu soal (baru atau ubah) dengan status tujuan di dalam record.
 * Urutan: sesi admin → bentuk masukan → isian → akibat bagi soal lain →
 * basis data (save_question, satu transaksi) → perbarui cache situs.
 */
export async function saveQuestion(input: SaveInput): Promise<SaveResult> {
  // Layout panel tidak melindungi Server Action, jadi admin diperiksa lagi.
  const admin = await currentAdmin();
  const supabase = await createClient();
  if (!admin || !supabase) return fail(T.notAdmin);

  const record = parseRecord(input?.record, { parts: QUIZ_PARTS, modules: MODULE_REGISTRY.map((m) => m.key) });
  const sourceNote = typeof input?.sourceNote === "string" ? input.sourceNote.slice(0, 2000) : "";
  if (!record) return fail(T.badInput);
  const isNew = input.isNew === true;
  const replace = input.replace === true;

  const content = contentIssues(record);
  if (content.length) return { ok: false, issues: content };

  const [{ data, error: listError }, { data: partRows }, { data: moduleRows }] = await Promise.all([
    supabase.from("quiz_questions").select(LIST_COLUMNS),
    supabase.from("parts").select("id,position,visible"),
    supabase.from("modules").select("key,part_id,position,visible,coming_soon"),
  ]);
  if (listError || !data || !partRows || !moduleRows) return fail(T.loadFailed);

  // Soal utama/cek hanya terbit bila modul sumbernya tercantum (susunan dari basis data).
  const titles = dictFor("id").modules.items;
  const catalog = buildCatalog(rowsToLayout(partRows as PartRow[], moduleRows as ModuleRow[]));
  const source = sourceIssues(record, catalog, (k) => titles[k as keyof typeof titles]?.title ?? k);
  if (source.length) return { ok: false, issues: source };
  const plan = planSave(data as unknown as QuestionListRow[], record, { isNew, replace });
  if (plan.issues.length) return { ok: false, issues: plan.issues, occupant: plan.occupant };

  const rows = recordToRows(record, sourceNote);
  const { data: displaced, error } = await supabase.rpc("save_question", {
    q: rows.question,
    opts: rows.options,
    is_new: isNew,
    replace_slot: replace,
  });
  if (error) {
    // Kode galat Postgres: 42883/PGRST202 = fungsi belum ada; 23505 = kunci ganda.
    if (error.code === "42883" || error.code === "PGRST202") return fail(T.notInstalled);
    if (error.code === "23505") return error.message.includes("quiz_slot_unique") ? fail(ADMIN_TEXT.validate.slotTaken("lain"), "slot") : fail(ADMIN_TEXT.validate.idTaken(record.id), "id");
    if (error.code === "42501") return fail(T.notAdmin);
    console.warn(`[admin] save_question ${record.id}: ${error.code}`);
    return fail(T.saveFailed);
  }

  // Situs membaca soal lagi pada kunjungan berikutnya (lib/content/source.ts).
  updateTag(CONTENT_TAGS.quiz);
  return { ok: true, id: record.id, displaced: typeof displaced === "string" ? displaced : null };
}

/** Hapus soal draf. Soal terbit atau arsip tidak boleh dihapus (RLS juga menolak). */
export async function deleteQuestion(id: string): Promise<SaveResult> {
  const admin = await currentAdmin();
  const supabase = await createClient();
  if (!admin || !supabase) return fail(T.notAdmin);
  if (typeof id !== "string") return fail(T.badInput);

  const { data } = await supabase.from("quiz_questions").select("status").eq("id", id).maybeSingle();
  if (!data || data.status !== "draf") return fail(T.onlyDraftDelete);
  const { error } = await supabase.from("quiz_questions").delete().eq("id", id).eq("status", "draf");
  if (error) return fail(T.deleteFailed);
  updateTag(CONTENT_TAGS.quiz);
  redirect("/admin/soal");
}
