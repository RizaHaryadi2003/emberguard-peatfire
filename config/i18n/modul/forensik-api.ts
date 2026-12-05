// Pasangan kamus Modul 06 per bahasa; dipakai lewat useModuleDict.
import { forensikApi as id } from "../id/modul/forensik-api";
import { forensikApi as en } from "../en/modul/forensik-api";

export const FORENSIK_DICT = { id, en } as const;
