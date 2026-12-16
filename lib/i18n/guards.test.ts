// Penjaga terjemahan: dijalankan bersama uji lain (npm test).
//   1. Kamus semua bahasa berbentuk sama persis dengan kamus Indonesia.
//   2. Tidak ada tautan internal yang bisa melompat bahasa tanpa sengaja.
//   3. "Ratchet" teks tertulis langsung: jumlah teks tampilan yang masih
//      tertulis di komponen/lib (bukan di kamus) hanya boleh turun.

import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";
import { DICTS } from "@/config/i18n";
import { SEKITARMU_DICT } from "@/config/i18n/modul/sekitarmu";
import { ANATOMI_DICT } from "@/config/i18n/modul/anatomi";
import { HUTAN_DICT } from "@/config/i18n/modul/hutan-rawa";
import { KANAL_DICT } from "@/config/i18n/modul/kanal";
import { MUSIM_DICT } from "@/config/i18n/modul/musim-api";
import { SEKITARMU_GUIDE_RULES } from "@/config/modul/sekitarmu";
import { ANATOMI_GUIDE_RULES } from "@/config/modul/anatomi";
import { HUTAN_GUIDE_RULES } from "@/config/modul/hutan-rawa";
import { KANAL_GUIDE_RULES } from "@/config/modul/kanal";
import { MUSIM_GUIDE_RULES } from "@/config/modul/musim-api";
import { FORENSIK_DICT } from "@/config/i18n/modul/forensik-api";
import { FORENSIK_GUIDE_RULES } from "@/config/modul/forensik-api";
import { BARA_DICT } from "@/config/i18n/modul/bara";
import { BARA_GUIDE_RULES } from "@/config/modul/bara";
import { KUIS_DICT } from "@/config/i18n/kuis";
import { MAIN_QUIZ_KEYS, PART_CHECK_KEYS, buildItems } from "@/config/kuis";
import { SIM_DICT } from "@/config/i18n/simulasi";
import { PENGANTAR_DICT } from "@/config/i18n/pengantar";
import { PANDUAN_DICT } from "@/config/i18n/panduan";
import { MODULES } from "@/config/modules-content";
import { SUKSESI_DICT } from "@/config/i18n/modul/suksesi-gagal";
import { SUKSESI_GUIDE_RULES } from "@/config/modul/suksesi-gagal";
import { KABUT_DICT } from "@/config/i18n/modul/kabut-asap";
import { KABUT_GUIDE_RULES } from "@/config/modul/kabut-asap";
import { KARBON_DICT } from "@/config/i18n/modul/karbon";
import { KARBON_GUIDE_RULES } from "@/config/modul/karbon";
import { MEMBASAHI_DICT } from "@/config/i18n/modul/membasahi-kembali";
import { MEMBASAHI_GUIDE_RULES } from "@/config/modul/membasahi-kembali";
import { TANPA_API_DICT } from "@/config/i18n/modul/tanpa-api";
import { TANPA_API_GUIDE_RULES } from "@/config/modul/tanpa-api";
import { TANAH_BERASAP_DICT } from "@/config/i18n/modul/tanah-berasap";
import { TANAH_BERASAP_GUIDE_RULES } from "@/config/modul/tanah-berasap";
import { LANGS } from "./locales";

const ROOT = join(__dirname, "..", "..");

function files(dir: string, exts = [".ts", ".tsx"]): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) return files(p, exts);
    return exts.some((e) => p.endsWith(e)) && !/\.test\.tsx?$/.test(p) ? [p] : [];
  });
}

/** Kerangka kamus: kunci bertingkat beserta jenis nilainya (teks, fungsi + jumlah argumen, larik). */
function shape(value: unknown, path = ""): string[] {
  if (typeof value === "function") return [`${path}: fungsi(${value.length})`];
  if (Array.isArray(value)) return [`${path}: larik[${value.length}]`, ...value.flatMap((v, i) => shape(v, `${path}[${i}]`))];
  if (value && typeof value === "object")
    return Object.keys(value)
      .sort()
      .flatMap((k) => shape((value as Record<string, unknown>)[k], path ? `${path}.${k}` : k));
  return [`${path}: ${typeof value}`];
}

describe("kamus per bahasa", () => {
  it("semua bahasa punya kunci dan jenis nilai yang sama dengan bahasa Indonesia", () => {
    const source = shape(DICTS.id);
    for (const lang of LANGS) expect(shape(DICTS[lang]), `kamus ${lang}`).toEqual(source);
  });

  it("tidak ada teks kosong", () => {
    for (const lang of LANGS) {
      const empty = shape(DICTS[lang]).length && JSON.stringify(DICTS[lang]).match(/:""/g);
      expect(empty, `kamus ${lang}`).toBeNull();
    }
  });
});

// Kamus per modul (config/i18n/modul/<nama>.ts) tidak masuk DICTS, jadi
// diperiksa tersendiri: bentuk sama, tanpa teks kosong, dan jumlah teks
// tuntunan sama dengan jumlah aturannya (config/modul/<nama>.ts).
const MODULE_DICTS = [
  { name: "sekitarmu", pair: SEKITARMU_DICT, rules: SEKITARMU_GUIDE_RULES },
  { name: "anatomi", pair: ANATOMI_DICT, rules: ANATOMI_GUIDE_RULES },
  { name: "hutan-rawa", pair: HUTAN_DICT, rules: HUTAN_GUIDE_RULES },
  { name: "kanal", pair: KANAL_DICT, rules: KANAL_GUIDE_RULES },
  { name: "musim-api", pair: MUSIM_DICT, rules: MUSIM_GUIDE_RULES },
  { name: "forensik-api", pair: FORENSIK_DICT, rules: FORENSIK_GUIDE_RULES },
  { name: "bara", pair: BARA_DICT, rules: BARA_GUIDE_RULES },
  { name: "karbon", pair: KARBON_DICT, rules: KARBON_GUIDE_RULES },
  { name: "kabut-asap", pair: KABUT_DICT, rules: KABUT_GUIDE_RULES },
  { name: "suksesi-gagal", pair: SUKSESI_DICT, rules: SUKSESI_GUIDE_RULES },
  { name: "membasahi-kembali", pair: MEMBASAHI_DICT, rules: MEMBASAHI_GUIDE_RULES },
  { name: "tanpa-api", pair: TANPA_API_DICT, rules: TANPA_API_GUIDE_RULES },
  { name: "tanah-berasap", pair: TANAH_BERASAP_DICT, rules: TANAH_BERASAP_GUIDE_RULES },
] as const;

describe("kamus per modul", () => {
  for (const { name, pair, rules } of MODULE_DICTS) {
    it(`${name}: semua bahasa sebentuk dengan bahasa Indonesia, tanpa teks kosong`, () => {
      for (const lang of LANGS) {
        expect(shape(pair[lang]), `${name} ${lang}`).toEqual(shape(pair.id));
        expect(JSON.stringify(pair[lang]).match(/:""/g), `${name} ${lang}`).toBeNull();
      }
    });
    it(`${name}: teks tuntunan tiap bahasa sebanyak aturannya`, () => {
      for (const lang of LANGS) expect(pair[lang].guide.map((g) => g.length), `${name} ${lang}`).toEqual(rules.map((r) => r.length));
    });
  }
});

// Kuis: teks per bahasa harus sebentuk, dan pembahasan khusus (`note`) ada
// tepat pada pilihan pengecoh, tidak pada kunci jawaban, di setiap bahasa.
describe("kamus Kuis", () => {
  const keys = [...MAIN_QUIZ_KEYS, ...Object.values(PART_CHECK_KEYS).flat()];
  it("semua bahasa sebentuk dengan bahasa Indonesia, tanpa teks kosong", () => {
    for (const lang of LANGS) {
      expect(shape(KUIS_DICT[lang]), `kuis ${lang}`).toEqual(shape(KUIS_DICT.id));
      expect(JSON.stringify(KUIS_DICT[lang]).match(/:""/g), `kuis ${lang}`).toBeNull();
    }
  });
  it("setiap soal punya teks, dan pembahasan khusus hanya pada pengecoh", () => {
    for (const lang of LANGS) {
      expect(Object.keys(KUIS_DICT[lang].items).sort(), lang).toEqual(keys.map((k) => k.id).sort());
      for (const item of buildItems(keys, KUIS_DICT[lang].items)) {
        item.options.forEach((o, i) => {
          if (i === item.answer) expect(o.note, `${lang} ${item.id} kunci ${i}`).toBeUndefined();
          else expect(o.note?.trim(), `${lang} ${item.id} pilihan ${i}`).toBeTruthy();
        });
      }
    }
  });
});

// Simulasi tidak punya tuntunan, jadi hanya bentuk dan teks kosongnya yang diperiksa.
describe("kamus Simulasi", () => {
  it("semua bahasa sebentuk dengan bahasa Indonesia, tanpa teks kosong", () => {
    for (const lang of LANGS) {
      expect(shape(SIM_DICT[lang]), `simulasi ${lang}`).toEqual(shape(SIM_DICT.id));
      expect(JSON.stringify(SIM_DICT[lang]).match(/:""/g), `simulasi ${lang}`).toBeNull();
    }
  });
});

// Pengantar dan penutup "Di lingkunganmu": setiap modul yang sudah dibangun
// wajib punya keduanya, dan semua bahasa sebentuk dengan bahasa Indonesia.
describe("kamus Pengantar dan penutup modul", () => {
  it("semua bahasa sebentuk dengan bahasa Indonesia, tanpa teks kosong", () => {
    for (const lang of LANGS) {
      expect(shape(PENGANTAR_DICT[lang]), `pengantar ${lang}`).toEqual(shape(PENGANTAR_DICT.id));
      expect(JSON.stringify(PENGANTAR_DICT[lang]).match(/:""/g), `pengantar ${lang}`).toBeNull();
    }
  });
  it("setiap modul yang tersedia punya pengantar dan penutup", () => {
    const built = MODULES.filter((m) => m.href).map((m) => m.href as string);
    expect(Object.keys(PENGANTAR_DICT.id.modules).sort()).toEqual([...built].sort());
  });
});

describe("kamus Panduan", () => {
  it("semua bahasa sebentuk dengan bahasa Indonesia, tanpa teks kosong", () => {
    for (const lang of LANGS) {
      expect(shape(PANDUAN_DICT[lang]), `panduan ${lang}`).toEqual(shape(PANDUAN_DICT.id));
      expect(JSON.stringify(PANDUAN_DICT[lang]).match(/:""/g), `panduan ${lang}`).toBeNull();
    }
  });
});

describe("tautan internal tidak melompat bahasa", () => {
  // Panel admin (/admin) sengaja di luar sistem bahasa: hanya Bahasa Indonesia,
  // tidak ditulis ulang oleh proxy (lihat lib/proxy.test.ts). Tautannya ke
  // /admin/... memang tanpa awalan bahasa, jadi tidak diperiksa di sini.
  const isPanel = (p: string) => p.startsWith(join("app", "admin")) || p.startsWith(join("components", "admin"));
  const sources = [...files(join(ROOT, "components")), ...files(join(ROOT, "app"))]
    .map((p) => ({ p: relative(ROOT, p), s: readFileSync(p, "utf8") }))
    .filter(({ p }) => !isPanel(p));

  it("next/link hanya diimpor oleh pembungkusnya (components/i18n/LocaleLink.tsx)", () => {
    const offenders = sources
      .filter(({ p, s }) => p !== join("components", "i18n", "LocaleLink.tsx") && /from ["']next\/link["']/.test(s))
      .map(({ p }) => p);
    expect(offenders).toEqual([]);
  });

  it("tanpa <a href=\"/...\"> mentah dan tanpa router.push/replace yang tidak diberi awalan bahasa", () => {
    const offenders = sources.flatMap(({ p, s }) => {
      const bad: string[] = [];
      if (/<a\b[^>]*\shref=["{`]+\//.test(s)) bad.push(`${p}: <a href="/...">`);
      for (const m of s.matchAll(/router\.(push|replace|prefetch)\(([^)]*)\)/g))
        if (!/localize/.test(m[2])) bad.push(`${p}: ${m[0]}`);
      for (const m of s.matchAll(/location\.(assign|replace)\(([^)]*)\)|location\.href\s*=(?!=)/g))
        if (!/localize/.test(m[0])) bad.push(`${p}: ${m[0]}`);
      return bad;
    });
    expect(offenders).toEqual([]);
  });
});

// --- Ratchet teks tertulis langsung ---------------------------------------
//
// Menghitung teks tampilan yang masih tertulis di kode komponen dan lib:
// teks di antara tag JSX, atribut aria-label/title/alt/placeholder/label
// berupa teks, dan literal kalimat (dua kata atau lebih) di luar className.
// Komentar, pesan galat pengembang, dan impor tidak dihitung.
//
// Bila angkanya turun, turunkan BASELINE ke angka baru (uji gagal dengan
// pesan yang menyebutkan angkanya). Bila naik, pindahkan teks baru ke kamus.
// Sasaran akhir Tahap 3 tercapai: 0. Teks baru di komponen langsung menggagalkan uji.
const BASELINE = 0;

function stripComments(s: string): string {
  return s
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/\{\s*\/\*[\s\S]*?\*\/\s*\}/g, "")
    .replace(/(^|[^:"'`])\/\/.*$/gm, "$1");
}

/** Kata Indonesia/Inggris biasa: huruf, boleh diakhiri tanda baca. */
const WORD = /^[A-Za-zÀ-ÿ][a-zà-ÿ]*[.,:;!?…]*$/;
const isSentence = (t: string) => {
  const words = t.trim().split(/\s+/);
  return words.length >= 2 && words.every((w) => WORD.test(w) || /^[\d.,%–—·()-]+$/.test(w)) && words.some((w) => /[a-z]{3}/.test(w));
};

/** Literal kalimat yang sebenarnya kode: arahan modul dan posisi ScrollTrigger GSAP ("top 85%"). */
const NOT_TEXT = /^(use (client|server)|(top|bottom|center|left|right)\b.*)$/;

/** Isi di antara > dan < yang berupa teks, bukan potongan kode (perbandingan, akses properti, operator). */
function looksLikeText(t: string): boolean {
  const v = t.trim();
  if (!/[A-Za-zÀ-ÿ]{2}/.test(v)) return false;
  if (/[=(){}/*&|;`$]|\w\.\w|^[:,?]|\s\?\s/.test(v)) return false;
  // Satu kata camelCase (innerWidth) adalah kode.
  if (!/\s/.test(v) && /[a-z][A-Z]/.test(v)) return false;
  return true;
}

/**
 * Potongan yang tertangkap pola di atas tetapi bukan teks untuk diterjemahkan:
 * - satuan ukur, sendiri atau bersama angka ("cm", "0 cm");
 * - kode shader GLSL ("#include <common>");
 * - potongan objek di antara dua literal (", tone:", ", width:");
 * - daftar properti CSS ("transform, opacity") dan nilai rel tautan;
 * - nama tempat, yang ditulis sama di kedua bahasa.
 */
const UNIT = /^[\d.,\s]*(cm|mm|m|km|km²|ha|kg|g|°C|%)$/;
const CSS_PROPS = new Set(["transform", "opacity", "filter", "clip-path", "background-color", "color", "width", "height", "top", "left"]);
const REL = /^(noopener|noreferrer|nofollow)(\s+(noopener|noreferrer|nofollow))*$/;
const PLACE_NAMES = new Set(["Pontianak", "Kalimantan Barat", "Kubu Raya", "Kapuas"]);

export function isNotText(raw: string): boolean {
  const t = raw.trim();
  if (UNIT.test(t) || REL.test(t) || PLACE_NAMES.has(t)) return true;
  if (t.includes("#include")) return true;
  if (/^[,\s]*[A-Za-z]\w*:$/.test(t)) return true;
  const parts = t.split(/\s*,\s*/);
  return parts.length > 1 && parts.every((x) => CSS_PROPS.has(x));
}

export function hardcodedTexts(): string[] {
  const dirs = [join(ROOT, "components"), join(ROOT, "lib")];
  const hits: string[] = [];
  for (const file of dirs.flatMap((d) => files(d))) {
    const rel = relative(ROOT, file);
    if (rel.startsWith(join("lib", "i18n"))) continue;
    const s = stripComments(readFileSync(file, "utf8"))
      .replace(/^import .*$/gm, "")
      .replace(/(throw new Error|console\.\w+)\([^)]*\)/g, "");
    const add = (t: string) => {
      if (!isNotText(t)) hits.push(`${rel}: ${t.trim().slice(0, 60)}`);
    };
    if (file.endsWith(".tsx")) {
      for (const m of s.matchAll(/>([^<>{}]*[A-Za-zÀ-ÿ]{2}[^<>{}]*)</g)) if (looksLikeText(m[1])) add(m[1]);
      // Teks yang menempel pada ungkapan JSX, mis. "Bagian {n}" atau "{n} modul".
      for (const m of s.matchAll(/(?<=[>}])([^<>{}\n]*[A-Za-zÀ-ÿ]{3}[^<>{}\n]*)(?=\{)|(?<=\})([^<>{}\n]*[A-Za-zÀ-ÿ]{3}[^<>{}\n]*)(?=<)/g)) {
        const t = m[1] ?? m[2];
        // Kata kunci JS (else, catch) dan atribut boolean JSX (castShadow) bukan teks.
        if (looksLikeText(t) && /^\s*[A-Za-zÀ-ÿ·–—]/.test(t) && !/^\s*(else|catch|finally|try|return|do)\b|[a-z][A-Z]/.test(t)) add(t);
      }
      for (const m of s.matchAll(/\s(aria-label|title|alt|placeholder|label)="([^"]*[A-Za-z]{2}[^"]*)"/g)) add(m[2]);
    }
    for (const m of s.matchAll(/(className\s*=\s*)?["`]([^"`\n${}]{3,})["`]/g)) {
      if (m[1] || /\b(className|class|cn)\(/.test(s.slice(Math.max(0, m.index! - 30), m.index))) continue;
      if (isSentence(m[2]) && !NOT_TEXT.test(m[2])) add(m[2]);
    }
  }
  return [...new Set(hits)];
}

describe("penyaring bukan-teks pada ratchet", () => {
  it("melewatkan satuan, kode shader, potongan objek, properti CSS, rel, dan nama tempat", () => {
    for (const t of ["cm", "0 cm", "#include", '", "#include', ", tone:", ", top:", "transform, opacity", "noopener noreferrer", "Pontianak"])
      expect(isNotText(t), t).toBe(true);
  });
  it("tetap menghitung kalimat dan label biasa", () => {
    for (const t of ["Tarik napas", "Lanjut", "Muka air tanah", "Kota Pontianak", "Pontianak terbakar", "cm per hari", "Top score:"])
      expect(isNotText(t), t).toBe(false);
  });
});

describe("ratchet teks tertulis langsung (komponen dan lib)", () => {
  it("jumlahnya tidak bertambah dan BASELINE selalu mengikuti hitungan terbaru", () => {
    const hits = hardcodedTexts();
    if (hits.length > BASELINE) {
      expect.fail(`Teks tertulis langsung bertambah: ${hits.length} > ${BASELINE}. Pindahkan ke kamus (config/i18n).\n` + hits.join("\n"));
    }
    expect(hits.length, `Hitungan turun ke ${hits.length}: turunkan BASELINE di lib/i18n/guards.test.ts`).toBe(BASELINE);
  });
});
