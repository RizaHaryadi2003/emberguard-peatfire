// Pasangan kamus Panduan per bahasa; dipakai lewat useModuleDict.
import { panduan as id, type PanduanDict } from "./id/panduan";
import { panduan as en } from "./en/panduan";
import type { Lang } from "@/lib/i18n/locales";

export const PANDUAN_DICT: Readonly<Record<Lang, PanduanDict>> = { id, en };
