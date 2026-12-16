/**
 * Daftar modul untuk kode server (gambar pratinjau, metadata), dari susunan
 * yang berlaku. Komponen klien memakai useModuleCatalog()
 * (components/modul/ModuleCatalogProvider.tsx).
 */
import { buildCatalog, type ModuleCatalog } from "@/config/modules-content";
import { loadModuleLayout } from "./source";

export async function loadCatalog(): Promise<ModuleCatalog> {
  return buildCatalog((await loadModuleLayout()).data);
}
