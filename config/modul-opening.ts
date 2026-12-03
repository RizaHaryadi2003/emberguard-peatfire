// Naskah animasi pembuka menu Modul (halaman /modul).
//
// Enam adegan mengikuti video acuan: pita partikel 3D, Kota Pontianak dengan
// titik gambut menyala, jaringan dari api sampai ke rumah, letupan goresan,
// grafik musim api, lalu huruf EDUKASI dari partikel. Setiap angka di sini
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

/** Penghitung di pojok kanan atas; naik terus sepanjang tayangan. */
export const OPENING_COUNTER = {
  value: OPENING_FACTS.burnedHa,
  decimals: 2,
  label: "Lahan terbakar Jan–Jun 2026 (ha)",
} as const;

export type OpeningLabel = { text: string; x: number; y: number };

export type OpeningScene = {
  /** Kalimat besar di kiri bawah; kosong bila adegan tanpa kalimat. */
  line: string;
  /** Label kecil di sekeliling bentuk, letak 0–1 dari kiri atas layar. */
  labels: OpeningLabel[];
};

export const OPENING_SCENES: readonly OpeningScene[] = [
  { line: "Hampir setiap tahun, Kalimantan Barat terbakar.", labels: [] },
  {
    line: "Di bawah Pontianak ada 2.311,8 hektare gambut.",
    // Label suasana di sekeliling peta, muncul berurutan seperti video acuan.
    labels: [
      { text: "Gambut", x: 0.4, y: 0.16 },
      { text: "Sungai Kapuas", x: 0.69, y: 0.2 },
      { text: "Kanal", x: 0.2, y: 0.33 },
      { text: "Permukiman", x: 0.82, y: 0.44 },
      { text: "Titik api", x: 0.21, y: 0.57 },
      { text: "Kebun", x: 0.7, y: 0.67 },
      { text: "Asap", x: 0.43, y: 0.72 },
    ],
  },
  { line: "Apinya di bawah tanah. Asapnya sampai ke rumahmu.", labels: [] },
  // Letupan goresan: tanpa kalimat.
  { line: "", labels: [] },
  { line: "Saat kemarau panjang, air gambut turun. Apinya menyusul.", labels: [] },
  // Huruf penutup: kalimat kecilnya ada di OPENING_TITLE.
  { line: "", labels: [] },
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

/** Nama bulan lengkap untuk keterangan grafik. */
export const MONTH_LONG = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
] as const;

/** Teks grafik musim api (adegan 5): muka air gambut tahun El Niño, model Modul Musim Api. */
export const OPENING_CHART = {
  legend: ["Aman", "Rawan", "Terbakar"],
  axisY: "Kedalaman muka air (cm)",
  ticks: [0, 20, 40, 60, 80, 100],
  /** Judul keterangan: tanggal diisi dari data (hari pertama melewati 40 cm). */
  calloutTitle: (date: string) => `${date} · muka air melewati 40 cm`,
  calloutNote: "Kemarau panjang, gambut mulai rawan terbakar",
  normalLabel: "Tahun normal",
  source: "Simulasi Modul Musim Api, tahun El Niño",
} as const;

/** Huruf penutup dan kalimat kecil di bawahnya. */
export const OPENING_TITLE = {
  title: "EDUKASI",
  line: "Kebakaran ini bisa dicegah. Mulai dari tahu.",
} as const;

export const OPENING_UI = {
  skip: "Lewati",
  skipLabel: "Lewati animasi pembuka dan buka daftar modul",
  dialogLabel: "Animasi pembuka menu Modul",
  /** Versi diam untuk pengguna yang meminta gerak dikurangi. */
  staticContinue: "Lanjut ke daftar modul",
  staticTitle: "Sebelum mulai",
} as const;
