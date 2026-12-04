/**
 * ============================================================================
 *  DATA MODUL 01 — GAMBUT DI SEKITARMU
 * ============================================================================
 *  Modul pembuka. Pembaca datang dari media sosial dan mengira gambut ada di
 *  hutan yang jauh; modul ini membawanya dari peta Indonesia ke jalan-jalan
 *  di kotanya sendiri.
 *
 *  Setiap angka berasal dari docs/md/acuan-modul/acuan-modul-sekitarmu.md:
 *    Anda dkk. (2021)      — luas gambut Indonesia
 *    TRGD Kalbar dalam Mongabay (2017) — luas gambut Kalimantan Barat
 *    Parabi dkk. (2026)    — gambut Kota Pontianak, verifikasi lapangan
 *    Fajania dkk. (2021), Manurung dkk. (2021), Rahsia dkk. (2020)
 *                          — tebal gambut dan kebakaran di Pontianak Tenggara
 *    BPBD Kota Pontianak (2023) — laporan kejadian, bukan pengukuran
 *
 *  Teks layar (Indonesia dan Inggris) ada di kamus config/i18n/<bahasa>/modul/
 *  sekitarmu.ts; berkas ini hanya menyimpan angka, letak, dan aturan tuntunan.
 * ============================================================================
 */

import type { GuideRule } from "@/lib/guide";

/** Tiga tingkat perbesaran babak 01; nama dan luasnya di kamus (zoomLevels). */
export const ZOOM_LEVELS = [{ id: "indonesia" }, { id: "kalbar" }, { id: "pontianak" }] as const;

/**
 * Gambut per kecamatan menurut verifikasi lapangan Parabi dkk. (2026).
 * Kecamatan yang tidak tercantum tidak bergambut. Pontianak Kota dan
 * Pontianak Timur memuat tanah organik, tetapi bukan gambut.
 */
export const DISTRICT_PEAT: Record<string, { km2: number; percent: number } | undefined> = {
  "Pontianak Utara": { km2: 17.32, percent: 42 },
  "Pontianak Tenggara": { km2: 5.8, percent: 36 },
};

/**
 * Kecamatan yang menurut Parabi dkk. (2026) bertanah organik, tetapi tidak
 * memenuhi syarat gambut. Diberi label sendiri supaya pembaca tidak
 * menyimpulkan tanahnya sama sekali tidak mengandung bahan organik.
 */
export const ORGANIC_DISTRICTS: ReadonlySet<string> = new Set(["Pontianak Kota", "Pontianak Timur"]);

/**
 * Titik bor babak 03. Kedalaman dalam meter (`minM` tertipis, `maxM` terdalam
 * yang terukur); nama jalan, bacaan, dan metodenya di kamus (bores).
 */
export const BORE_SITES = [
  { id: "reformasi", minM: 3, maxM: 15 },
  { id: "perdana", minM: 4.51, maxM: 4.73 },
  { id: "sepakat", minM: 0.5, maxM: 5 },
] as const;

/**
 * Titik api babak 04. Jl. Sepakat II terbakar dua kali: pertengahan 2018
 * (diukur Rahsia dkk.) dan Oktober 2023 (laporan kejadian BPBD) — itulah arti
 * "berulang". Kejadiannya (waktu, uraian, sumber) di kamus (fires).
 */
export const FIRE_SITES = [{ id: "sepakat" }, { id: "perdana" }] as const;

/* ============================================================================
 *  TUNTUNAN LANGKAH DEMI LANGKAH (lihat lib/guide.ts)
 *  Letak dan syarat tiap arahan; teksnya di kamus (guide), urutannya sama.
 * ========================================================================== */

export type SekitarmuGuideState = {
  zoom: number;
  zoomMax: number;
  selected: number;
  revealed: boolean;
  revealDone: boolean;
  bores: readonly string[];
  fires: readonly string[];
};

const firstClosed = (sites: readonly { id: string }[], opened: readonly string[]) =>
  `site-${sites.find((x) => !opened.includes(x.id))?.id ?? sites[0].id}`;

export const SEKITARMU_GUIDE_RULES: readonly (readonly GuideRule<SekitarmuGuideState>[])[] = [
  [
    { target: "zoom", done: (s) => s.zoom >= 0.9 },
    { target: "zoomValue", done: (s) => s.zoom >= s.zoomMax - 0.02 },
    { target: "next" },
  ],
  [
    { target: "figure", done: (s) => s.selected >= 1 },
    { target: "check", done: (s) => s.revealed },
    { target: "figure", done: (s) => s.revealDone },
    { target: "next" },
  ],
  [
    { target: (s) => firstClosed(BORE_SITES, s.bores), done: (s) => s.bores.length >= 1 },
    { target: "siteInfo" },
    { target: (s) => firstClosed(BORE_SITES, s.bores), done: (s) => s.bores.length >= BORE_SITES.length },
    { target: "next" },
  ],
  [
    { target: (s) => firstClosed(FIRE_SITES, s.fires), done: (s) => s.fires.length >= 1 },
    { target: "siteInfo" },
    { target: (s) => firstClosed(FIRE_SITES, s.fires), done: (s) => s.fires.length >= FIRE_SITES.length },
    { target: "next" },
  ],
];
