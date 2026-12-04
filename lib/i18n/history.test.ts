// Kembali/Maju sesudah bahasa diganti di tempat.
//
// Model riwayat peramban: tiap entri menyimpan alamat dan nilai [lang] yang
// dibawa pohon rute Next untuk entri itu. Ganti bahasa di tempat =
// replaceState: alamat entri berubah, tetapi pohon rute Next (dan nilai
// [lang]-nya) tetap yang lama. Aturan LocaleProvider (activeLang) harus
// selalu mengikuti alamat.

import { describe, expect, it } from "vitest";
import { activeLang, localizePath, splitPath, type Lang } from "./locales";

type Entry = { url: string; routeLang: Lang };

class History {
  entries: Entry[] = [];
  index = -1;
  push(url: string) {
    // Navigasi biasa: Next merender rute untuk alamat itu, [lang] sesuai alamat.
    this.entries = this.entries.slice(0, this.index + 1);
    this.entries.push({ url, routeLang: splitPath(url).lang });
    this.index++;
  }
  /** Ganti bahasa di tempat (LocaleProvider.setLang): pohon rute tidak berubah. */
  switchLang(next: Lang) {
    const e = this.entries[this.index];
    this.entries[this.index] = { url: localizePath(e.url, next), routeLang: e.routeLang };
  }
  back() {
    this.index = Math.max(0, this.index - 1);
  }
  forward() {
    this.index = Math.min(this.entries.length - 1, this.index + 1);
  }
  /** Bahasa yang ditampilkan untuk entri sekarang. */
  get shown(): { url: string; lang: Lang } {
    const e = this.entries[this.index];
    return { url: e.url, lang: activeLang(e.url, e.routeLang) };
  }
}

const prefixOf = (url: string) => splitPath(url).lang;

describe("Kembali/Maju sesudah ganti bahasa", () => {
  it("kasus yang dulu salah: /en/kuis menampilkan English, bukan Indonesia", () => {
    const h = new History();
    h.push("/modul");
    h.push("/kuis");
    h.switchLang("en"); // alamat /en/kuis, pohon rute masih [lang]=id
    h.push("/en/simulasi");
    h.back();
    expect(h.shown).toEqual({ url: "/en/kuis", lang: "en" });
    h.back();
    expect(h.shown).toEqual({ url: "/modul", lang: "id" });
    h.forward();
    expect(h.shown).toEqual({ url: "/en/kuis", lang: "en" });
    h.forward();
    expect(h.shown).toEqual({ url: "/en/simulasi", lang: "en" });
  });

  it("bolak-balik ganti bahasa beberapa kali: bahasa yang tampil selalu sama dengan awalan alamat", () => {
    const h = new History();
    const steps: (() => void)[] = [
      () => h.push("/"),
      () => h.switchLang("en"),
      () => h.push("/en/modul"),
      () => h.switchLang("id"),
      () => h.push("/modul/kanal"),
      () => h.switchLang("en"),
      () => h.back(),
      () => h.back(),
      () => h.forward(),
      () => h.switchLang("id"),
      () => h.forward(),
      () => h.back(),
      () => h.back(),
    ];
    for (const step of steps) {
      step();
      expect(h.shown.lang).toBe(prefixOf(h.shown.url));
    }
  });

  it("tanpa alamat (belum ada di peramban) memakai parameter rute", () => {
    expect(activeLang(null, "en")).toBe("en");
    expect(activeLang("", "id")).toBe("id");
    expect(activeLang("/en/kuis", "id")).toBe("en");
    expect(activeLang("/kuis", "en")).toBe("id");
  });
});
