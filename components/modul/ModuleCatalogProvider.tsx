"use client";

import { createContext, useContext, useMemo, type ReactNode } from "react";
import { DEFAULT_CATALOG, buildCatalog, catalogModuleAt, catalogNext, catalogNextAvailable, type ModuleCatalog, type ModuleLayout } from "@/config/modules-content";

/**
 * Susunan modul yang berlaku (dari panel admin, atau cadangan), dibagikan ke
 * semua komponen: daftar modul, nomor modul, dan tombol modul berikutnya.
 * Susunannya dibaca di server (app/[lang]/layout.tsx, lib/content/source.ts)
 * lalu diteruskan ke sini. Tanpa penyedia, dipakai susunan bawaan.
 */
const CatalogContext = createContext<ModuleCatalog>(DEFAULT_CATALOG);

export function ModuleCatalogProvider({ layout, children }: { layout: ModuleLayout; children: ReactNode }) {
  const catalog = useMemo(() => buildCatalog(layout), [layout]);
  return <CatalogContext.Provider value={catalog}>{children}</CatalogContext.Provider>;
}

/** Daftar modul yang berlaku. */
export const useModuleCatalog = () => useContext(CatalogContext);

/** Modul di alamat `href` menurut susunan yang berlaku. */
export const useModuleAt = (href: string) => catalogModuleAt(useModuleCatalog(), href);

/** Modul tersedia berikutnya sesudah `href` (melewati tersembunyi dan Segera hadir). */
export const useNextAvailableModule = (href: string) => catalogNextAvailable(useModuleCatalog(), href);

/** Modul tercantum berikutnya sesudah `href`, tersedia atau belum. */
export const useNextModule = (href: string) => catalogNext(useModuleCatalog(), href);
