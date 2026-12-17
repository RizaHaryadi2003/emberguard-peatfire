/**
 * ============================================================================
 *  DAFTAR BAGIAN DAN MODUL — GANTI DI SINI
 * ============================================================================
 *  Seluruh materi Emberguard dibagi menjadi bagian-bagian, dan tiap bagian
 *  berisi beberapa modul. Urutannya mengikuti pokok materi pada ruang lingkup
 *  penelitian: pengertian, penyebab, dampak, pencegahan, dan penanggulangan
 *  kebakaran hutan dan lahan gambut.
 *
 *  Modul yang belum dibuat ditulis dengan `href: null`; kartunya tampil
 *  sebagai "Segera hadir". Menambah modul: satu baris di PART_SLOTS pada
 *  bagian yang sesuai, lalu judul dan keterangannya di kamus tiap bahasa
 *  (config/i18n/<bahasa>/modules.ts). Nomornya dihitung otomatis.
 * ============================================================================
 */

import { modules as ID_MODULES, type ModuleKey, type ModulesDict, type PartKey } from "@/config/i18n/id/modules";

/** Satu modul dalam daftar. Teksnya (judul, keterangan) di kamus, dikunci `key`. */
type ModuleSlot = {
  key: ModuleKey;
  /** Alamat halaman modul (tanpa awalan bahasa); `null` bila belum tersedia. */
  href: string | null;
};

type PartSlot = {
  /** Penanda bagian, dipakai sebagai jangkar alamat (#gambut, #kering, ...) dan kunci kamus. */
  id: PartKey;
  modules: readonly ModuleSlot[];
};

/** Susunan bagian dan modul. Teksnya ada di config/i18n/<bahasa>/modules.ts. */
const PART_SLOTS: readonly PartSlot[] = [
  {
    id: "gambut",
    modules: [
      { key: "sekitarmu", href: "/modul/sekitarmu" },
      { key: "anatomi", href: "/modul/anatomi" },
      { key: "hutan-rawa", href: "/modul/hutan-rawa" },
    ],
  },
  {
    id: "kering",
    modules: [
      { key: "kanal", href: "/modul/kanal" },
      { key: "musim-api", href: "/modul/musim-api" },
    ],
  },
  {
    id: "api",
    modules: [
      { key: "forensik-api", href: "/modul/forensik-api" },
      { key: "bara", href: "/modul/bara" },
    ],
  },
  {
    id: "dampak",
    modules: [
      { key: "karbon", href: "/modul/karbon" },
      { key: "kabut-asap", href: "/modul/kabut-asap" },
      { key: "suksesi-gagal", href: "/modul/suksesi-gagal" },
    ],
  },
  {
    id: "mencegah",
    modules: [
      { key: "membasahi-kembali", href: "/modul/membasahi-kembali" },
      { key: "tanpa-api", href: "/modul/tanpa-api" },
      { key: "tanah-berasap", href: "/modul/tanah-berasap" },
    ],
  },
];

export type ModuleEntry = ModuleSlot & { title: string; caption: string };

export type ModulePart = {
  id: PartKey;
  title: string;
  /** Satu kalimat: pertanyaan yang dijawab bagian ini. */
  lead: string;
  modules: readonly ModuleEntry[];
};

/** Pengantar halaman daftar modul (Bahasa Indonesia; per bahasa: kamus modules.intro). */
export const MODULE_LIST_INTRO = ID_MODULES.intro;

/** Bagian dan modul dengan teks satu bahasa. */
function partsIn(d: ModulesDict): readonly ModulePart[] {
  return PART_SLOTS.map((part) => ({
    id: part.id,
    ...d.parts[part.id],
    modules: part.modules.map((m) => ({ ...m, ...d.items[m.key] })),
  }));
}

/**
 * Bagian dan modul dengan teks Bahasa Indonesia (bahasa sumber). Dipakai
 * untuk susunan (mis. cek singkat Kuis) dan gambar pratinjau modul; tampilan
 * per bahasa memakai localizeModule / localizePart di bawah.
 */
export const MODULE_PARTS: readonly ModulePart[] = partsIn(ID_MODULES);

export type NumberedModule = ModuleEntry & {
  /** Nomor modul dua digit, dihitung dari urutannya di seluruh bagian. */
  number: string;
  available: boolean;
  /** Nomor bagian dua digit. */
  partNumber: string;
  partId: PartKey;
  partTitle: string;
};

/** Semua modul berurutan, lengkap dengan nomor modul dan bagiannya. */
export const MODULES: readonly NumberedModule[] = MODULE_PARTS.flatMap((part, p) =>
  part.modules.map((m) => ({
    ...m,
    available: m.href !== null,
    partNumber: String(p + 1).padStart(2, "0"),
    partId: part.id,
    partTitle: part.title,
  })),
).map((m, i) => ({ ...m, number: String(i + 1).padStart(2, "0") }));

/** Modul di alamat `href`. Melempar galat bila tidak ada, supaya salah ketik ketahuan saat membangun. */
export function moduleAt(href: string): NumberedModule {
  const found = MODULES.find((m) => m.href === href);
  if (!found) throw new Error(`Modul ${href} tidak terdaftar di MODULE_PARTS`);
  return found;
}

/** Modul tersedia pertama sesudah `href`, atau `null` bila tidak ada lagi. */
export function nextAvailableModule(href: string): NumberedModule | null {
  const index = MODULES.findIndex((m) => m.href === href);
  return MODULES.slice(index + 1).find((m) => m.available) ?? null;
}

/** Modul sesudah `href`, tersedia atau belum. */
export function nextModule(href: string): NumberedModule | null {
  const index = MODULES.findIndex((m) => m.href === href);
  return index >= 0 ? (MODULES[index + 1] ?? null) : null;
}

/** Tujuan panah pada tahap terakhir: pembaca kembali memilih sendiri modulnya. */
export const BACK_TO_LIST_HREF = "/modul";

/** Modul yang sama dengan judul, keterangan, dan nama bagian dalam bahasa kamus `d`. */
export function localizeModule(m: NumberedModule, d: ModulesDict): NumberedModule {
  return { ...m, ...d.items[m.key], partTitle: d.parts[m.partId].title };
}

/** Bagian yang sama dengan teks dalam bahasa kamus `d`. */
export function localizePart(part: ModulePart, d: ModulesDict): ModulePart {
  return { ...part, ...d.parts[part.id], modules: part.modules.map((m) => ({ ...m, ...d.items[m.key] })) };
}
