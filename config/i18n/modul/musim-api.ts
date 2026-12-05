// Pasangan kamus Modul 05 per bahasa; dipakai lewat useModuleDict.
import { musimApi as id } from "../id/modul/musim-api";
import { musimApi as en } from "../en/modul/musim-api";

export const MUSIM_DICT = { id, en } as const;
