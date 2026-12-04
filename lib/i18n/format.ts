// Pemformat tampilan per bahasa: angka, satuan, persen, bentuk jamak, dan
// tanggal, semuanya lewat Intl sesuai locale (lib/i18n/locales.ts).
//   id: 2.311,8 ha · 1 September 2026
//   en: 2,311.8 ha · September 1, 2026
//
// Hanya untuk teks yang DILIHAT pengguna. Angka untuk geometri, perhitungan,
// atau atribut SVG tetap memakai toFixed/Number biasa.
//
// Tanggal selalu diformat dalam zona UTC supaya hasil server (build) dan
// peramban sama persis (tanpa hydration mismatch).

import { LOCALES, type Lang } from "./locales";

/** Spasi tak terputus antara angka dan satuannya ("2.311,8 ha" tidak terpecah baris). */
export const NBSP = " ";

/** Bentuk kata menurut kategori jamak Intl; "other" wajib, sisanya bila bahasa memerlukannya. */
export type PluralForms = { other: string } & Partial<Record<Intl.LDMLPluralRule, string>>;

type NumberOptions = {
  /** Paling banyak sekian angka di belakang koma (bawaan 0). */
  decimals?: number;
  /** Selalu tampilkan tepat `decimals` angka di belakang koma (mis. 4,0). */
  fixed?: boolean;
  /** Tanda + untuk bilangan positif (selisih). */
  sign?: boolean;
  /** Tanpa pemisah ribuan (mis. tahun 2026). */
  grouping?: boolean;
};

type DateParts = { year: number; month: number; day?: number };
type DateStyle = "day-month" | "day-month-year" | "month-year" | "month";

export type Formatter = {
  readonly lang: Lang;
  /** Angka sesuai locale: number(2311.8, { decimals: 1 }) → "2.311,8" / "2,311.8". */
  number(value: number, options?: NumberOptions): string;
  /** Angka + satuan dengan spasi tak terputus: unit(2311.8, "ha", { decimals: 1 }). */
  unit(value: number, symbol: string, options?: NumberOptions): string;
  /** Persen dari pecahan: percent(0.42) → "42%" / "42%". */
  percent(ratio: number, options?: NumberOptions): string;
  /** Pilih bentuk kata menurut Intl.PluralRules: plural(2, { one: "slot", other: "slots" }) → "slots". */
  plural(count: number, forms: PluralForms): string;
  /** Angka + kata yang sudah disesuaikan jamaknya: count(2, { one: "day", other: "days" }) → "2 days". */
  count(count: number, forms: PluralForms, options?: NumberOptions): string;
  /** Tanggal dari bagian-bagiannya (bulan 1–12), zona UTC. */
  date(parts: DateParts, style?: DateStyle): string;
  /** Nama bulan (1–12). */
  month(month: number, style?: "long" | "short"): string;
  /** Daftar "a, b, dan c" / "a, b, and c". */
  list(items: readonly string[], type?: "conjunction" | "disjunction"): string;
};

const numberCache = new Map<string, Intl.NumberFormat>();
function numberFormat(locale: string, o: NumberOptions): Intl.NumberFormat {
  const decimals = o.decimals ?? 0;
  const key = `${locale}|${decimals}|${o.fixed ? 1 : 0}|${o.sign ? 1 : 0}|${o.grouping === false ? 0 : 1}`;
  let f = numberCache.get(key);
  if (!f) {
    f = new Intl.NumberFormat(locale, {
      minimumFractionDigits: o.fixed ? decimals : 0,
      maximumFractionDigits: decimals,
      signDisplay: o.sign ? "exceptZero" : "auto",
      useGrouping: o.grouping === false ? false : "auto",
    });
    numberCache.set(key, f);
  }
  return f;
}

const formatters = new Map<Lang, Formatter>();

/** Pemformat untuk satu bahasa (disimpan, jadi aman dipanggil berulang). */
export function formatterFor(lang: Lang): Formatter {
  const cached = formatters.get(lang);
  if (cached) return cached;
  const locale = LOCALES[lang].intl;
  const rules = new Intl.PluralRules(locale);
  const pick = (count: number, forms: PluralForms) => forms[rules.select(count)] ?? forms.other;
  const dateFormats = new Map<string, Intl.DateTimeFormat>();
  const dateFormat = (options: Intl.DateTimeFormatOptions) => {
    const key = JSON.stringify(options);
    let f = dateFormats.get(key);
    if (!f) {
      f = new Intl.DateTimeFormat(locale, { ...options, timeZone: "UTC" });
      dateFormats.set(key, f);
    }
    return f;
  };
  const DATE_OPTIONS: Record<DateStyle, Intl.DateTimeFormatOptions> = {
    "day-month": { day: "numeric", month: "long" },
    "day-month-year": { day: "numeric", month: "long", year: "numeric" },
    "month-year": { month: "long", year: "numeric" },
    month: { month: "long" },
  };
  const conjunction = new Intl.ListFormat(locale, { type: "conjunction" });
  const disjunction = new Intl.ListFormat(locale, { type: "disjunction" });

  const f: Formatter = {
    lang,
    number: (value, options = {}) => numberFormat(locale, options).format(value),
    unit: (value, symbol, options = {}) => `${numberFormat(locale, options).format(value)}${NBSP}${symbol}`,
    percent: (ratio, options = {}) =>
      new Intl.NumberFormat(locale, {
        style: "percent",
        minimumFractionDigits: options.fixed ? (options.decimals ?? 0) : 0,
        maximumFractionDigits: options.decimals ?? 0,
        signDisplay: options.sign ? "exceptZero" : "auto",
      }).format(ratio),
    plural: pick,
    count: (count, forms, options = {}) => `${numberFormat(locale, options).format(count)} ${pick(count, forms)}`,
    date: ({ year, month, day = 1 }, style = "day-month-year") =>
      dateFormat(DATE_OPTIONS[style]).format(new Date(Date.UTC(year, month - 1, day))),
    month: (month, style = "long") => dateFormat({ month: style }).format(new Date(Date.UTC(2026, month - 1, 1))),
    list: (items, type = "conjunction") => (type === "conjunction" ? conjunction : disjunction).format(items),
  };
  formatters.set(lang, f);
  return f;
}
