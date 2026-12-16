import { describe, expect, it } from "vitest";
import {
  DEFAULT_CATALOG,
  DEFAULT_LAYOUT,
  MODULE_PARTS,
  MODULE_REGISTRY,
  MODULES,
  PART_ORDER,
  buildCatalog,
  catalogLinkable,
  hrefOfKey,
  catalogModuleAt,
  catalogNext,
  catalogNextAvailable,
  moduleAt,
  nextAvailableModule,
  nextModule,
  normalizeLayout,
  type ModuleCatalog,
} from "@/config/modules-content";

describe("daftar modul", () => {
  it("memuat sedikitnya 12 modul, bernomor urut tanpa celah", () => {
    expect(MODULES.length).toBeGreaterThanOrEqual(12);
    MODULES.forEach((m, i) => expect(m.number).toBe(String(i + 1).padStart(2, "0")));
  });

  it("menomori bagian sesuai urutannya", () => {
    expect(MODULES[0].partNumber).toBe("01");
    expect(MODULES[MODULES.length - 1].partNumber).toBe(String(MODULE_PARTS.length).padStart(2, "0"));
  });

  it("setiap alamat modul unik dan berada di bawah /modul/", () => {
    const hrefs = MODULES.flatMap((m) => (m.href ? [m.href] : []));
    expect(new Set(hrefs).size).toBe(hrefs.length);
    for (const h of hrefs) expect(h.startsWith("/modul/")).toBe(true);
  });

  it("menemukan modul tersedia berikutnya, melompati yang belum dibuat", () => {
    expect(moduleAt("/modul/sekitarmu").number).toBe("01");
    expect(nextAvailableModule("/modul/sekitarmu")?.href).toBe("/modul/anatomi");
    expect(nextAvailableModule("/modul/kanal")?.href).toBe("/modul/musim-api");
    // Tujuan panah lanjut babak terakhir (NextModuleAdvance).
    expect(nextAvailableModule("/modul/anatomi")?.href).toBe("/modul/hutan-rawa");
    expect(nextAvailableModule("/modul/bara")?.href).toBe("/modul/karbon");
    // Sesudah Musim Api langsung Forensik Api, lalu Bara.
    expect(nextModule("/modul/musim-api")?.available).toBe(true);
    expect(nextAvailableModule("/modul/musim-api")?.href).toBe("/modul/forensik-api");
    expect(nextAvailableModule("/modul/forensik-api")?.href).toBe("/modul/bara");
  });

  it("menolak alamat yang tidak terdaftar", () => {
    expect(() => moduleAt("/modul/tidak-ada")).toThrow();
  });
});

describe("susunan modul dari panel admin", () => {
  const keys = (c: ModuleCatalog) => c.listed.map((m) => m.key);

  it("susunan bawaan sama persis dengan daftar modul sebelum ada panel", () => {
    expect(MODULE_REGISTRY).toHaveLength(13);
    expect(DEFAULT_CATALOG.listed.map((m) => [m.number, m.href, m.partNumber])).toEqual(
      MODULE_REGISTRY.map((r, i) => [String(i + 1).padStart(2, "0"), r.href, String(PART_ORDER.indexOf(r.part) + 1).padStart(2, "0")]),
    );
  });

  it("modul tersembunyi tidak tercantum dan tidak bernomor, tetapi halamannya tetap dikenal", () => {
    const c = buildCatalog({ ...DEFAULT_LAYOUT, modules: DEFAULT_LAYOUT.modules.map((m) => (m.key === "anatomi" ? { ...m, visible: false } : m)) });
    expect(keys(c)).not.toContain("anatomi");
    expect(c.listed).toHaveLength(12);
    expect(c.listed[1]).toMatchObject({ key: "hutan-rawa", number: "02" });
    expect(catalogModuleAt(c, "/modul/anatomi")).toMatchObject({ listed: false, number: "" });
    // Modul berikutnya melewati yang tersembunyi, juga dari halaman yang tersembunyi.
    expect(catalogNextAvailable(c, "/modul/sekitarmu")?.key).toBe("hutan-rawa");
    expect(catalogNextAvailable(c, "/modul/anatomi")?.key).toBe("hutan-rawa");
  });

  it("'Segera hadir' tetap bernomor, tanpa tautan, dan dilewati tombol modul berikutnya", () => {
    const c = buildCatalog({ ...DEFAULT_LAYOUT, modules: DEFAULT_LAYOUT.modules.map((m) => (m.key === "kanal" ? { ...m, comingSoon: true } : m)) });
    const kanal = catalogModuleAt(c, "/modul/kanal");
    expect(kanal).toMatchObject({ number: "04", href: null, available: false, listed: true });
    expect(catalogNext(c, "/modul/hutan-rawa")?.key).toBe("kanal");
    expect(catalogNextAvailable(c, "/modul/hutan-rawa")?.key).toBe("musim-api");
  });

  it("bagian tersembunyi menyembunyikan modulnya dan menggeser nomor bagian", () => {
    const c = buildCatalog({ ...DEFAULT_LAYOUT, parts: DEFAULT_LAYOUT.parts.map((p) => (p.id === "kering" ? { ...p, visible: false } : p)) });
    expect(c.parts.map((p) => p.id)).toEqual(["gambut", "api", "dampak", "mencegah"]);
    expect(keys(c)).not.toContain("kanal");
    expect(catalogModuleAt(c, "/modul/bara").partNumber).toBe("02");
  });

  it("urutan dan bagian mengikuti susunan", () => {
    const modules = [...DEFAULT_LAYOUT.modules];
    const [bara] = modules.splice(6, 1);
    modules.unshift({ ...bara, part: "gambut" });
    const c = buildCatalog({ ...DEFAULT_LAYOUT, modules });
    expect(keys(c).slice(0, 2)).toEqual(["bara", "sekitarmu"]);
    expect(catalogModuleAt(c, "/modul/bara")).toMatchObject({ number: "01", partId: "gambut" });
  });

  it("selaras dengan kode: kunci asing dan ganda diabaikan, modul kode yang hilang ditaruh di akhir bagiannya", () => {
    const layout = normalizeLayout({
      parts: [{ id: "api", visible: true }, { id: "api", visible: false }, { id: "asing" as never, visible: true }],
      modules: [
        { key: "asing" as never, part: "api", visible: true, comingSoon: false },
        { key: "bara", part: "api", visible: true, comingSoon: false },
        { key: "bara", part: "gambut", visible: true, comingSoon: false },
      ],
    });
    expect(layout.parts.map((p) => p.id)).toEqual(["api", "gambut", "kering", "dampak", "mencegah"]);
    expect(layout.modules).toHaveLength(13);
    expect(layout.modules.filter((m) => m.part === "api").map((m) => m.key)).toEqual(["bara", "forensik-api"]);
  });
});

describe("tautan Pelajari lagi", () => {
  it("hanya ke modul yang tercantum dan tersedia", () => {
    const c = buildCatalog({
      ...DEFAULT_LAYOUT,
      modules: DEFAULT_LAYOUT.modules.map((m) => (m.key === "kanal" ? { ...m, visible: false } : m.key === "bara" ? { ...m, comingSoon: true } : m)),
    });
    expect(catalogLinkable(c, hrefOfKey("kanal"))).toBe(false);
    expect(catalogLinkable(c, hrefOfKey("bara"))).toBe(false);
    expect(catalogLinkable(c, hrefOfKey("anatomi"))).toBe(true);
    expect(MODULE_REGISTRY.every((m) => catalogLinkable(DEFAULT_CATALOG, hrefOfKey(m.key)))).toBe(true);
  });
});
