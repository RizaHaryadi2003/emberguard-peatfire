// Pasangan kamus Modul Karbon per bahasa; dipakai lewat useModuleDict.
import { karbon as id } from "../id/modul/karbon";
import { karbon as en } from "../en/modul/karbon";

export const KARBON_DICT = { id, en } as const;
