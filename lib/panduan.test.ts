import { describe, expect, it } from "vitest";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { PANDUAN_DICT } from "@/config/i18n/panduan";
import { SITUATIONS, situationFromHash } from "@/config/panduan";
import { START_PATHS } from "@/config/start-paths";
import { HERO_HREFS } from "@/config/hero-content";
import { moduleAt } from "@/config/modules-content";
import { modules } from "@/config/i18n/id/modules";

describe("Panduan", () => {
  it("setiap keadaan di kamus muncul tepat sekali di daftar", () => {
    expect(SITUATIONS.map((s) => s.id).sort()).toEqual(Object.keys(PANDUAN_DICT.id.situations).sort());
  });
  it("setiap keadaan punya langkah, larangan, dan modul yang tersedia", () => {
    for (const s of SITUATIONS) {
      const t = PANDUAN_DICT.id.situations[s.id];
      expect(t.steps.length, s.id).toBeGreaterThanOrEqual(3);
      expect(t.avoid.length, s.id).toBeGreaterThanOrEqual(2);
      expect(moduleAt(s.moduleHref).available, s.id).toBe(true);
    }
  });
  it("penanda alamat membuka keadaan yang dimaksud, yang tidak dikenal membuka yang pertama", () => {
    expect(situationFromHash("#tanah-berasap").id).toBe("tanah-berasap");
    expect(situationFromHash("#tidak-ada").id).toBe(SITUATIONS[0].id);
    expect(situationFromHash("").id).toBe(SITUATIONS[0].id);
  });
  it("tautan mendesak di Beranda membuka keadaan api kecil", () => {
    const [path, hash] = HERO_HREFS.urgent.split("#");
    expect(path).toBe("/panduan");
    expect(situationFromHash(`#${hash}`).id).toBe("api-kecil");
    expect(SITUATIONS.some((s) => s.id === hash)).toBe(true);
  });
});

describe("Mulai dari mana?", () => {
  it("setiap pilihan di kamus punya tujuan yang halamannya ada", () => {
    expect(START_PATHS.map((p) => p.key).sort()).toEqual(Object.keys(modules.start.options).sort());
    for (const p of START_PATHS) expect(existsSync(join(__dirname, "..", "app", "[lang]", p.href, "page.tsx")), p.href).toBe(true);
  });
});
