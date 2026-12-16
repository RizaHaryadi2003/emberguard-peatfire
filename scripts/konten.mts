// Skrip isi panel admin (soal kuis dan susunan modul) di basis data Supabase.
//
//   node --env-file=.env.local scripts/konten.mts seed      isi awal dari data/konten-cadangan.json
//   node --env-file=.env.local scripts/konten.mts periksa   bandingkan isi basis data dengan cadangan
//   node --env-file=.env.local scripts/konten.mts tarik     perbarui cadangan dari isi yang terbit
//
// (atau npm run konten:seed, konten:periksa, konten:tarik)
//
// Variabel yang dibaca: NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
// (atau _ANON_KEY), dan untuk seed saja SUPABASE_SECRET_KEY (atau
// SUPABASE_SERVICE_ROLE_KEY). Kunci rahasia hanya ada di .env.local laptop.
// Skrip ini tidak pernah mencetak kunci.

import { readFileSync, writeFileSync } from "node:fs";
import { isDeepStrictEqual } from "node:util";
import { layoutToRows, recordToRows, rowsToLayout, rowsToRecords, type Konten, type ModuleRow, type OptionRow, type PartRow, type QuestionRow } from "../lib/content/rows.ts";
import { restHeaders } from "../lib/supabase/env.ts";

const FILE = "data/konten-cadangan.json";

function env(...names: string[]): string {
  for (const n of names) if (process.env[n]) return process.env[n]!;
  console.error(`Variabel ${names.join(" atau ")} belum diisi di .env.local.`);
  process.exit(1);
}

const baseUrl = () => env("NEXT_PUBLIC_SUPABASE_URL").replace(/\/$/, "");

const headers = (key: string) => ({ ...restHeaders(key), "Content-Type": "application/json" });

async function rest(key: string, method: string, path: string, body?: unknown, prefer?: string): Promise<unknown> {
  const res = await fetch(`${baseUrl()}/rest/v1/${path}`, {
    method,
    headers: { ...headers(key), ...(prefer ? { Prefer: prefer } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`${method} ${path.split("?")[0]}: ${res.status} ${text.slice(0, 300)}`);
  return text ? JSON.parse(text) : null;
}

const QUESTION_COLUMNS =
  "id,part_id,role,slot,process,module_key,answer,concept_id,concept_en,stem_id,stem_en,core_id,core_en,takeaway_id,takeaway_en,act_id,act_en,source_note,status";

async function readAll(key: string, publishedOnly: boolean) {
  const filter = publishedOnly ? "&status=eq.terbit" : "";
  const [parts, modules, questions, options] = await Promise.all([
    rest(key, "GET", "parts?select=id,position,visible&order=position") as Promise<PartRow[]>,
    rest(key, "GET", "modules?select=key,part_id,position,visible,coming_soon&order=part_id,position") as Promise<ModuleRow[]>,
    rest(key, "GET", `quiz_questions?select=${QUESTION_COLUMNS}${filter}&order=id`) as Promise<QuestionRow[]>,
    rest(key, "GET", "quiz_options?select=question_id,position,text_id,text_en,note_id,note_en&order=question_id,position") as Promise<OptionRow[]>,
  ]);
  const ids = new Set(questions.map((q) => q.id));
  return { layout: rowsToLayout(parts, modules), questions: rowsToRecords(questions, options.filter((o) => ids.has(o.question_id))) };
}

const backup = (): Konten => JSON.parse(readFileSync(FILE, "utf8"));
const plain = (x: unknown) => JSON.parse(JSON.stringify(x));

async function seed() {
  const key = env("SUPABASE_SECRET_KEY", "SUPABASE_SERVICE_ROLE_KEY");
  const k = backup();
  const existing = (await rest(key, "GET", "quiz_questions?select=id")) as { id: string }[];
  if (existing.length > 0 && !process.argv.includes("--timpa")) {
    console.error(`Basis data sudah berisi ${existing.length} soal. Seed dibatalkan supaya isi panel tidak tertimpa.`);
    console.error("Bila memang ingin menimpa dengan cadangan, jalankan lagi dengan --timpa.");
    process.exit(1);
  }
  const { parts, modules } = layoutToRows(k.layout);
  const rows = k.questions.map((r) => recordToRows(r));
  const upsert = "resolution=merge-duplicates,return=minimal";
  await rest(key, "POST", "parts?on_conflict=id", parts, upsert);
  await rest(key, "POST", "modules?on_conflict=key", modules, upsert);
  // Soal masuk sebagai draf dulu: soal terbit wajib sudah punya 4 pilihan,
  // dan tiap permintaan adalah satu transaksi.
  await rest(key, "POST", "quiz_questions?on_conflict=id", rows.map((r) => ({ ...r.question, status: "draf" })), upsert);
  await rest(key, "POST", "quiz_options?on_conflict=question_id,position", rows.flatMap((r) => r.options), upsert);
  for (const status of ["terbit", "arsip"] as const) {
    const ids = rows.filter((r) => r.question.status === status).map((r) => r.question.id);
    if (ids.length) await rest(key, "PATCH", `quiz_questions?id=in.(${ids.join(",")})`, { status }, "return=minimal");
  }
  console.log(`Seed selesai: ${parts.length} bagian, ${modules.length} modul, ${rows.length} soal.`);
  await periksa();
}

async function periksa() {
  const key = env("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "NEXT_PUBLIC_SUPABASE_ANON_KEY");
  // Dibaca dengan kunci publik, persis seperti situs membacanya.
  const db = await readAll(key, true);
  const k = backup();
  // Urutan baris tidak bermakna (basis data mengurutkan menurut kode soal):
  // yang dibandingkan adalah isi tiap soal.
  const byIdOrder = (a: { id: string }, b: { id: string }) => a.id.localeCompare(b.id);
  const want = k.questions.filter((r) => r.status === "terbit").sort(byIdOrder);
  const got = [...db.questions].sort(byIdOrder);
  const same = isDeepStrictEqual(plain(db.layout), plain(k.layout)) && isDeepStrictEqual(plain(got), plain(want));
  if (same) {
    console.log(`Sama persis dengan cadangan: susunan ${db.layout.modules.length} modul, ${db.questions.length} soal terbit.`);
    return;
  }
  const byId = new Map(db.questions.map((r) => [r.id, r]));
  for (const r of want) if (!isDeepStrictEqual(plain(byId.get(r.id)), plain(r))) console.error(`Berbeda: ${r.id}`);
  for (const r of db.questions) if (!want.some((w) => w.id === r.id)) console.error(`Hanya di basis data: ${r.id}`);
  if (!isDeepStrictEqual(plain(db.layout), plain(k.layout))) console.error("Berbeda: susunan modul");
  console.error("Isi basis data tidak sama dengan cadangan.");
  process.exit(1);
}

async function tarik() {
  const key = env("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "NEXT_PUBLIC_SUPABASE_ANON_KEY");
  const db = await readAll(key, true);
  writeFileSync(FILE, JSON.stringify(db, null, 2) + "\n");
  console.log(`Cadangan diperbarui: susunan ${db.layout.modules.length} modul, ${db.questions.length} soal terbit. Periksa dengan git diff, lalu commit.`);
}

const commands: Record<string, () => Promise<void>> = { seed, periksa, tarik };
const cmd = commands[process.argv[2] ?? ""];
if (!cmd) {
  console.error("Pakai: node --env-file=.env.local scripts/konten.mts seed|periksa|tarik");
  process.exit(1);
}
cmd().catch((e: Error) => {
  console.error(e.message);
  process.exit(1);
});
