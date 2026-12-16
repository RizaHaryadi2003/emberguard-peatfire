import { describe, expect, it } from "vitest";
import { recordToRows } from "./rows";
import { recordsFromConfig } from "./quizRecords";
import { filterRows, parseFilter, readiness, sortRows, type QuestionListRow } from "./questionList";

const rows: QuestionListRow[] = recordsFromConfig().map((r) => {
  const q = recordToRows(r).question;
  return { id: q.id, part_id: q.part_id, role: q.role, slot: q.slot, status: q.status, stem_id: q.stem_id, updated_at: "2026-12-16T13:00:00Z", updated_by: null };
});

describe("daftar soal panel", () => {
  it("urut bagian, lalu utama-cek-bank, lalu slot", () => {
    const ids = sortRows([...rows].reverse()).map((r) => r.id);
    expect(ids.slice(0, 5)).toEqual(["U-01", "U-02", "C-GAM-01", "C-GAM-02", "C-GAM-03"]);
    const bank = { ...rows[0], id: "B-GAM-01", role: "bank" as const, slot: null };
    expect(sortRows([bank, ...rows]).map((r) => r.id).indexOf("B-GAM-01")).toBe(5);
  });

  it("saringan dari alamat; nilai asing diabaikan", () => {
    expect(parseFilter({ bagian: "api", peran: "cek", status: "terbit" })).toEqual({ part: "api", role: "cek", status: "terbit" });
    expect(parseFilter({ bagian: "lain", peran: ["cek"], status: undefined })).toEqual({ part: undefined, role: undefined, status: undefined });
    expect(filterRows(rows, { part: "api", role: "cek" }).map((r) => r.id)).toEqual(["C-API-01", "C-API-02", "C-API-03"]);
    expect(filterRows(rows, {})).toHaveLength(22);
  });

  it("kesiapan: 10/10 dengan isi sekarang; cek Mencegah 0", () => {
    const r = readiness(rows);
    expect(r).toMatchObject({ mainTotal: 10, mainNeeded: 10, mainReady: true });
    expect(r.parts.find((p) => p.part === "mencegah")).toMatchObject({ main: 2, checks: 0, checksShown: 0 });
  });

  it("kesiapan: soal utama yang diarsipkan membuat kuis belum siap; cek lebih dari 3 hanya 3 yang tampil", () => {
    const archived = rows.map((r) => (r.id === "U-01" ? { ...r, status: "arsip" as const } : r));
    expect(readiness(archived)).toMatchObject({ mainTotal: 9, mainReady: false });
    const extra = { ...rows.find((r) => r.id === "C-API-01")!, id: "C-API-04", slot: 4 };
    expect(readiness([...rows, extra]).parts.find((p) => p.part === "api")).toMatchObject({ checks: 4, checksShown: 3 });
  });
});
