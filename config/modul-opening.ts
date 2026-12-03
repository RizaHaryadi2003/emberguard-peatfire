// Naskah animasi pembuka menu Modul (halaman /modul).
//
// Enam adegan mengikuti video acuan: pita partikel 3D, pita miring yang
// diwarnai garis sapuan dengan label sumber samar, hub-hub berpendar, letupan
// goresan, grafik musim api, lalu huruf EDUKASI. Setiap angka di sini dicatat
// sumbernya di docs/md/acuan-modul/acuan-modul-opening.md; layar sendiri
// tidak menampilkan kutipan.
//
// Waktu dan letak bentuk bukan teks, jadi tidak ada di sini (lihat
// lib/opening/timeline.ts dan lib/opening/shapes.ts).

/** Angka yang muncul di layar. */
export const OPENING_FACTS = {
  /** SiPongi, Kalimantan Barat, Januari–Juni 2026 (acuan bagian 1). */
  burnedHa: 38310.86,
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
    line: "Setiap titik api tercatat.",
    // Label sumber kecil dan samar di sekeliling pita, muncul berurutan
    // (urutan dan letaknya mengikuti label di video acuan).
    labels: [
      { text: "Laporan warga", x: 0.41, y: 0.72 },
      { text: "BPBD", x: 0.19, y: 0.56 },
      { text: "SiPongi", x: 0.21, y: 0.31 },
      { text: "Satelit", x: 0.45, y: 0.17 },
      { text: "Patroli", x: 0.84, y: 0.47 },
    ],
  },
  // Hub tanpa teks di sekitarnya; hanya kalimat ini.
  { line: "Apinya di bawah tanah. Asapnya sampai ke rumahmu.", labels: [] },
  // Letupan goresan: tanpa kalimat.
  { line: "", labels: [] },
  { line: "Saat kemarau panjang, air gambut turun. Apinya menyusul.", labels: [] },
  // Huruf penutup: kalimat kecilnya ada di OPENING_TITLE.
  { line: "", labels: [] },
];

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

/** Teks grafik musim api (adegan 5): muka air gambut harian tahun El Niño, model Modul Musim Api. */
export const OPENING_CHART = {
  legend: ["Aman", "Rawan", "Terbakar"],
  normalLabel: "Tahun normal",
  axisY: "cm di bawah permukaan",
  ticks: [0, 20, 40, 60, 80, 100],
  /** Judul keterangan: tanggal diisi dari data (hari pertama kurva melewati 40 cm). */
  calloutTitle: (date: string) => `${date} · muka air melewati 40 cm`,
  calloutNote: "Kemarau panjang, gambut mulai rawan terbakar",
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
