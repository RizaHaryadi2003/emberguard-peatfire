import { describe, expect, it } from "vitest";
import { MAIN_QUIZ, PART_CHECKS, localizeItems } from "@/config/kuis";
import { kuis as EN_KUIS } from "@/config/i18n/en/kuis";
import { checkRecords, itemOf, mainRecords, recordsFromConfig } from "./quizRecords";

describe("soal kuis sebagai data", () => {
  const records = recordsFromConfig();

  it("22 soal dari config: 10 utama (2 per bagian) dan 12 cek, semuanya terbit", () => {
    expect(records).toHaveLength(22);
    expect(records.filter((r) => r.role === "utama")).toHaveLength(10);
    expect(records.filter((r) => r.role === "cek")).toHaveLength(12);
    expect(records.every((r) => r.status === "terbit")).toBe(true);
  });

  it("kuis utama dari data sama persis dengan kuis sekarang, di kedua bahasa", () => {
    expect(mainRecords(records).map((r) => itemOf(r, "id"))).toEqual(MAIN_QUIZ);
    expect(mainRecords(records).map((r) => itemOf(r, "en"))).toEqual(localizeItems(MAIN_QUIZ, EN_KUIS.items, "en"));
  });

  it("cek per bagian dari data sama persis dengan cek sekarang", () => {
    const checks = checkRecords(records);
    expect(Object.keys(checks)).toEqual(Object.keys(PART_CHECKS));
    for (const [part, items] of Object.entries(PART_CHECKS)) {
      expect(checks[part as keyof typeof checks]!.map((r) => itemOf(r, "id"))).toEqual(items);
      expect(checks[part as keyof typeof checks]!.map((r) => itemOf(r, "en"))).toEqual(localizeItems(items!, EN_KUIS.items, "en"));
    }
  });

  it("hanya soal terbit yang dipakai", () => {
    const draft = records.map((r) => (r.id === "U-01" ? { ...r, status: "draf" as const } : r));
    expect(mainRecords(draft).map((r) => r.id)).not.toContain("U-01");
  });
});
