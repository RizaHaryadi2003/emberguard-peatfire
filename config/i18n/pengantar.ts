// Pasangan kamus Pengantar dan Penutup modul per bahasa; dipakai lewat useModuleDict.
import { pengantar as id, type ModuleExtras } from "./id/pengantar";
import { pengantar as en } from "./en/pengantar";

export const PENGANTAR_DICT = { id, en } as const;

/** Pengantar dan penutup sebuah modul menurut alamatnya, mis. "/modul/bara". */
export function extrasFor(dict: typeof id, href: string): ModuleExtras | undefined {
  return (dict.modules as Record<string, ModuleExtras>)[href];
}
