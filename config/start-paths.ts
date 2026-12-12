/**
 * "Mulai dari mana?": pilihan menurut kebutuhan pengunjung, bukan menurut
 * judul modul. Ditambahkan atas masukan 12 Desember 2026 (pengunjung tidak tahu
 * harus membuka modul yang mana). Teksnya di kamus modules.start.options.
 */

import type { ModulesDict } from "@/config/i18n/id/modules";

export type StartKey = keyof ModulesDict["start"]["options"];

export const START_PATHS: readonly { key: StartKey; href: string }[] = [
  { key: "dasar", href: "/modul/sekitarmu" },
  { key: "penyebab", href: "/modul/forensik-api" },
  { key: "padam", href: "/modul/bara" },
  { key: "kesehatan", href: "/modul/kabut-asap" },
  { key: "bertindak", href: "/panduan" },
  { key: "mencoba", href: "/simulasi" },
];
