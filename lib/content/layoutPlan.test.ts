import { describe, expect, it } from "vitest";
import { DEFAULT_LAYOUT, buildCatalog } from "@/config/modules-content";
import { recordsFromConfig } from "./quizRecords";
import { recordToRows } from "./rows";
import { missingModules, parseLayout, sourceIssues, sourceWarnings } from "./layoutPlan";

const title = (k: string) => k;
const records = recordsFromConfig();
const sources = records.map((r) => {
  const q = recordToRows(r).question;
  return { id: q.id, role: q.role, status: q.status, module_key: q.module_key };
});
const hide = (key: string, patch: object) => ({ ...DEFAULT_LAYOUT, modules: DEFAULT_LAYOUT.modules.map((m) => (m.key === key ? { ...m, ...patch } : m)) });

describe("susunan modul dari panel", () => {
  it("susunan bawaan diterima apa adanya", () => {
    expect(parseLayout(JSON.parse(JSON.stringify(DEFAULT_LAYOUT)))).toEqual(DEFAULT_LAYOUT);
  });

  it("modul yang hilang, ganda, atau asing ditolak", () => {
    const m = DEFAULT_LAYOUT.modules;
    for (const modules of [m.slice(1), [...m, m[0]], [...m.slice(1), { ...m[0], key: "asing" }], [{ ...m[0], visible: "ya" }, ...m.slice(1)]]) {
      expect(parseLayout({ ...DEFAULT_LAYOUT, modules })).toBeNull();
    }
    expect(parseLayout({ ...DEFAULT_LAYOUT, parts: DEFAULT_LAYOUT.parts.slice(1) })).toBeNull();
    expect(parseLayout(null)).toBeNull();
  });

  it("modul yang dipindah bagian diurutkan mengikuti urutan bagian", () => {
    const moved = { ...DEFAULT_LAYOUT, modules: [...DEFAULT_LAYOUT.modules.filter((m) => m.key !== "kanal"), { ...DEFAULT_LAYOUT.modules.find((m) => m.key === "kanal")!, part: "gambut" as const }] };
    const parsed = parseLayout(moved)!;
    const gambut = parsed.modules.filter((m) => m.part === "gambut").map((m) => m.key);
    expect(gambut.at(-1)).toBe("kanal");
    expect(parsed.modules.findIndex((m) => m.key === "kanal")).toBeLessThan(parsed.modules.findIndex((m) => m.part === "kering"));
  });

  it("modul kode tanpa baris dilaporkan", () => {
    expect(missingModules(DEFAULT_LAYOUT.modules.map((m) => m.key))).toEqual([]);
    expect(missingModules(DEFAULT_LAYOUT.modules.slice(1).map((m) => m.key))).toEqual([DEFAULT_LAYOUT.modules[0].key]);
  });

  it("menyembunyikan modul sumber soal terbit memberi peringatan, susunan bawaan tidak", () => {
    expect(sourceWarnings(DEFAULT_LAYOUT, sources, title)).toEqual([]);
    const used = sources.find((q) => q.role === "utama")!.module_key;
    const warned = sourceWarnings(hide(used, { visible: false }), sources, title);
    expect(warned.length).toBe(sources.filter((q) => q.module_key === used).length);
    expect(sourceWarnings(hide(used, { comingSoon: true }), sources, title)).toEqual(warned);
  });

  it("soal utama/cek tidak bisa terbit dengan modul sumber tersembunyi; draf dan bank boleh", () => {
    const r = records.find((x) => x.role === "utama")!;
    const hidden = buildCatalog(hide(r.moduleKey, { visible: false }));
    expect(sourceIssues(r, buildCatalog(DEFAULT_LAYOUT), title)).toEqual([]);
    expect(sourceIssues(r, hidden, title).map((i) => i.field)).toEqual(["module"]);
    expect(sourceIssues({ ...r, status: "draf" }, hidden, title)).toEqual([]);
    expect(sourceIssues({ ...r, role: "bank", slot: null }, hidden, title)).toEqual([]);
  });
});
