import { describe, expect, it } from "vitest";
import { recordToRows } from "./rows";
import { recordsFromConfig, type QuizRecord } from "./quizRecords";
import type { QuestionListRow } from "./questionList";
import { contentIssues, parseRecord, planSave } from "./savePlan";

const records = recordsFromConfig();
const listRow = (r: QuizRecord): QuestionListRow => {
  const q = recordToRows(r).question;
  return { id: q.id, part_id: q.part_id, role: q.role, slot: q.slot, status: q.status, stem_id: q.stem_id, updated_at: "", updated_by: null };
};
const all = records.map(listRow);
const u01 = records.find((r) => r.id === "U-01")!;
const bankNew: QuizRecord = { ...u01, id: "B-GAM-01", role: "bank", slot: null, status: "draf" };

describe("aturan simpan soal dari panel", () => {
  it("menyimpan soal yang ada tanpa perubahan: tidak ada masalah", () => {
    expect(planSave(all, u01, { isNew: false, replace: false })).toEqual({ issues: [], occupant: null });
  });

  it("kode baru yang sudah dipakai ditolak", () => {
    expect(planSave(all, { ...bankNew, id: "U-02" }, { isNew: true, replace: false }).issues.map((i) => i.field)).toContain("id");
  });

  it("soal utama tidak boleh diarsipkan atau dijadikan draf bila kuis utama jadi kurang dari 10", () => {
    for (const status of ["arsip", "draf"] as const) {
      expect(planSave(all, { ...u01, status }, { isNew: false, replace: false }).issues.map((i) => i.field)).toEqual(["status"]);
    }
  });

  it("slot terpakai ditolak; dengan 'pindahkan ke bank' soal ditukar dan kuis tetap 10", () => {
    const promoted: QuizRecord = { ...bankNew, role: "utama", slot: 1, status: "terbit" };
    const blocked = planSave([...all, listRow(bankNew)], promoted, { isNew: false, replace: false });
    expect(blocked.occupant).toBe("U-01");
    expect(blocked.issues.map((i) => i.field)).toEqual(["slot"]);
    expect(planSave([...all, listRow(bankNew)], promoted, { isNew: false, replace: true })).toEqual({ issues: [], occupant: "U-01" });
  });

  it("menukar dengan soal draf tetap ditolak, karena kuis utama jadi 9", () => {
    const promotedDraft: QuizRecord = { ...bankNew, role: "utama", slot: 1, status: "draf" };
    expect(planSave([...all, listRow(bankNew)], promotedDraft, { isNew: false, replace: true }).issues.map((i) => i.field)).toEqual(["status"]);
  });

  it("soal bank tidak pernah bentrok slot", () => {
    expect(planSave(all, bankNew, { isNew: true, replace: false })).toEqual({ issues: [], occupant: null });
  });

  it("draf boleh belum lengkap; terbit wajib lengkap dan penandanya dikenal", () => {
    const empty: QuizRecord = { ...bankNew, text: { ...bankNew.text, en: { ...bankNew.text.en, stem: "" } } };
    expect(contentIssues(empty)).toEqual([]);
    expect(contentIssues({ ...empty, status: "terbit" }).map((i) => i.field)).toEqual(["stem_en"]);
    const unknown: QuizRecord = { ...bankNew, status: "terbit", text: { ...bankNew.text, id: { ...bankNew.text.id, core: "Ada {xyz} dan {xyz}." } } };
    expect(contentIssues(unknown).map((i) => i.field)).toEqual(["placeholder"]);
    expect(contentIssues(unknown)[0].message).toContain("{xyz}");
  });
});

describe("pemeriksaan masukan dari peramban", () => {
  const known = { parts: ["gambut", "kering", "api", "dampak", "mencegah"], modules: ["sekitarmu", "anatomi", "bara"] };
  it("soal yang sah diterima", () => {
    expect(parseRecord(JSON.parse(JSON.stringify(u01)), known)).not.toBeNull();
  });
  it("bentuk salah ditolak", () => {
    const bad = [
      null,
      { ...u01, answer: 4 },
      { ...u01, role: "lain" },
      { ...u01, slot: 1.5 },
      { ...u01, moduleKey: "asing" },
      { ...u01, part: "asing" },
      { ...u01, status: "hapus" },
      { ...u01, text: { ...u01.text, en: { ...u01.text.en, options: u01.text.en.options.slice(0, 3) } } },
      { ...u01, text: { ...u01.text, id: { ...u01.text.id, stem: 5 } } },
    ];
    for (const b of bad) expect(parseRecord(b, known)).toBeNull();
  });
});
