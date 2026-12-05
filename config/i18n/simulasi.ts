// Pasangan kamus Simulasi per bahasa; dipakai lewat useModuleDict.
import { simulasi as id } from "./id/simulasi";
import { simulasi as en } from "./en/simulasi";

export const SIM_DICT = { id, en } as const;
