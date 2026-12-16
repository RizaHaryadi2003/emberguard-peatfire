/**
 * Soal kuis sebagai data: satu baris per soal, seperti tabel `quiz_questions`
 * dan `quiz_options` di basis data. Dari baris-baris ini disusun kuis utama
 * dan cek singkat per bagian, dalam bahasa mana pun.
 *
 * Bentuk ini sama untuk tiga sumber: basis data (panel admin), berkas
 * cadangan (data/konten-cadangan.json), dan config lama (config/kuis.ts +
 * kamus). Karena bentuknya sama, ketiganya bisa diuji menghasilkan kuis yang
 * persis sama.
 */
import { MAIN_QUIZ_KEYS, PART_CHECK_KEYS, type QuizItem, type QuizKey, type QuizPart, type QuizProcess } from "@/config/kuis";
import { kuis as ID_KUIS, type QuizItemText } from "@/config/i18n/id/kuis";
import { kuis as EN_KUIS } from "@/config/i18n/en/kuis";
import { MODULE_REGISTRY, hrefOfKey } from "@/config/modules-content";
import type { ModuleKey } from "@/config/i18n/id/modules";
import type { Lang } from "@/lib/i18n/locales";
import { fillPlaceholders } from "./placeholders";

/** Peran soal: dipakai di kuis utama, di cek singkat, atau disimpan di bank saja. */
export type QuizRole = "utama" | "cek" | "bank";

/** Status soal. Hanya soal `terbit` yang tampil di situs. */
export type QuizStatus = "draf" | "terbit" | "arsip";

/** Urutan bagian di kuis utama dan di halaman hasil. */
export const QUIZ_PARTS: readonly QuizPart[] = ["gambut", "kering", "api", "dampak", "mencegah"];

/** Soal kuis utama per bagian (Bab III: 10 soal = 5 bagian × 2). */
export const MAIN_PER_PART = 2;

/** Soal cek singkat yang ditampilkan per bagian, paling banyak. */
export const CHECK_MAX = 3;

export type QuizRecord = {
  /** Kode soal, mis. "U-01", "C-GAM-01". */
  id: string;
  part: QuizPart;
  role: QuizRole;
  /** Urutan dalam (bagian, peran); untuk soal utama 1 atau 2. `null` untuk bank. */
  slot: number | null;
  process: QuizProcess;
  /** Modul sumber (tautan "Pelajari lagi"). */
  moduleKey: ModuleKey;
  /** Indeks pilihan yang benar (0 = A), sama untuk semua bahasa. */
  answer: 0 | 1 | 2 | 3;
  status: QuizStatus;
  /** Teks per bahasa. Penanda seperti {pm25PerHair} diisi saat tampil. */
  text: Record<Lang, QuizItemText>;
};

function moduleKeyOf(href: string): ModuleKey {
  const m = MODULE_REGISTRY.find((r) => r.href === href);
  if (!m) throw new Error(`Modul ${href} tidak terdaftar di MODULE_REGISTRY`);
  return m.key;
}

function recordOf(k: QuizKey, role: QuizRole, slot: number): QuizRecord {
  const id = ID_KUIS.items[k.id as keyof typeof ID_KUIS.items];
  const en = EN_KUIS.items[k.id as keyof typeof EN_KUIS.items];
  if (!id || !en) throw new Error(`Teks soal ${k.id} tidak ada di kamus`);
  return { id: k.id, part: k.part, role, slot, process: k.process, moduleKey: moduleKeyOf(k.href), answer: k.answer, status: "terbit", text: { id, en } };
}

/** Soal dari config lama (config/kuis.ts + kamus): 10 soal utama dan soal cek, semuanya terbit. */
export function recordsFromConfig(): QuizRecord[] {
  const out: QuizRecord[] = [];
  for (const part of QUIZ_PARTS) {
    MAIN_QUIZ_KEYS.filter((k) => k.part === part).forEach((k, i) => out.push(recordOf(k, "utama", i + 1)));
  }
  for (const part of QUIZ_PARTS) {
    (PART_CHECK_KEYS[part] ?? []).forEach((k, i) => out.push(recordOf(k, "cek", i + 1)));
  }
  return out;
}

/** Satu soal siap tampil dalam satu bahasa, dengan penanda angka model terisi. */
export function itemOf(r: QuizRecord, lang: Lang): QuizItem {
  const t = r.text[lang];
  const fill = (text: string) => fillPlaceholders(text, lang);
  return {
    id: r.id,
    part: r.part,
    process: r.process,
    concept: fill(t.concept),
    stem: fill(t.stem),
    options: t.options.map((o) => (o.note === undefined ? { text: fill(o.text) } : { text: fill(o.text), note: fill(o.note) })) as unknown as QuizItem["options"],
    answer: r.answer,
    core: fill(t.core),
    takeaway: fill(t.takeaway),
    module: { href: hrefOfKey(r.moduleKey), act: fill(t.act) },
  };
}

const bySlot = (a: QuizRecord, b: QuizRecord) => (a.slot ?? 0) - (b.slot ?? 0) || a.id.localeCompare(b.id);

/** Soal utama yang terbit, urut bagian lalu slot. */
export function mainRecords(records: readonly QuizRecord[]): QuizRecord[] {
  return QUIZ_PARTS.flatMap((part) => records.filter((r) => r.status === "terbit" && r.role === "utama" && r.part === part).sort(bySlot));
}

/** Soal cek yang terbit per bagian, urut slot, paling banyak CHECK_MAX. */
export function checkRecords(records: readonly QuizRecord[]): Partial<Record<QuizPart, QuizRecord[]>> {
  const out: Partial<Record<QuizPart, QuizRecord[]>> = {};
  for (const part of QUIZ_PARTS) {
    const rs = records.filter((r) => r.status === "terbit" && r.role === "cek" && r.part === part).sort(bySlot).slice(0, CHECK_MAX);
    if (rs.length) out[part] = rs;
  }
  return out;
}
