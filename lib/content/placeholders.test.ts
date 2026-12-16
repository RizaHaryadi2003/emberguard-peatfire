import { describe, expect, it } from "vitest";
import { MAIN_QUIZ, PART_CHECKS, localizeItems } from "@/config/kuis";
import { KUIS_DICT } from "@/config/i18n/kuis";
import { formatterFor } from "@/lib/i18n/format";
import { LANGS } from "@/lib/i18n/locales";
import { PM10_UM, PM25_PER_HAIR, PM25_UM } from "@/lib/model/haze";
import { PLACEHOLDERS, fillPlaceholders, hasPlaceholders, unknownPlaceholders } from "./placeholders";
import { recordsFromConfig } from "./quizRecords";

describe("penanda angka model di teks soal", () => {
  it("angkanya sama dengan konstanta model, diformat menurut bahasa", () => {
    expect(fillPlaceholders("{pm25PerHair}", "id")).toBe(formatterFor("id").number(PM25_PER_HAIR));
    expect(fillPlaceholders("{pm25Um}", "id")).toBe("2,5");
    expect(fillPlaceholders("{pm25Um}", "en")).toBe("2.5");
    expect(fillPlaceholders("{pm10Um}", "en")).toBe(formatterFor("en").number(PM10_UM));
  });

  it("C-DAM-02 tampil persis seperti sebelum memakai penanda", () => {
    const id = formatterFor("id");
    const item = PART_CHECKS.dampak!.find((i) => i.id === "C-DAM-02")!;
    expect(item.stem).toBe(
      `Butir asap PM2.5 sangat kecil: ${id.number(PM25_PER_HAIR)} butir berjajar baru selebar sehelai rambut. Mengapa justru butir sekecil ini yang paling berisiko bagi kesehatan?`,
    );
    expect(item.core).toContain(`lebarnya ${id.number(PM25_UM, { decimals: 1 })} mikrometer`);
    expect(item.core).toContain(`di bawah ${id.number(PM10_UM)} mikrometer`);
    const en = formatterFor("en");
    const enItem = localizeItems([item], KUIS_DICT.en.items, "en")[0];
    expect(enItem.stem).toContain(`tiny: ${en.number(PM25_PER_HAIR)} of them`);
    expect(enItem.core).toContain(`particles ${en.number(PM25_UM, { decimals: 1 })} micrometers`);
  });

  it("tidak ada penanda yang tersisa di soal yang tampil", () => {
    for (const lang of LANGS) {
      const items = [...MAIN_QUIZ, ...Object.values(PART_CHECKS).flat()];
      expect(JSON.stringify(localizeItems(items, KUIS_DICT[lang].items, lang))).not.toMatch(/\{[A-Za-z0-9]+\}/);
    }
  });

  it("semua penanda di 22 soal dikenal; penanda asing terdeteksi", () => {
    expect(unknownPlaceholders(JSON.stringify(recordsFromConfig()))).toEqual([]);
    expect(unknownPlaceholders("a {pm25PerHair} b {xyz}")).toEqual(["xyz"]);
    expect(fillPlaceholders("{xyz}", "id")).toBe("{xyz}");
    expect(hasPlaceholders("a {pm25PerHair}")).toBe(true);
    expect(hasPlaceholders("tanpa penanda {}")).toBe(false);
    expect(Object.keys(PLACEHOLDERS).sort()).toEqual(["pm10Um", "pm25PerHair", "pm25Um"]);
  });
});
