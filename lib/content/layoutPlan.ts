/**
 * Aturan susunan modul di panel. Murni, supaya bisa diuji tanpa Supabase.
 */
import { MODULE_LAYOUT_TEXT as T, ADMIN_TEXT } from "@/config/admin/teks";
import { MODULE_REGISTRY, PART_ORDER, buildCatalog, catalogLinkable, hrefOfKey, type ModuleCatalog, type ModuleLayout } from "@/config/modules-content";
import type { QuizRecord } from "./quizRecords";
import type { Issue } from "./validate";

/** Soal secukupnya untuk memeriksa modul sumber. */
export type SourceRow = { id: string; role: string; status: string; module_key: string };

/**
 * Susunan dari masukan peramban, atau null bila bentuknya salah. Setiap
 * bagian dan setiap modul kode harus muncul tepat sekali.
 */
export function parseLayout(input: unknown): ModuleLayout | null {
  if (typeof input !== "object" || input === null) return null;
  const x = input as { parts?: unknown; modules?: unknown };
  if (!Array.isArray(x.parts) || !Array.isArray(x.modules)) return null;
  const partOk = (p: unknown) => {
    const o = p as Record<string, unknown>;
    return typeof o === "object" && o !== null && (PART_ORDER as readonly unknown[]).includes(o.id) && typeof o.visible === "boolean";
  };
  const moduleOk = (m: unknown) => {
    const o = m as Record<string, unknown>;
    return (
      typeof o === "object" &&
      o !== null &&
      MODULE_REGISTRY.some((r) => r.key === o.key) &&
      (PART_ORDER as readonly unknown[]).includes(o.part) &&
      typeof o.visible === "boolean" &&
      typeof o.comingSoon === "boolean"
    );
  };
  if (!x.parts.every(partOk) || !x.modules.every(moduleOk)) return null;
  const partIds = new Set(x.parts.map((p) => (p as { id: string }).id));
  const keys = new Set(x.modules.map((m) => (m as { key: string }).key));
  if (partIds.size !== PART_ORDER.length || x.parts.length !== PART_ORDER.length) return null;
  if (keys.size !== MODULE_REGISTRY.length || x.modules.length !== MODULE_REGISTRY.length) return null;
  const parts = x.parts.map((p) => ({ id: (p as ModuleLayout["parts"][number]).id, visible: (p as { visible: boolean }).visible }));
  // Modul diurutkan mengikuti urutan bagian, supaya posisi per bagian runtut.
  const modules = x.modules as ModuleLayout["modules"][number][];
  const ordered = parts.flatMap((p) => modules.filter((m) => m.part === p.id).map((m) => ({ key: m.key, part: m.part, visible: m.visible, comingSoon: m.comingSoon })));
  return { parts, modules: ordered };
}

/** Modul kode yang belum punya baris di basis data. */
export function missingModules(rowKeys: readonly string[]): string[] {
  return MODULE_REGISTRY.map((m) => m.key).filter((k) => !rowKeys.includes(k));
}

/** Peringatan: soal utama/cek terbit yang modul sumbernya tidak akan tercantum. */
export function sourceWarnings(layout: ModuleLayout, questions: readonly SourceRow[], title: (key: string) => string): string[] {
  const catalog = buildCatalog(layout);
  return questions
    .filter((q) => q.status === "terbit" && q.role !== "bank" && MODULE_REGISTRY.some((m) => m.key === q.module_key))
    .filter((q) => !catalogLinkable(catalog, hrefOfKey(q.module_key as ModuleLayout["modules"][number]["key"])))
    .sort((a, b) => a.id.localeCompare(b.id))
    .map((q) => T.sourceWarning(q.id, title(q.module_key)));
}

/** Soal utama/cek tidak boleh terbit bila modul sumbernya tidak tercantum atau "Segera hadir". */
export function sourceIssues(r: QuizRecord, catalog: ModuleCatalog, title: (key: string) => string): Issue[] {
  if (r.status !== "terbit" || r.role === "bank") return [];
  return catalogLinkable(catalog, hrefOfKey(r.moduleKey)) ? [] : [{ field: "module", message: ADMIN_TEXT.validate.sourceHidden(title(r.moduleKey)) }];
}
