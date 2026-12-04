// Naskah animasi pembuka menu Modul (halaman /modul).
//
// Enam adegan mengikuti video acuan: pita partikel 3D, pita miring yang
// diwarnai garis sapuan, hub-hub berpendar, letupan goresan, grafik musim api,
// lalu kamera maju menembus titik-titik grafik menuju daftar modul. Setiap angka di sini dicatat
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

/** Penghitung di pojok kanan atas; naik terus sampai kamera mulai maju menembus grafik. */
export const OPENING_COUNTER = {
  value: OPENING_FACTS.burnedHa,
  decimals: 2,
  label: "Lahan terbakar Jan–Jun 2026 (ha)",
} as const;

export type OpeningScene = {
  /** Kalimat besar di kiri bawah; kosong bila adegan tanpa kalimat. */
  line: string;
};

export const OPENING_SCENES: readonly OpeningScene[] = [
  { line: "Hampir setiap tahun, Kalimantan Barat terbakar." },
  { line: "Setiap titik api tercatat." },
  // Hub tanpa teks di sekitarnya; hanya kalimat ini.
  { line: "Apinya di bawah tanah. Asapnya sampai ke rumahmu." },
  // Letupan goresan: tanpa kalimat.
  { line: "" },
  { line: "Saat kemarau panjang, air gambut turun. Apinya menyusul." },
  // Maju menembus grafik menuju daftar modul: tanpa kalimat.
  { line: "" },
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
  /** Judul keterangan: tanggal diisi dari data mentah model (hari pertama muka air turun lebih dari 40 cm). */
  calloutTitle: (date: string) => `${date} · muka air melewati 40 cm`,
  calloutNote: "Kemarau panjang, gambut mulai rawan terbakar",
  source: "Simulasi Modul Musim Api, tahun El Niño",
} as const;

export const OPENING_UI = {
  /** Tanpa tombol Lewati: klik atau tombol apa pun melewati pembuka. Hanya untuk pembaca layar. */
  skipHint: "Klik atau tekan tombol apa saja untuk melewati animasi dan membuka daftar modul.",
  dialogLabel: "Animasi pembuka menu Modul",
  /** Versi diam untuk pengguna yang meminta gerak dikurangi: grafik diam lalu tombol ini. */
  staticContinue: "Lanjut ke daftar modul",
} as const;
