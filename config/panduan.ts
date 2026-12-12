/**
 * Susunan halaman Panduan: urutan keadaan, tahapnya, dan modul yang
 * menjelaskan alasannya. Teksnya di config/i18n/{id,en}/panduan.ts, sumbernya
 * di docs/md/acuan-panduan.md.
 */

import type { PhaseKey, SituationKey } from "@/config/i18n/id/panduan";

export const PANDUAN_HREF = "/panduan";

export type SituationEntry = { id: SituationKey; moduleHref: string };

export const SITUATION_PHASES: readonly { id: PhaseKey; items: readonly SituationEntry[] }[] = [
  {
    id: "sebelum",
    items: [
      { id: "puntung-rokok", moduleHref: "/modul/forensik-api" },
      { id: "bakar-sampah", moduleHref: "/modul/bara" },
      { id: "buka-lahan", moduleHref: "/modul/forensik-api" },
      { id: "parit-surut", moduleHref: "/modul/kanal" },
    ],
  },
  {
    id: "api",
    items: [
      { id: "api-kecil", moduleHref: "/modul/forensik-api" },
      { id: "tanah-berasap", moduleHref: "/modul/bara" },
      { id: "menyala-lagi", moduleHref: "/modul/bara" },
    ],
  },
  {
    id: "kabut",
    items: [
      { id: "asap-masuk", moduleHref: "/modul/kabut-asap" },
      { id: "sesak-napas", moduleHref: "/modul/kabut-asap" },
    ],
  },
];

/** Semua keadaan berurutan. */
export const SITUATIONS: readonly SituationEntry[] = SITUATION_PHASES.flatMap((p) => p.items);

/** Keadaan menurut penanda alamat (#puntung-rokok); yang pertama bila tidak dikenal. */
export function situationFromHash(hash: string): SituationEntry {
  const id = hash.replace(/^#/, "");
  return SITUATIONS.find((s) => s.id === id) ?? SITUATIONS[0];
}

/** Nomor pengaduan; sumbernya di acuan-pengantar-lingkungan.md §2. */
export const CONTACTS = {
  whatsapp: { display: "0812-6667-6795", href: "https://wa.me/6281266676795" },
  police: { display: "110", href: "tel:110" },
} as const;
