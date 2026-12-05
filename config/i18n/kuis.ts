// Pasangan kamus Kuis per bahasa; dipakai lewat useModuleDict.
import { kuis as id } from "./id/kuis";
import { kuis as en } from "./en/kuis";

export const KUIS_DICT = { id, en } as const;
