import { describe, expect, it } from "vitest";
import { readFileSync, writeFileSync } from "node:fs";
import { DEFAULT_LAYOUT } from "@/config/modules-content";
import { KONTEN_CADANGAN, kontenFromConfig, usableKonten } from "./konten";
import { layoutToRows, recordToRows, rowsToLayout, rowsToRecords, type Konten } from "./rows";

const FILE = "data/konten-cadangan.json";

describe("berkas cadangan", () => {
  // Memperbarui berkas dari config: UPDATE_CADANGAN=1 npx vitest run lib/content/konten.test.ts,
  // lalu jalankan uji sekali lagi (isi lama sudah termuat lewat import saat berkas ditulis).
  // Sesudah panel dipakai, berkas ini diperbarui dari basis data (node scripts/konten.mts tarik).
  if (process.env.UPDATE_CADANGAN) writeFileSync(FILE, JSON.stringify(kontenFromConfig(), null, 2) + "\n");

  it("isinya sama persis dengan config (22 soal dan susunan 13 modul)", () => {
    expect(JSON.parse(readFileSync(FILE, "utf8"))).toEqual(JSON.parse(JSON.stringify(kontenFromConfig())));
    expect(KONTEN_CADANGAN.questions).toHaveLength(22);
    expect(KONTEN_CADANGAN.layout).toEqual(DEFAULT_LAYOUT);
  });
});

describe("baris basis data", () => {
  const k = kontenFromConfig();

  it("soal → baris → soal kembali sama persis", () => {
    const rows = k.questions.map((r) => recordToRows(r));
    expect(rows.every((r) => r.options.length === 4)).toBe(true);
    const back = rowsToRecords(rows.map((r) => r.question), rows.flatMap((r) => r.options));
    expect(JSON.parse(JSON.stringify(back))).toEqual(JSON.parse(JSON.stringify(k.questions)));
  });

  it("susunan → baris → susunan kembali sama persis, walau urutan baris acak", () => {
    const { parts, modules } = layoutToRows(DEFAULT_LAYOUT);
    expect(modules.find((m) => m.key === "anatomi")).toMatchObject({ part_id: "gambut", position: 2 });
    expect(rowsToLayout([...parts].reverse(), [...modules].reverse())).toEqual(DEFAULT_LAYOUT);
  });

  it("soal yang pilihannya bukan empat dilewati", () => {
    const { question, options } = recordToRows(k.questions[0]);
    expect(rowsToRecords([question], options.slice(0, 3))).toEqual([]);
  });
});

describe("isi yang dipakai situs", () => {
  const k = kontenFromConfig();

  it("isi yang sah dipakai apa adanya", () => {
    const u = usableKonten(k);
    expect(u.fallback.quiz).toBe(false);
    expect(u.questions).toHaveLength(22);
  });

  it("kuis utama yang tidak lagi 10 soal memakai cadangan", () => {
    const broken: Konten = { ...k, questions: k.questions.filter((r) => r.id !== "U-03") };
    const u = usableKonten(broken);
    expect(u.fallback.quiz).toBe(true);
    expect(u.questions.map((r) => r.id)).toContain("U-03");
  });

  it("soal dengan penanda asing atau modul tak terdaftar tidak ditampilkan", () => {
    const c = k.questions.find((r) => r.id === "C-GAM-01")!;
    const bad = [
      { ...c, id: "C-GAM-09", slot: 9, text: { ...c.text, id: { ...c.text.id, stem: "Berapa {xyz}?" } } },
      { ...c, id: "C-GAM-08", slot: 8, moduleKey: "asing" as never },
    ];
    const u = usableKonten({ ...k, questions: [...k.questions, ...bad] });
    expect(u.questions.map((r) => r.id)).not.toContain("C-GAM-09");
    expect(u.questions.map((r) => r.id)).not.toContain("C-GAM-08");
    expect(u.fallback.quiz).toBe(false);
  });
});
