"use client";

import { useMemo, useRef, useState, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { deleteQuestion, saveQuestion, type SaveResult } from "@/app/admin/(panel)/soal/actions";
import { FixedLocaleProvider } from "@/components/i18n/LocaleProvider";
import { QuizQuestion } from "@/components/kuis/QuizParts";
import { ADMIN_TEXT, QUESTION_FORM_TEXT as T, QUESTION_LIST_TEXT as L } from "@/config/admin/teks";
import { dictFor } from "@/config/i18n";
import type { QuizItemText } from "@/config/i18n/id/kuis";
import { OPTION_LETTERS, type QuizProcess } from "@/config/kuis";
import { MODULE_REGISTRY } from "@/config/modules-content";
import { PLACEHOLDERS, hasPlaceholders } from "@/lib/content/placeholders";
import { QUIZ_PARTS, itemOf, type QuizRecord, type QuizRole, type QuizStatus } from "@/lib/content/quizRecords";
import { LANGS, type Lang } from "@/lib/i18n/locales";

const PROCESSES: readonly QuizProcess[] = ["Memahami", "Menerapkan", "Menganalisis", "Mengevaluasi"];
const ROLES: readonly QuizRole[] = ["utama", "cek", "bank"];
const D = dictFor("id").modules;

type TextField = "concept" | "stem" | "core" | "takeaway" | "act";

const INPUT = "mt-1 w-full rounded-lg border bg-white/5 px-3 py-2 text-[14px] leading-snug outline-none focus:border-[#f2efe9]";
const border = (bad: boolean) => (bad ? "border-[#ff8a66]" : "border-white/20");

/** Pembahasan pada kunci dibuang dan pembahasan kosong dihilangkan, seperti yang disimpan. */
function cleaned(r: QuizRecord): QuizRecord {
  const clean = (t: QuizItemText): QuizItemText => ({
    ...t,
    options: t.options.map((o, i) => (i === r.answer || !o.note?.trim() ? { text: o.text } : { text: o.text, note: o.note })) as unknown as QuizItemText["options"],
  });
  return { ...r, text: { id: clean(r.text.id), en: clean(r.text.en) } };
}

/**
 * Form tambah/ubah soal: kolom Indonesia dan English berdampingan, satu kunci
 * jawaban untuk kedua bahasa, dan pratinjau dengan kartu soal kuis yang sama
 * dengan di situs. Aturan simpan diperiksa di server (saveQuestion).
 */
export default function QuestionForm({
  initial,
  initialSourceNote,
  isNew,
  justSaved = null,
}: {
  initial: QuizRecord;
  initialSourceNote: string;
  isNew: boolean;
  /** Status yang baru disimpan dari /admin/soal/baru, supaya pesan berhasil tetap tampil sesudah pindah alamat. */
  justSaved?: QuizStatus | null;
}) {
  const router = useRouter();
  const [r, setR] = useState<QuizRecord>(initial);
  const [sourceNote, setSourceNote] = useState(initialSourceNote);
  const [result, setResult] = useState<SaveResult | null>(justSaved ? { ok: true, id: initial.id, displaced: null } : null);
  const [savedStatus, setSavedStatus] = useState<QuizStatus | null>(justSaved);
  const [replace, setReplace] = useState(false);
  const [pending, startTransition] = useTransition();
  const [previewLang, setPreviewLang] = useState<Lang>("id");
  const [pick, setPick] = useState<number | null>(null);
  const asideRef = useRef<HTMLElement>(null);

  // Peringatan Riza: soal kuis utama yang sudah terbit tertulis di naskah Bab III.
  const published = !isNew && initial.status === "terbit";
  const guarded = published && initial.role === "utama";
  const issues = result && !result.ok ? result.issues : [];
  const occupant = result && !result.ok ? (result.occupant ?? null) : null;
  const bad = (field: string) => issues.some((i) => i.field === field);

  const setMeta = (patch: Partial<QuizRecord>) => setR((x) => ({ ...x, ...patch }));
  const setText = (lang: Lang, field: TextField, value: string) => setR((x) => ({ ...x, text: { ...x.text, [lang]: { ...x.text[lang], [field]: value } } }));
  const setOption = (lang: Lang, i: number, key: "text" | "note", value: string) =>
    setR((x) => {
      const options = x.text[lang].options.map((o, j) => (j === i ? { ...o, [key]: value } : o)) as unknown as QuizItemText["options"];
      return { ...x, text: { ...x.text, [lang]: { ...x.text[lang], options } } };
    });

  const setRole = (role: QuizRole) => setMeta({ role, slot: role === "bank" ? null : (r.slot ?? 1) });
  const setPart = (part: QuizRecord["part"]) => setMeta({ part, moduleKey: MODULE_REGISTRY.find((m) => m.part === part)?.key ?? r.moduleKey });

  const preview = useMemo(() => itemOf(cleaned(r), previewLang), [r, previewLang]);

  function submit(status: QuizStatus) {
    if (guarded && !window.confirm(`${ADMIN_TEXT.mainQuizEditWarning} ${T.confirmMain}`)) return;
    const record = { ...cleaned(r), status };
    startTransition(async () => {
      const res = await saveQuestion({ record, sourceNote, isNew, replace });
      setResult(res);
      if (!res.ok) return;
      setSavedStatus(status);
      setReplace(false);
      // Alamat membawa status tersimpan: halaman dimuat ulang dari basis data
      // dan pesan berhasilnya tetap tampil (juga sesudah soal baru dapat alamat).
      router.replace(`/admin/soal/${encodeURIComponent(res.id)}?tersimpan=${status}`);
    });
  }

  function remove() {
    if (!window.confirm(T.confirmDelete(r.id))) return;
    startTransition(async () => setResult(await deleteQuestion(r.id)));
  }

  return (
    <div className="mt-6 pb-28">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h1 className="type-title">{isNew ? T.headingNew : T.headingEdit(r.id)}</h1>
        {!isNew && <p className="text-sm text-white/60">{T.statusNow(L.status[initial.status])}</p>}
      </div>

      {guarded && (
        <p role="note" className="mt-4 rounded-lg border border-[#f0a35e]/60 bg-[#f0a35e]/10 px-4 py-3 text-sm text-[#f6c48f]">
          {ADMIN_TEXT.mainQuizEditWarning}
        </p>
      )}

      {/* Data soal: berlaku untuk kedua bahasa. */}
      <section className="mt-6 grid gap-4 rounded-xl border border-white/15 p-4 md:grid-cols-3">
        <Field label={T.meta.id} hint={isNew ? T.meta.idHint : undefined}>
          <input
            value={r.id}
            readOnly={!isNew}
            onChange={(e) => setMeta({ id: e.target.value.toUpperCase().trim() })}
            className={`${INPUT} ${border(bad("id"))} ${isNew ? "" : "text-white/60"}`}
          />
        </Field>
        <Field label={T.meta.part}>
          <select value={r.part} onChange={(e) => setPart(e.target.value as QuizRecord["part"])} className={`${INPUT} ${border(false)} bg-[#101014]`}>
            {QUIZ_PARTS.map((p) => (
              <option key={p} value={p}>
                {D.parts[p].title}
              </option>
            ))}
          </select>
        </Field>
        <Field label={T.meta.process}>
          <select value={r.process} onChange={(e) => setMeta({ process: e.target.value as QuizProcess })} className={`${INPUT} ${border(false)} bg-[#101014]`}>
            {PROCESSES.map((p) => (
              <option key={p}>{p}</option>
            ))}
          </select>
        </Field>
        <Field label={T.meta.role} hint={T.meta.roleHint}>
          <select value={r.role} onChange={(e) => setRole(e.target.value as QuizRole)} className={`${INPUT} ${border(false)} bg-[#101014]`}>
            {ROLES.map((x) => (
              <option key={x} value={x}>
                {L.role[x](null)}
              </option>
            ))}
          </select>
        </Field>
        {r.role !== "bank" && (
          <Field label={T.meta.slot} hint={r.role === "utama" ? T.meta.slotHintMain : T.meta.slotHintCheck}>
            <input
              type="number"
              min={1}
              max={r.role === "utama" ? 2 : 99}
              value={r.slot ?? 1}
              onChange={(e) => setMeta({ slot: Math.max(1, Math.round(Number(e.target.value) || 1)) })}
              className={`${INPUT} ${border(bad("slot"))}`}
            />
          </Field>
        )}
        <Field label={T.meta.module}>
          <select value={r.moduleKey} onChange={(e) => setMeta({ moduleKey: e.target.value as QuizRecord["moduleKey"] })} className={`${INPUT} ${border(false)} bg-[#101014]`}>
            {MODULE_REGISTRY.map((m) => (
              <option key={m.key} value={m.key}>
                {D.parts[m.part].title} · {D.items[m.key].title}
              </option>
            ))}
          </select>
        </Field>
        <fieldset className="md:col-span-3">
          <legend className="text-sm">{T.meta.answer}</legend>
          <div className="mt-2 flex gap-2">
            {OPTION_LETTERS.map((letter, i) => (
              <label key={letter} className={`flex h-10 w-12 cursor-pointer items-center justify-center rounded-lg border text-sm ${r.answer === i ? "border-[#f2efe9] bg-[#f2efe9] text-[#222]" : "border-white/25"}`}>
                <input type="radio" name="answer" className="sr-only" checked={r.answer === i} onChange={() => setMeta({ answer: i as QuizRecord["answer"] })} />
                {letter}
              </label>
            ))}
          </div>
        </fieldset>
      </section>

      {/* Penanda angka model tampil apa adanya; ini penjelasannya. */}
      <section className="mt-4 rounded-xl border border-white/10 px-4 py-3 text-xs text-white/65">
        <p className="text-white/85">{T.placeholders.heading}</p>
        <p className="mt-1">{T.placeholders.intro}</p>
        <ul className="mt-1 flex flex-wrap gap-x-5">
          {Object.keys(PLACEHOLDERS).map((name) => (
            <li key={name} className="font-mono">
              {T.placeholders.item(`{${name}}`, PLACEHOLDERS[name]("id"), PLACEHOLDERS[name]("en"))}
            </li>
          ))}
        </ul>
      </section>

      {/* Teks: Indonesia kiri, English kanan. */}
      <section className="mt-6 space-y-5">
        <div className="hidden grid-cols-2 gap-6 text-xs uppercase tracking-wider text-white/50 md:grid">
          {LANGS.map((lang) => (
            <span key={lang}>{T.lang[lang]}</span>
          ))}
        </div>
        <TextRow label={T.fields.concept} field="concept" r={r} setText={setText} bad={bad} rows={2} />
        <TextRow label={T.fields.stem} field="stem" r={r} setText={setText} bad={bad} rows={3} />
        {OPTION_LETTERS.map((letter, i) => (
          <div key={letter} className={`grid gap-3 rounded-xl border p-3 md:grid-cols-2 md:gap-6 ${r.answer === i ? "border-[#8fd19e]/40" : "border-white/10"}`}>
            {LANGS.map((lang) => (
              <div key={lang}>
                <label className="block text-sm">
                  {T.fields.option(letter)} <LangTag lang={lang} />
                  <textarea rows={2} value={r.text[lang].options[i].text} onChange={(e) => setOption(lang, i, "text", e.target.value)} className={`${INPUT} ${border(bad(`option${i}_${lang}`))}`} />
                </label>
                {r.answer === i ? (
                  <p className="mt-2 text-xs text-[#8fd19e]">{T.fields.keyNote}</p>
                ) : (
                  <label className="mt-2 block text-xs text-white/70">
                    {T.fields.note(letter)}
                    <textarea rows={3} value={r.text[lang].options[i].note ?? ""} onChange={(e) => setOption(lang, i, "note", e.target.value)} className={`${INPUT} ${border(bad(`note${i}_${lang}`))}`} />
                  </label>
                )}
              </div>
            ))}
          </div>
        ))}
        <TextRow label={T.fields.core} field="core" r={r} setText={setText} bad={bad} rows={6} />
        <TextRow label={T.fields.takeaway} field="takeaway" r={r} setText={setText} bad={bad} rows={2} />
        <TextRow label={T.fields.act} field="act" r={r} setText={setText} bad={bad} rows={1} />
        <label className="block text-sm">
          {T.meta.sourceNote}
          <textarea rows={2} value={sourceNote} onChange={(e) => setSourceNote(e.target.value)} className={`${INPUT} ${border(false)}`} />
        </label>
      </section>

      {/* Pratinjau dengan kartu soal kuis yang sama dengan di situs. */}
      <section className="mt-10 rounded-xl border border-white/15 p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="type-label">{T.preview.heading}</h2>
            <p className="mt-1 text-xs text-white/55">{T.preview.hint}</p>
          </div>
          <div className="flex gap-2">
            {LANGS.map((lang) => (
              <button key={lang} type="button" onClick={() => setPreviewLang(lang)} className={`btn-line h-9 px-4 ${previewLang === lang ? "bg-white/15" : ""}`}>
                {T.lang[lang]}
              </button>
            ))}
          </div>
        </div>
        <FixedLocaleProvider lang={previewLang}>
          <QuizQuestion
            item={preview}
            number={1}
            total={1}
            pick={pick}
            last
            finishLabel={T.preview.heading}
            onChoose={setPick}
            onAdvance={() => setPick(null)}
            asideRef={asideRef}
          />
        </FixedLocaleProvider>
      </section>

      {/* Hasil simpan dan tombol, menempel di bawah layar. */}
      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-white/15 bg-[#101014]/95 px-6 py-3">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-3">
          <div className="min-w-0 flex-1 text-sm" aria-live="polite">
            {issues.length > 0 && (
              <div className="max-h-28 overflow-y-auto text-[#ff8a66]">
                <p>{T.issuesHeading}</p>
                <ul className="list-inside list-disc text-xs">
                  {issues.map((i, n) => (
                    <li key={n}>{i.message}</li>
                  ))}
                </ul>
                {occupant && (
                  <label className="mt-1 flex items-center gap-2 text-xs text-white">
                    <input type="checkbox" checked={replace} onChange={(e) => setReplace(e.target.checked)} />
                    {T.replace(occupant)}
                  </label>
                )}
              </div>
            )}
            {result?.ok && savedStatus && (
              <p className="text-[#8fd19e]">
                {T.saved[savedStatus]} {result.displaced ? T.displaced(result.displaced) : ""}
              </p>
            )}
          </div>
          {!isNew && initial.status === "draf" && (
            <button type="button" disabled={pending} onClick={remove} className="h-10 px-3 text-sm text-white/60 hover:text-[#ff8a66] disabled:opacity-50">
              {T.buttons.remove}
            </button>
          )}
          <button type="button" disabled={pending} onClick={() => submit("arsip")} className="btn-line h-10 disabled:opacity-50">
            {T.buttons.archive}
          </button>
          {/* Soal terbit: tombol utama menyimpan tanpa mengubah status; menurunkan ke draf harus disengaja. */}
          <button type="button" disabled={pending} onClick={() => submit("draf")} className="btn-line h-10 disabled:opacity-50">
            {published ? T.buttons.demote : T.buttons.draft}
          </button>
          <button type="button" disabled={pending} onClick={() => submit("terbit")} className="btn-cream h-10 disabled:opacity-50">
            {pending ? T.buttons.saving : published ? T.buttons.save : T.buttons.publish}
          </button>
        </div>
      </div>
    </div>
  );
}

function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block text-sm">
      {label}
      {children}
      {hint && <span className="mt-1 block text-xs text-white/50">{hint}</span>}
    </label>
  );
}

function LangTag({ lang }: { lang: Lang }) {
  return <span className="ml-1 text-[10px] uppercase text-white/40 md:hidden">{lang}</span>;
}

function TextRow({
  label,
  field,
  r,
  setText,
  bad,
  rows,
}: {
  label: string;
  field: TextField;
  r: QuizRecord;
  setText: (lang: Lang, field: TextField, value: string) => void;
  bad: (field: string) => boolean;
  rows: number;
}) {
  return (
    <div className="grid gap-3 md:grid-cols-2 md:gap-6">
      {LANGS.map((lang) => (
        <label key={lang} className="block text-sm">
          {label} <LangTag lang={lang} />
          <textarea rows={rows} value={r.text[lang][field]} onChange={(e) => setText(lang, field, e.target.value)} className={`${INPUT} ${border(bad(`${field}_${lang}`))}`} />
          {hasPlaceholders(r.text[lang][field]) && <span className="mt-1 block text-xs text-[#f0a35e]">{T.placeholders.used}</span>}
        </label>
      ))}
    </div>
  );
}
