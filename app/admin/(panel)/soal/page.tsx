import Link from "next/link";
import { QUESTION_LIST_TEXT as T } from "@/config/admin/teks";
import { dictFor } from "@/config/i18n";
import { LIST_COLUMNS, ROLES, STATUSES, filterRows, parseFilter, readiness, sortRows, type QuestionListRow } from "@/lib/content/questionList";
import { fillPlaceholders, hasPlaceholders } from "@/lib/content/placeholders";
import { MAIN_PER_PART, QUIZ_PARTS } from "@/lib/content/quizRecords";
import { createClient, currentAdmin } from "@/lib/supabase/server";

const PARTS = dictFor("id").modules.parts;
const partTitle = (id: string) => PARTS[id as keyof typeof PARTS]?.title ?? id;

// Waktu ditulis dalam WIB (Pontianak), seperti di naskah.
const WHEN = new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Pontianak" });

const STATUS_STYLE = { draf: "border-white/25 text-white/70", terbit: "border-[#8fd19e]/50 text-[#8fd19e]", arsip: "border-white/15 text-white/40" } as const;
const SELECT = "mt-1 h-10 rounded-lg border border-white/20 bg-[#101014] px-2 text-sm";

export default async function QuestionListPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const filter = parseFilter(await searchParams);
  const [supabase, admin] = await Promise.all([createClient(), currentAdmin()]);
  // RLS: admin membaca semua soal, termasuk draf dan arsip.
  const { data, error } = supabase ? await supabase.from("quiz_questions").select(LIST_COLUMNS) : { data: null, error: true };
  if (error || !data) return <p className="text-sm text-[#ff8a66]">{T.loadError}</p>;

  const all = sortRows(data as unknown as QuestionListRow[]);
  const rows = filterRows(all, filter);
  const ready = readiness(all);
  const who = (id: string | null) => (id === null ? T.by.seed : id === admin?.userId ? T.by.you : T.by.other);

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="type-title">{T.heading}</h1>
          <p className="mt-1 text-sm text-white/60">{T.count(rows.length, all.length)}</p>
        </div>
        <Link href="/admin/soal/baru" className="btn-cream">
          {T.add}
        </Link>
      </div>

      {/* Kesiapan kuis: soal utama dan cek per bagian, dari soal yang terbit. */}
      <section className="mt-6 rounded-xl border border-white/15 p-4">
        <p className={`text-sm ${ready.mainReady ? "text-[#8fd19e]" : "text-[#ff8a66]"}`}>
          {ready.mainReady ? T.readiness.ready(ready.mainTotal, ready.mainNeeded) : T.readiness.notReady(ready.mainTotal, ready.mainNeeded)}
        </p>
        <ul className="mt-3 grid gap-2 text-xs text-white/70 sm:grid-cols-5">
          {ready.parts.map((p) => (
            <li key={p.part}>
              <span className="block text-white">{partTitle(p.part)}</span>
              <span className={p.main === MAIN_PER_PART ? "" : "text-[#ff8a66]"}>{T.readiness.part(p.main, MAIN_PER_PART)}</span>
              {" · "}
              {p.checks ? T.readiness.checks(p.checks, p.checksShown) : T.readiness.noCheck}
            </li>
          ))}
        </ul>
      </section>

      {/* Saringan lewat alamat (GET), jadi bisa dipakai tanpa JavaScript dan bisa ditandai. */}
      <form method="get" className="mt-6 flex flex-wrap items-end gap-4 text-sm">
        <label className="flex flex-col">
          {T.filter.part}
          <select name="bagian" defaultValue={filter.part ?? ""} className={SELECT}>
            <option value="">{T.filter.all}</option>
            {QUIZ_PARTS.map((p) => (
              <option key={p} value={p}>
                {partTitle(p)}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col">
          {T.filter.role}
          <select name="peran" defaultValue={filter.role ?? ""} className={SELECT}>
            <option value="">{T.filter.all}</option>
            {ROLES.map((r) => (
              <option key={r} value={r}>
                {T.role[r](null)}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col">
          {T.filter.status}
          <select name="status" defaultValue={filter.status ?? ""} className={SELECT}>
            <option value="">{T.filter.all}</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {T.status[s]}
              </option>
            ))}
          </select>
        </label>
        <button type="submit" className="btn-line h-10">
          {T.filter.apply}
        </button>
        {(filter.part || filter.role || filter.status) && (
          <Link href="/admin/soal" className="h-10 leading-10 text-white/60 hover:text-white">
            {T.filter.clear}
          </Link>
        )}
      </form>

      {rows.length === 0 ? (
        <p className="mt-8 text-sm text-white/60">{T.empty}</p>
      ) : (
        <table className="mt-6 w-full text-left text-sm">
          <thead className="hidden border-b border-white/15 text-xs uppercase tracking-wider text-white/50 md:table-header-group">
            <tr>
              <th className="py-2 pr-4 font-normal">{T.columns.id}</th>
              <th className="py-2 pr-4 font-normal">{T.columns.part}</th>
              <th className="py-2 pr-4 font-normal">{T.columns.role}</th>
              <th className="py-2 pr-4 font-normal">{T.columns.stem}</th>
              <th className="py-2 pr-4 font-normal">{T.columns.status}</th>
              <th className="py-2 font-normal">{T.columns.updated}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              // Di ponsel tiap baris menjadi kartu bertumpuk; di laptop baris tabel.
              <tr key={r.id} className="flex flex-col gap-1 border-b border-white/10 py-3 md:table-row">
                <td className="pr-4 align-top md:py-3">
                  <Link href={`/admin/soal/${encodeURIComponent(r.id)}`} className="font-medium underline-offset-4 hover:underline">
                    {r.id}
                  </Link>
                </td>
                <td className="pr-4 align-top text-white/75 md:py-3">{partTitle(r.part_id)}</td>
                <td className="whitespace-nowrap pr-4 align-top text-white/75 md:py-3">{T.role[r.role](r.slot)}</td>
                <td className="pr-4 align-top text-white/85 md:max-w-md md:py-3">
                  {/* Penanda angka model diisi supaya terbaca; tandanya menunjukkan angka itu dari model. */}
                  <span className="line-clamp-2">{fillPlaceholders(r.stem_id, "id")}</span>
                  {hasPlaceholders(r.stem_id) && <span className="mt-0.5 block text-xs text-white/45">{T.fromModel}</span>}
                </td>
                <td className="pr-4 align-top md:py-3">
                  <span className={`inline-block rounded-full border px-2 py-0.5 text-xs ${STATUS_STYLE[r.status]}`}>{T.status[r.status]}</span>
                </td>
                <td className="align-top text-xs text-white/55 md:py-3">{T.updated(WHEN.format(new Date(r.updated_at)), who(r.updated_by))}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  );
}
