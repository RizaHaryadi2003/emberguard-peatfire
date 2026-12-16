import { describe, expect, it } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { recordsFromConfig, type QuizRecord } from "./quizRecords";
import { mainQuizIssues, publishIssues } from "./validate";

const records = recordsFromConfig();
const u01 = records.find((r) => r.id === "U-01")!;
const withText = (r: QuizRecord, lang: "id" | "en", patch: object): QuizRecord => ({ ...r, text: { ...r.text, [lang]: { ...r.text[lang], ...patch } } });

describe("aturan soal terbit (sama dengan batasan basis data)", () => {
  it("ke-22 soal yang sekarang memenuhi semua aturan", () => {
    for (const r of records) expect(publishIssues(r), r.id).toEqual([]);
    expect(mainQuizIssues(records)).toEqual([]);
  });

  it("isian bahasa Inggris yang kosong ditolak", () => {
    expect(publishIssues(withText(u01, "en", { stem: " " })).map((i) => i.field)).toEqual(["stem_en"]);
  });

  it("kunci yang diberi pembahasan, dan pengecoh tanpa pembahasan, ditolak", () => {
    const opts = u01.text.id.options.map((o, i) => (i === u01.answer ? { ...o, note: "x" } : i === 0 ? { text: o.text } : o));
    expect(publishIssues(withText(u01, "id", { options: opts })).map((i) => i.field).sort()).toEqual([`note${u01.answer}_id`, "note0_id"].sort());
  });

  it("slot mengikuti peran", () => {
    expect(publishIssues({ ...u01, slot: 3 }).map((i) => i.field)).toEqual(["slot"]);
    expect(publishIssues({ ...u01, role: "bank", slot: 1 }).map((i) => i.field)).toEqual(["slot"]);
  });

  it("kuis utama harus 2 soal terbit per bagian", () => {
    const archived = records.map((r) => (r.id === "U-01" ? { ...r, status: "arsip" as const } : r));
    expect(mainQuizIssues(archived)).toHaveLength(1);
  });
});

describe("berkas migrasi", () => {
  const sql = readdirSync("supabase/migrations")
    .filter((f) => f.endsWith(".sql"))
    .map((f) => readFileSync(`supabase/migrations/${f}`, "utf8"))
    .join("\n");

  it("setiap tabel publik memakai RLS", () => {
    const tables = [...sql.matchAll(/create table public\.(\w+)/g)].map((m) => m[1]);
    expect(tables.sort()).toEqual(["admins", "modules", "parts", "quiz_options", "quiz_questions"]);
    for (const t of tables) expect(sql).toContain(`alter table public.${t} enable row level security`);
  });

  it("setiap tabel punya hak eksplisit untuk service_role (skrip seed)", () => {
    for (const t of ["parts", "modules", "quiz_questions", "quiz_options", "admins"]) {
      expect(sql).toMatch(new RegExp(`grant [^;]*on [^;]*public\\.${t}\\b[^;]* to service_role;`));
    }
  });

  it("tidak ada kebijakan tulis untuk pengunjung (anon)", () => {
    for (const m of sql.matchAll(/create policy [^;]+;/g)) {
      if (/for (insert|update|delete)/.test(m[0])) expect(m[0]).not.toMatch(/to anon/);
    }
  });
});
