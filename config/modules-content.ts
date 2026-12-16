/**
 * ============================================================================
 *  DAFTAR BAGIAN DAN MODUL — GANTI DI SINI
 * ============================================================================
 *  Seluruh materi Emberguard dibagi menjadi bagian-bagian, dan tiap bagian
 *  berisi beberapa modul. Urutannya mengikuti pokok materi pada ruang lingkup
 *  penelitian: pengertian, penyebab, dampak, pencegahan, dan penanggulangan
 *  kebakaran hutan dan lahan gambut.
 *
 *  Daftar modul yang ada di kode ditulis di MODULE_REGISTRY. Susunannya
 *  (urutan, bagian, tampil/sembunyi, "Segera hadir") bisa diatur panel admin;
 *  bila basis data tidak bisa dibaca, dipakai DEFAULT_LAYOUT. Menambah modul:
 *  satu baris di MODULE_REGISTRY, judul dan keterangannya di kamus tiap bahasa
 *  (config/i18n/<bahasa>/modules.ts), dan satu baris di tabel `modules`
 *  (migrasi). Nomornya dihitung otomatis dari modul yang tercantum.
 * ============================================================================
 */

import { modules as ID_MODULES, type ModuleKey, type ModulesDict, type PartKey } from "@/config/i18n/id/modules";

/**
 * Modul yang ada di kode: kunci, alamat halaman, dan bagian bawaannya.
 *
 * Inilah daftar modul yang sah. Panel admin hanya bisa mengatur susunannya
 * (urutan, bagian, tampil/sembunyi, "Segera hadir"); modul baru tetap harus
 * ditambahkan di sini, karena halamannya adalah kode. Urutan di sini adalah
 * susunan bawaan, dipakai bila basis data tidak bisa dibaca.
 */
export const MODULE_REGISTRY = [
  { key: "sekitarmu", href: "/modul/sekitarmu", part: "gambut" },
  { key: "anatomi", href: "/modul/anatomi", part: "gambut" },
  { key: "hutan-rawa", href: "/modul/hutan-rawa", part: "gambut" },
  { key: "kanal", href: "/modul/kanal", part: "kering" },
  { key: "musim-api", href: "/modul/musim-api", part: "kering" },
  { key: "forensik-api", href: "/modul/forensik-api", part: "api" },
  { key: "bara", href: "/modul/bara", part: "api" },
  { key: "karbon", href: "/modul/karbon", part: "dampak" },
  { key: "kabut-asap", href: "/modul/kabut-asap", part: "dampak" },
  { key: "suksesi-gagal", href: "/modul/suksesi-gagal", part: "dampak" },
  { key: "membasahi-kembali", href: "/modul/membasahi-kembali", part: "mencegah" },
  { key: "tanpa-api", href: "/modul/tanpa-api", part: "mencegah" },
  { key: "tanah-berasap", href: "/modul/tanah-berasap", part: "mencegah" },
] as const satisfies readonly { key: ModuleKey; href: string; part: PartKey }[];

/** Urutan bagian bawaan. */
export const PART_ORDER: readonly PartKey[] = ["gambut", "kering", "api", "dampak", "mencegah"];

/**
 * Susunan bagian dan modul: data yang diatur panel admin (tabel `parts` dan
 * `modules`). Modul ditulis berurutan; urutan bagian dari `parts`.
 */
export type ModuleLayout = {
  parts: readonly { id: PartKey; visible: boolean }[];
  modules: readonly { key: ModuleKey; part: PartKey; visible: boolean; comingSoon: boolean }[];
};

/** Susunan bawaan, sama dengan susunan situs sebelum ada panel admin. */
export const DEFAULT_LAYOUT: ModuleLayout = {
  parts: PART_ORDER.map((id) => ({ id, visible: true })),
  modules: MODULE_REGISTRY.map((m) => ({ key: m.key, part: m.part, visible: true, comingSoon: false })),
};

/**
 * Selaraskan susunan dengan daftar modul di kode, supaya situs tidak pernah
 * rusak karena keduanya berbeda:
 * - bagian dan modul yang tidak dikenal kode diabaikan, juga yang ganda;
 * - bagian yang belum ada ditambahkan di akhir (tampil);
 * - modul kode yang belum ada ditaruh di akhir bagian bawaannya (tampil).
 */
export function normalizeLayout(layout: ModuleLayout): ModuleLayout {
  const parts: { id: PartKey; visible: boolean }[] = [];
  for (const p of layout.parts) if (PART_ORDER.includes(p.id) && !parts.some((q) => q.id === p.id)) parts.push({ id: p.id, visible: p.visible });
  for (const id of PART_ORDER) if (!parts.some((q) => q.id === id)) parts.push({ id, visible: true });

  const known = new Map<string, (typeof MODULE_REGISTRY)[number]>(MODULE_REGISTRY.map((m) => [m.key, m]));
  const modules: { key: ModuleKey; part: PartKey; visible: boolean; comingSoon: boolean }[] = [];
  for (const m of layout.modules) {
    if (!known.has(m.key) || !PART_ORDER.includes(m.part) || modules.some((n) => n.key === m.key)) continue;
    modules.push({ key: m.key, part: m.part, visible: m.visible, comingSoon: m.comingSoon });
  }
  for (const r of MODULE_REGISTRY) {
    if (modules.some((n) => n.key === r.key)) continue;
    let at = -1;
    modules.forEach((n, i) => {
      if (n.part === r.part) at = i;
    });
    modules.splice(at + 1 || modules.length, 0, { key: r.key, part: r.part, visible: true, comingSoon: false });
  }
  return { parts, modules };
}

/** Alamat halaman modul menurut kuncinya (daftar kode). */
export function hrefOfKey(key: ModuleKey): string {
  return MODULE_REGISTRY.find((m) => m.key === key)!.href;
}

/** Satu modul dalam daftar. Teksnya (judul, keterangan) di kamus, dikunci `key`. */
type ModuleSlot = {
  key: ModuleKey;
  /** Alamat yang ditautkan dari daftar; `null` bila "Segera hadir". */
  href: string | null;
};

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

export type NumberedModule = ModuleEntry & {
  /** Alamat halaman modul, selalu ada (halamannya tetap bisa dibuka lewat tautan langsung). */
  path: string;
  /** Nomor modul dua digit, dihitung dari modul yang tercantum; kosong bila tidak tercantum. */
  number: string;
  available: boolean;
  /** Tercantum di daftar: modul dan bagiannya tampil. */
  listed: boolean;
  /** Nomor bagian dua digit, dihitung dari bagian yang tampil; kosong bila bagiannya tersembunyi. */
  partNumber: string;
  partId: PartKey;
  partTitle: string;
};

/** Daftar modul siap tampil dari satu susunan. */
export type ModuleCatalog = {
  /** Bagian yang tampil, masing-masing dengan modulnya yang tercantum. */
  parts: readonly ModulePart[];
  /** Modul yang tercantum, berurutan dan bernomor. */
  listed: readonly NumberedModule[];
  /** Semua modul kode menurut urutan susunan, tercantum atau tidak. */
  all: readonly NumberedModule[];
};

/** Susun daftar modul (teks Bahasa Indonesia) dari sebuah susunan. */
export function buildCatalog(source: ModuleLayout, d: ModulesDict = ID_MODULES): ModuleCatalog {
  const layout = normalizeLayout(source);
  const shownParts = layout.parts.filter((p) => p.visible);
  const all: NumberedModule[] = [];
  let n = 0;
  // Urut bagian lalu urutan modul di dalamnya; bagian tersembunyi di belakang.
  const ordered = [...shownParts, ...layout.parts.filter((p) => !p.visible)];
  for (const part of ordered) {
    const p = shownParts.indexOf(part);
    for (const m of layout.modules.filter((x) => x.part === part.id)) {
      const listed = part.visible && m.visible;
      const path = hrefOfKey(m.key);
      all.push({
        key: m.key,
        ...d.items[m.key],
        href: m.comingSoon ? null : path,
        path,
        number: listed ? String(++n).padStart(2, "0") : "",
        available: !m.comingSoon,
        listed,
        partNumber: p >= 0 ? String(p + 1).padStart(2, "0") : "",
        partId: part.id,
        partTitle: d.parts[part.id].title,
      });
    }
  }
  const listed = all.filter((m) => m.listed);
  const parts = shownParts.map((part) => ({
    id: part.id,
    ...d.parts[part.id],
    modules: listed.filter((m) => m.partId === part.id).map(({ key, href, title, caption }) => ({ key, href, title, caption })),
  }));
  return { parts, listed, all };
}

/** Modul di alamat `href`, tercantum atau tidak. Melempar galat bila tidak terdaftar di kode. */
export function catalogModuleAt(c: ModuleCatalog, href: string): NumberedModule {
  const found = c.all.find((m) => m.path === href);
  if (!found) throw new Error(`Modul ${href} tidak terdaftar di MODULE_REGISTRY`);
  return found;
}

/**
 * Boleh ditautkan dari tempat lain (mis. "Pelajari lagi" di kuis): modul
 * tercantum dan tidak "Segera hadir". Modul tersembunyi tetap bisa dibuka
 * lewat tautan langsung, tetapi situs sendiri tidak mengarahkan ke sana.
 */
export function catalogLinkable(c: ModuleCatalog, href: string): boolean {
  const m = c.all.find((x) => x.path === href);
  return !!m && m.listed && m.available;
}

/** Modul tercantum sesudah `href` menurut urutan susunan (modul tersembunyi pun punya tempat). */
function listedAfter(c: ModuleCatalog, href: string): NumberedModule[] {
  const index = c.all.findIndex((m) => m.path === href);
  return index < 0 ? [] : c.all.slice(index + 1).filter((m) => m.listed);
}

/** Modul tersedia pertama sesudah `href`, atau `null`. Melewati modul tersembunyi dan "Segera hadir". */
export function catalogNextAvailable(c: ModuleCatalog, href: string): NumberedModule | null {
  return listedAfter(c, href).find((m) => m.available) ?? null;
}

/** Modul tercantum sesudah `href`, tersedia atau belum. */
export function catalogNext(c: ModuleCatalog, href: string): NumberedModule | null {
  return listedAfter(c, href)[0] ?? null;
}

/** Daftar modul bawaan (tanpa basis data). */
export const DEFAULT_CATALOG = buildCatalog(DEFAULT_LAYOUT);

/**
 * Bagian dan modul dengan teks Bahasa Indonesia (bahasa sumber), dari susunan
 * bawaan. Tampilan per bahasa memakai localizeModule / localizePart di bawah.
 */
export const MODULE_PARTS: readonly ModulePart[] = DEFAULT_CATALOG.parts;

/** Semua modul tercantum, berurutan, lengkap dengan nomor modul dan bagiannya. */
export const MODULES: readonly NumberedModule[] = DEFAULT_CATALOG.listed;

/** Modul di alamat `href`. Melempar galat bila tidak ada, supaya salah ketik ketahuan saat membangun. */
export function moduleAt(href: string): NumberedModule {
  return catalogModuleAt(DEFAULT_CATALOG, href);
}

/** Modul tersedia pertama sesudah `href`, atau `null` bila tidak ada lagi. */
export function nextAvailableModule(href: string): NumberedModule | null {
  return catalogNextAvailable(DEFAULT_CATALOG, href);
}

/** Modul sesudah `href`, tersedia atau belum. */
export function nextModule(href: string): NumberedModule | null {
  return catalogNext(DEFAULT_CATALOG, href);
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
