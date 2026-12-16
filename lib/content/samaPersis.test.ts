/**
 * Uji "sama persis": isi seed (data/konten-cadangan.json) menghasilkan situs
 * yang sama dengan sebelum ada panel admin. Diuji dari ujung ke ujung:
 * cadangan → baris basis data → kembali → kuis, cek, dan daftar modul yang
 * tampil, di kedua bahasa. Tidak butuh koneksi ke Supabase.
 */
import { describe, expect, it } from "vitest";
import { MAIN_QUIZ, PART_CHECKS, localizeItems } from "@/config/kuis";
import { KUIS_DICT } from "@/config/i18n/kuis";
import { DEFAULT_CATALOG, buildCatalog } from "@/config/modules-content";
import { LANGS } from "@/lib/i18n/locales";
import { KONTEN_CADANGAN, usableKonten } from "./konten";
import { checkRecords, itemOf, mainRecords } from "./quizRecords";
import { layoutToRows, recordToRows, rowsToLayout, rowsToRecords } from "./rows";
import { publishIssues } from "./validate";

// Isi seperti sesudah seed lalu dibaca kembali dari basis data.
const rows = KONTEN_CADANGAN.questions.map((r) => recordToRows(r));
const { parts, modules } = layoutToRows(KONTEN_CADANGAN.layout);
const fromDb = usableKonten({ layout: rowsToLayout(parts, modules), questions: rowsToRecords(rows.map((r) => r.question), rows.flatMap((r) => r.options)) });

describe("seed sama persis dengan situs sekarang", () => {
  it("tidak ada bagian yang jatuh ke cadangan", () => {
    expect(fromDb.fallback.quiz).toBe(false);
    expect(fromDb.questions).toHaveLength(22);
  });

  it("kuis utama: 10 soal yang sama, urutan sama, di kedua bahasa", () => {
    for (const lang of LANGS) {
      const want = localizeItems(MAIN_QUIZ, KUIS_DICT[lang].items, lang);
      expect(mainRecords(fromDb.questions).map((r) => itemOf(r, lang)), lang).toEqual(want);
    }
  });

  it("cek singkat tiap bagian: soal yang sama, urutan sama, di kedua bahasa", () => {
    const checks = checkRecords(fromDb.questions);
    expect(Object.keys(checks)).toEqual(Object.keys(PART_CHECKS));
    for (const lang of LANGS) {
      for (const [part, items] of Object.entries(PART_CHECKS)) {
        const got = checks[part as keyof typeof checks]!.map((r) => itemOf(r, lang));
        expect(got, `${lang} ${part}`).toEqual(localizeItems(items!, KUIS_DICT[lang].items, lang));
      }
    }
  });

  it("daftar modul: nomor, bagian, tautan, dan modul berikutnya sama", () => {
    expect(buildCatalog(fromDb.layout)).toEqual(DEFAULT_CATALOG);
  });

  it("baris seed memenuhi batasan basis data", () => {
    // Batasan SQL yang tidak terlihat dari bentuk data: posisi unik per
    // bagian, slot unik per (bagian, peran), dan aturan soal terbit.
    expect(new Set(parts.map((p) => p.position)).size).toBe(parts.length);
    expect(new Set(modules.map((m) => `${m.part_id}/${m.position}`)).size).toBe(modules.length);
    const slots = rows.filter((r) => r.question.role !== "bank").map((r) => `${r.question.part_id}/${r.question.role}/${r.question.slot}`);
    expect(new Set(slots).size).toBe(slots.length);
    for (const r of KONTEN_CADANGAN.questions) expect(publishIssues(r), r.id).toEqual([]);
    for (const r of rows) {
      expect(r.options.map((o) => o.position)).toEqual([0, 1, 2, 3]);
      expect(r.question.module_key).toBe(KONTEN_CADANGAN.questions.find((q) => q.id === r.question.id)!.moduleKey);
    }
  });

  it("teks soal disimpan dengan penanda, bukan angka jadi", () => {
    const dam02 = rows.find((r) => r.question.id === "C-DAM-02")!.question;
    expect(dam02.stem_id).toContain("{pm25PerHair}");
    expect(dam02.core_en).toContain("{pm25Um}");
    expect(dam02.core_id).toContain("{pm10Um}");
  });
});
