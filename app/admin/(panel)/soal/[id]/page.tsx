import Link from "next/link";
import { notFound } from "next/navigation";
import QuestionForm from "@/components/admin/QuestionForm";
import { QUESTION_FORM_TEXT as T } from "@/config/admin/teks";
import { rowsToRecords, type OptionRow, type QuestionRow } from "@/lib/content/rows";
import type { QuizRecord } from "@/lib/content/quizRecords";
import { createClient } from "@/lib/supabase/server";

const COLUMNS =
  "id,part_id,role,slot,process,module_key,answer,status,source_note,updated_at,updated_by," +
  ["concept", "stem", "core", "takeaway", "act"].flatMap((f) => [`${f}_id`, `${f}_en`]).join(",");

const emptyText = () => ({ concept: "", stem: "", options: [{ text: "" }, { text: "" }, { text: "" }, { text: "" }] as const, core: "", takeaway: "", act: "" });

/** Soal kosong untuk /admin/soal/baru: masuk bank sebagai draf. */
const NEW_RECORD: QuizRecord = {
  id: "",
  part: "gambut",
  role: "bank",
  slot: null,
  process: "Memahami",
  moduleKey: "sekitarmu",
  answer: 0,
  status: "draf",
  text: { id: emptyText(), en: emptyText() },
};

const SAVED = ["draf", "terbit", "arsip"] as const;

export default async function QuestionEditPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ tersimpan?: string }>;
}) {
  const id = decodeURIComponent((await params).id);
  const saved = (await searchParams).tersimpan;
  const justSaved = SAVED.find((x) => x === saved) ?? null;
  const back = (
    <Link href="/admin/soal" className="text-sm text-white/60 hover:text-white">
      ← {T.back}
    </Link>
  );
  if (id === "baru") {
    return (
      <>
        {back}
        <QuestionForm initial={NEW_RECORD} initialSourceNote="" isNew />
      </>
    );
  }

  const supabase = await createClient();
  if (!supabase) notFound();
  const [{ data: q }, { data: opts }] = await Promise.all([
    supabase.from("quiz_questions").select(COLUMNS).eq("id", id).maybeSingle(),
    supabase.from("quiz_options").select("question_id,position,text_id,text_en,note_id,note_en").eq("question_id", id).order("position"),
  ]);
  if (!q) notFound();
  const question = q as unknown as QuestionRow & { source_note: string };
  const [record] = rowsToRecords([question], (opts ?? []) as OptionRow[]);
  if (!record) notFound();
  return (
    <>
      {back}
      <QuestionForm key={`${record.id}-${question.updated_at}`} initial={record} initialSourceNote={question.source_note ?? ""} isNew={false} justSaved={justSaved} />
    </>
  );
}
