import { describe, expect, it } from "vitest";
import { classifyDepth, LINE_PICK_CM, type InspectPart } from "@/config/modul/musim-api";
import { MUSIM_DICT } from "@/config/i18n/modul/musim-api";
import { LANGS } from "@/lib/i18n/locales";
import { NBSP } from "@/lib/i18n/format";

/** Judul dan isi kartu penjelasan, seperti yang dirangkai InspectCard. */
function inspectText(part: InspectPart, depthCm: number, lang: (typeof LANGS)[number] = "id") {
  const info = MUSIM_DICT[lang].inspect[part];
  return { title: info.title, body: typeof info.body === "function" ? info.body(depthCm) : info.body };
}
import { BURN_CM, HIGH_DANGER_CM } from "@/lib/model/fireSeason";
import { PEAT_THICKNESS } from "@/lib/model/peat";

describe("bagian bongkahan yang diklik", () => {
  it("di atas muka air = kering, di bawahnya = basah", () => {
    expect(classifyDepth(10, 25)).toBe("kering");
    expect(classifyDepth(30, 25)).toBe("basah");
  });

  it("garis ambang didahulukan dalam jangkauan klik", () => {
    expect(classifyDepth(HIGH_DANGER_CM + LINE_PICK_CM - 0.1, 80)).toBe("ambang40");
    expect(classifyDepth(BURN_CM - LINE_PICK_CM + 0.1, 0)).toBe("ambang60");
    expect(classifyDepth(HIGH_DANGER_CM + LINE_PICK_CM + 1, 0)).toBe("basah");
  });

  it("di bawah gambut = tanah mineral", () => {
    expect(classifyDepth(PEAT_THICKNESS * 100 + 1, 0)).toBe("mineral");
  });

  it("penjelasan gambut kering mengikuti tebalnya hari itu", () => {
    expect(inspectText("kering", 33).body).toContain(`33${NBSP}cm`);
    expect(inspectText("kering", 0).body).toContain("hampir tidak ada");
  });

  it("tidak ada kutipan penulis di teks layar", () => {
    for (const lang of LANGS)
      for (const part of ["kering", "basah", "ambang40", "ambang60", "mineral"] as const) {
        const { title, body } = inspectText(part, 50, lang);
        expect(`${title} ${body}`).not.toMatch(/dkk\.|et al\.|\(\d{4}\)|, \d{4}\)/);
      }
  });
});
