// Naskah animasi pembuka menu Modul (halaman /modul).
//
// Lima adegan mengikuti video acuan: pita partikel 3D, pita yang sama
// berwarna dengan label di sekelilingnya, jaringan dari api sampai ke rumah,
// grafik titik muka air gambut, lalu judul dari partikel. Setiap angka di sini
// dicatat sumbernya di docs/md/acuan-modul/acuan-modul-opening.md; layar
// sendiri tidak menampilkan kutipan.
//
// Waktu dan letak bentuk bukan teks, jadi tidak ada di sini (lihat
// lib/opening/timeline.ts dan lib/opening/shapes.ts).

import type { ClusterKey } from "@/lib/opening/shapes";

/** Angka yang muncul di layar. */
export const OPENING_FACTS = {
  /** SiPongi, Kalimantan Barat, Januari–Juni 2026 (acuan bagian 1). */
  burnedHa: 38310.86,
  /** Parabi dkk. (2026), sama dengan Modul 01 (acuan bagian 2). */
  peatHa: 2311.8,
} as const;

/** Penghitung kecil di pojok kanan atas; naik terus sampai kartu judul. */
export const OPENING_COUNTER = {
  value: OPENING_FACTS.burnedHa,
  decimals: 2,
  label: "Lahan terbakar di Kalbar, Jan–Jun 2026 (ha)",
} as const;

export type OpeningLabel = { text: string; x: number; y: number };

export type OpeningScene = {
  /** Kalimat besar di kiri bawah; kosong bila adegan tanpa kalimat. */
  line: string;
  /** Label kecil di sekeliling bentuk, letak 0–1 dari kiri atas layar. */
  labels: OpeningLabel[];
};

export const OPENING_SCENES: readonly OpeningScene[] = [
  {
    line: "Hampir setiap tahun, Kalimantan Barat terbakar.",
    labels: [],
  },
  {
    line: "Di bawah Pontianak ada 2.311,8 hektare gambut.",
    // Letak dan urutan muncul mengikuti video acuan (label bawah lebih dulu).
    labels: [
      { text: "Asap", x: 0.44, y: 0.715 },
      { text: "Gambut", x: 0.43, y: 0.175 },
      { text: "Sungai Kapuas", x: 0.7, y: 0.22 },
      { text: "Kanal", x: 0.2, y: 0.325 },
      { text: "Permukiman", x: 0.83, y: 0.44 },
      { text: "Titik api", x: 0.2, y: 0.565 },
      { text: "Kebun", x: 0.71, y: 0.66 },
    ],
  },
  {
    line: "Apinya di bawah tanah. Asapnya sampai ke rumahmu.",
    labels: [],
  },
  {
    line: "Kebakaran ini bisa dicegah. Mulai dari tahu.",
    labels: [],
  },
  {
    line: "",
    labels: [],
  },
];

/** Nama klaster jaringan (adegan 3) dan catatan pada klaster yang disorot. */
export const OPENING_NETWORK: { labels: Record<ClusterKey, string>; highlight: ClusterKey; note: string } = {
  labels: {
    gambut: "Gambut membara",
    api: "Titik api",
    asap: "Asap",
    kota: "Kota Pontianak",
    rumah: "Rumahmu",
  },
  highlight: "rumah",
  note: "Asap masuk lewat jendela dan ventilasi",
};

/** Teks grafik titik (adegan 4): muka air gambut tahun El Niño, model Modul Musim Api. */
export const OPENING_CHART = {
  legend: ["Aman (< 40 cm)", "Bahaya (40–60 cm)", "Mudah terbakar (> 60 cm)"],
  months: ["Jan", "Mar", "Mei", "Jul", "Sep", "Nov", "Des"],
  /** Judul anotasi di puncak: tanggal diisi dari data. */
  peakTitle: (date: string) => `${date} · Muka air terdalam`,
  peakNote: (cm: string) => `${cm} cm di bawah permukaan, gambut mudah terbakar`,
} as const;

/** Kartu judul penutup. */
export const OPENING_TITLE = {
  title: "Edukasi",
  subtitle: "Kenali gambut sebelum ia terbakar.",
  name: "Emberguard",
  role: "Media edukasi pencegahan karhutla Kalimantan Barat",
} as const;

export const OPENING_UI = {
  skip: "Lewati",
  skipLabel: "Lewati animasi pembuka dan buka daftar modul",
  dialogLabel: "Animasi pembuka menu Modul",
  /** Versi diam untuk pengguna yang meminta gerak dikurangi. */
  staticContinue: "Lanjut ke daftar modul",
  staticTitle: "Sebelum mulai",
} as const;
