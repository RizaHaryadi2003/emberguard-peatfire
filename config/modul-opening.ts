// Naskah animasi pembuka menu Modul (halaman /modul).
//
// Lima adegan: siluet Kalimantan Barat, Kota Pontianak dan gambutnya, asap
// menuju kota, partikel yang tenang, lalu kata EDUKASI. Setiap angka di sini
// dicatat sumbernya di docs/md/acuan-modul/acuan-modul-opening.md; layar
// sendiri tidak menampilkan kutipan.
//
// Waktu tiap adegan bukan teks, jadi tidak ada di sini (lihat
// lib/opening/timeline.ts).

/** Penghitung di pojok kanan atas. */
export type OpeningCounter = {
  /** Angka akhir yang dicapai penghitung. */
  value: number;
  /** Banyak angka di belakang koma. */
  decimals: number;
  /** Satuan sesudah angka. */
  unit: string;
  /** Keterangan kecil di bawah angka. */
  caption: string;
};

export type OpeningScene = {
  /** Kalimat besar di kiri bawah; kosong bila adegan tanpa kalimat. */
  line: string;
  counter: OpeningCounter | null;
  /** Label kecil samar yang melayang di sekeliling siluet. */
  labels: { text: string; x: number; y: number }[];
};

export const OPENING_SCENES: readonly OpeningScene[] = [
  {
    line: "Hampir setiap tahun, Kalimantan Barat terbakar.",
    // SiPongi, Januari–Juni 2026 (acuan-modul-opening.md, bagian 1).
    counter: { value: 38310.86, decimals: 2, unit: "ha", caption: "Lahan terbakar, Januari–Juni 2026" },
    labels: [
      { text: "Titik api", x: 0.88, y: 0.27 },
      { text: "Kanal", x: 0.32, y: 0.36 },
      { text: "Gambut", x: 0.4, y: 0.66 },
    ],
  },
  {
    line: "Di bawah kota ini ada 2.311,8 hektare gambut.",
    // Parabi dkk. (2026), sama dengan Modul 01 (acuan-modul-opening.md, bagian 2).
    counter: { value: 2311.8, decimals: 1, unit: "ha", caption: "Gambut di Kota Pontianak" },
    labels: [
      { text: "Gambut", x: 0.84, y: 0.22 },
      { text: "Kanal", x: 0.33, y: 0.3 },
    ],
  },
  {
    line: "Apinya di bawah tanah. Asapnya sampai ke rumahmu.",
    counter: null,
    labels: [
      { text: "Asap", x: 0.4, y: 0.14 },
      { text: "Titik api", x: 0.84, y: 0.7 },
    ],
  },
  {
    line: "Kebakaran ini bisa dicegah. Mulai dari tahu.",
    counter: null,
    labels: [],
  },
  {
    line: "",
    counter: null,
    labels: [],
  },
];

/** Kata yang dibentuk partikel pada adegan terakhir. */
export const OPENING_WORD = "EDUKASI";

export const OPENING_UI = {
  skip: "Lewati",
  skipLabel: "Lewati animasi pembuka dan buka daftar modul",
  dialogLabel: "Animasi pembuka menu Modul",
  /** Versi diam untuk pengguna yang meminta gerak dikurangi. */
  staticContinue: "Lanjut ke daftar modul",
  staticTitle: "Sebelum mulai",
} as const;
