/**
 * ============================================================================
 *  DATA MODUL 03 — HUTAN RAWA GAMBUT
 * ============================================================================
 *  Setiap angka berasal dari docs/md/acuan-modul/acuan-modul-hutan-rawa.md:
 *    Page dkk. (1999)   — saling bergantungnya gambut dan hutan; gambut
 *                         ombrogen (hara dari hujan dan debu)
 *    Husson dkk. (2018) — jenis hutan menurut tebal gambut, tinggi kanopi,
 *                         keanekaragaman hayati Sebangau sejak 1993
 *  Datanya dari Sebangau, Kalimantan Tengah: hutan rawa gambut yang paling
 *  lama dan paling lengkap diteliti di Borneo.
 *
 *  Teks layar (Indonesia dan Inggris) ada di kamus config/i18n/<bahasa>/modul/
 *  hutan-rawa.ts; berkas ini hanya menyimpan angka, batas, dan aturan tuntunan.
 * ============================================================================
 */

import type { GuideRule } from "@/lib/guide";

export type ForestZone = {
  id: "campuran" | "tiang" | "tinggi";
  /** Batas zona di sepanjang penampang (km dari tepi hutan). */
  fromKm: number;
  toKm: number;
  /** Rentang tinggi pohon untuk digambar (m). */
  treeMinM: number;
  treeMaxM: number;
};

/**
 * Jenis hutan dari tepi ke tengah kubah (Husson dkk., 2018, mengutip Page
 * dkk., 1999). Batas 5,5 km dan 10 km dari tepi hutan dikutip langsung; batas
 * akhir hutan tinggi tidak disebutkan, jadi penampang berhenti di 14 km.
 * Nama, tebal gambut, kanopi, dan penghuninya ada di kamus (zones).
 */
export const FOREST_ZONES: readonly ForestZone[] = [
  { id: "campuran", fromKm: 0, toKm: 5.5, treeMinM: 15, treeMaxM: 25 },
  { id: "tiang", fromKm: 5.5, toKm: 10, treeMinM: 10, treeMaxM: 15 },
  { id: "tinggi", fromKm: 10, toKm: 14, treeMinM: 20, treeMaxM: 45 },
];

/** Penghuni yang tercatat di Sebangau sejak 1993 (Husson dkk., 2018). */
export const SEBANGAU_SPECIES = [
  { id: "trees", value: 215 },
  { id: "birds", value: 172 },
  { id: "mammals", value: 65 },
  { id: "fish", value: 55 },
  { id: "reptiles", value: 46 },
  { id: "amphibians", value: 11 },
] as const;

/**
 * Foto satwa di babak 03. Sumber dan lisensinya dicatat di
 * public/images/hutan-rawa/SUMBER.md; keterangan pemotret (kamus,
 * photoCredits) wajib tampil.
 */
export const APE_PHOTOS = [
  {
    id: "orangutan",
    src: "/images/hutan-rawa/orangutan.webp",
    latin: "Pongo pygmaeus wurmbii",
    href: "https://commons.wikimedia.org/wiki/File:Pongo_Pygmaeus_wrumbii.jpg",
  },
  {
    id: "owa",
    src: "/images/hutan-rawa/owa.webp",
    latin: "Hylobates albibarbis",
    href: "https://commons.wikimedia.org/wiki/File:Hylobates_albibarbis_638057505.jpg",
  },
] as const;

/* ============================================================================
 *  TUNTUNAN LANGKAH DEMI LANGKAH (lihat lib/guide.ts)
 *  Letak dan syarat tiap arahan; teksnya di kamus (guide), urutannya sama.
 * ========================================================================== */

/** Keadaan yang dibaca tuntunan Hutan Rawa. */
export type HutanGuideState = {
  maxKm: number;
  triedFlood: boolean;
  triedRain: boolean;
  /** Jenis hutan yang sudah dibuka, menurut urutan FOREST_ZONES. */
  opened: readonly string[];
};

/** Jenis hutan pertama yang belum dibuka (untuk ditunjuk arahan). */
const firstClosedZone = (s: HutanGuideState) => `zone-${FOREST_ZONES.find((z) => !s.opened.includes(z.id))?.id ?? FOREST_ZONES[0].id}`;

export const HUTAN_GUIDE_RULES: readonly (readonly GuideRule<HutanGuideState>[])[] = [
  [
    { target: "walk", done: (s) => s.maxKm >= 1.5 },
    { target: "peatHere", done: (s) => s.maxKm >= 6 },
    { target: "figure", done: (s) => s.maxKm >= 12 },
    { target: "next" },
  ],
  [
    { target: "flood", done: (s) => s.triedFlood },
    { target: "figure" },
    { target: "rain", done: (s) => s.triedRain },
    { target: "figure" },
    { target: "next" },
  ],
  [
    { target: firstClosedZone, done: (s) => s.opened.length >= 1 },
    { target: "zoneInfo", done: (s) => s.opened.length >= 2 },
    { target: firstClosedZone, done: (s) => s.opened.length >= FOREST_ZONES.length },
    { target: "next" },
  ],
];

/** Status IUCN; artinya untuk pembaca ada di kamus (iucn). */
export type IucnStatus = "CR" | "EN" | "VU";

/**
 * Satwa endemik Borneo dan pohon terancam yang tercatat di Sebangau (Husson
 * dkk., 2018, Tabel A1 dan A10; dicatat di docs/md/acuan-modul/acuan-modul-hutan-rawa.md).
 * Berlaku untuk hutan penelitian secara keseluruhan, bukan per jenis hutan.
 * Nama umumnya di kamus (names), menurut nama ilmiah.
 */
export const SEBANGAU_THREATENED = {
  animals: [
    { latin: "Pongo pygmaeus wurmbii", iucn: "CR" },
    { latin: "Hylobates albibarbis", iucn: "EN" },
    { latin: "Nasalis larvatus", iucn: "EN" },
  ],
  plants: [
    { latin: "Shorea balangeran", iucn: "CR" },
    { latin: "Shorea teysmanniana", iucn: "EN" },
    { latin: "Gonystylus bancanus", iucn: "VU" },
  ],
} as const;
