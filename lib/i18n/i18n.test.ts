import { describe, expect, it } from "vitest";
import { formatterFor, NBSP } from "./format";
import { DEFAULT_LANG, LANGS, LOCALES, isLang, localizePath, splitPath } from "./locales";

const id = formatterFor("id");
const en = formatterFor("en");

describe("pemformat angka dan satuan", () => {
  it("2.311,8 ha (id) menjadi 2,311.8 ha (en)", () => {
    expect(id.unit(2311.8, "ha", { decimals: 1 })).toBe(`2.311,8${NBSP}ha`);
    expect(en.unit(2311.8, "ha", { decimals: 1 })).toBe(`2,311.8${NBSP}ha`);
  });

  it("38.310,86 ha dengan dua angka di belakang koma", () => {
    expect(id.number(38310.86, { decimals: 2 })).toBe("38.310,86");
    expect(en.number(38310.86, { decimals: 2 })).toBe("38,310.86");
  });

  it("fixed menjaga jumlah angka di belakang koma", () => {
    expect(id.number(4, { decimals: 1, fixed: true })).toBe("4,0");
    expect(en.number(4, { decimals: 1, fixed: true })).toBe("4.0");
    expect(id.number(4, { decimals: 1 })).toBe("4");
  });

  it("tanda + untuk selisih, tanpa tanda untuk nol", () => {
    expect(en.number(12, { sign: true })).toBe("+12");
    expect(id.number(-3.5, { decimals: 1, sign: true })).toBe("-3,5");
    expect(en.number(0, { sign: true })).toBe("0");
  });

  it("tahun tanpa pemisah ribuan", () => {
    expect(id.number(2026, { grouping: false })).toBe("2026");
    expect(en.number(2026, { grouping: false })).toBe("2026");
  });

  it("persen", () => {
    expect(id.percent(0.425, { decimals: 1 })).toMatch(/^42,5\s?%$/);
    expect(en.percent(0.425, { decimals: 1 })).toBe("42.5%");
  });
});

describe("bentuk jamak lewat Intl.PluralRules", () => {
  const slots = { one: "slot", other: "slots" };
  it("Inggris: satu = one, selain itu = other (termasuk 0 dan 1,5)", () => {
    expect(en.plural(1, slots)).toBe("slot");
    expect(en.plural(0, slots)).toBe("slots");
    expect(en.plural(2, slots)).toBe("slots");
    expect(en.plural(1.5, slots)).toBe("slots");
    expect(en.count(1, { one: "day", other: "days" })).toBe("1 day");
    expect(en.count(3, { one: "day", other: "days" })).toBe("3 days");
  });

  it("Indonesia: tidak ada bentuk jamak, selalu other", () => {
    expect(id.plural(1, { other: "hari" })).toBe("hari");
    expect(id.plural(5, { one: "tidak dipakai", other: "hari" })).toBe("hari");
    expect(id.count(1200, { other: "orang" })).toBe("1.200 orang");
  });
});

describe("tanggal dan bulan (UTC, sama di server dan peramban)", () => {
  it("hari dan bulan", () => {
    expect(id.date({ year: 2026, month: 9, day: 1 }, "day-month")).toBe("1 September");
    expect(en.date({ year: 2026, month: 9, day: 1 }, "day-month")).toBe("September 1");
  });

  it("tanggal lengkap", () => {
    expect(id.date({ year: 2026, month: 8, day: 27 })).toBe("27 Agustus 2026");
    expect(en.date({ year: 2026, month: 8, day: 27 })).toBe("August 27, 2026");
  });

  it("nama bulan singkat untuk sumbu grafik: sama dengan singkatan lama (Mei, Agu, Okt, Des)", () => {
    const months = (f: typeof id) => Array.from({ length: 12 }, (_, i) => f.month(i + 1, "short")).join(" ");
    expect(months(id)).toBe("Jan Feb Mar Apr Mei Jun Jul Agu Sep Okt Nov Des");
    expect(months(en)).toBe("Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec");
  });

  it("nama bulan", () => {
    expect(id.month(10)).toBe("Oktober");
    expect(en.month(10)).toBe("October");
    expect(en.month(10, "short")).toBe("Oct");
  });

  it("daftar", () => {
    expect(id.list(["kanal", "sumur", "sekat"])).toBe("kanal, sumur, dan sekat");
    expect(en.list(["canal", "well", "dam"])).toBe("canal, well, and dam");
  });
});

describe("alamat per bahasa", () => {
  it("bahasa utama tanpa awalan, bahasa lain berawalan", () => {
    expect(localizePath("/modul", "id")).toBe("/modul");
    expect(localizePath("/modul", "en")).toBe("/en/modul");
    expect(localizePath("/", "en")).toBe("/en");
    expect(localizePath("/", "id")).toBe("/");
  });

  it("aman dipanggil dua kali dan saat berganti bahasa", () => {
    expect(localizePath("/en/modul/kanal", "en")).toBe("/en/modul/kanal");
    expect(localizePath("/en/modul/kanal", "id")).toBe("/modul/kanal");
    expect(localizePath("/en", "id")).toBe("/");
  });

  it("kueri dan pecahan dipertahankan, alamat luar tidak diubah", () => {
    expect(localizePath("/modul#dampak", "en")).toBe("/en/modul#dampak");
    expect(localizePath("/simulasi?x=1", "en")).toBe("/en/simulasi?x=1");
    expect(localizePath("https://sipongi.menlhk.go.id", "en")).toBe("https://sipongi.menlhk.go.id");
    expect(localizePath("//cdn.example", "en")).toBe("//cdn.example");
  });

  it("splitPath mengenali awalan, termasuk awalan bahasa utama internal", () => {
    expect(splitPath("/en/kuis")).toEqual({ lang: "en", path: "/kuis" });
    expect(splitPath("/en")).toEqual({ lang: "en", path: "/" });
    expect(splitPath("/id/modul")).toEqual({ lang: "id", path: "/modul" });
    expect(splitPath("/modul")).toEqual({ lang: "id", path: "/modul" });
    // "/engkau" bukan awalan bahasa.
    expect(splitPath("/engkau")).toEqual({ lang: "id", path: "/engkau" });
  });

  it("daftar bahasa konsisten", () => {
    expect(DEFAULT_LANG).toBe("id");
    for (const l of LANGS) {
      expect(isLang(l)).toBe(true);
      expect(LOCALES[l].dir).toBe("ltr");
    }
    expect(isLang("fr")).toBe(false);
  });
});
