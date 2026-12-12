// Kamus Beranda, Bahasa Indonesia (bahasa sumber). Bentuknya menjadi tipe
// untuk bahasa lain (HomeDict). Alamat tombol dan tautan diatur di
// config/hero-content.ts karena bukan teks.

export const home = {
  /** Pembuka beranda (nama situs diketik, rangkong terbang). */
  intro: {
    label: (brand: string) =>
      `${brand}: nama situs diketik, lalu sebuah titik memantul dan berubah menjadi rangkong badak yang terbang mengitarinya`,
    skip: "Lewati",
  },
  /** Label kecil di atas judul: awalan tetap, kata terakhir bergantian. */
  eyebrow: { prefix: "Saatnya", words: ["memahami", "mencegah", "bertindak"] },
  heading: { line1: "Sebelum bara", line2: "menjadi bencana" },
  /** Dua tombol di bawah judul: utama (padat) dan kedua (bergaris tepi). */
  /** Satu kalimat di bawah judul: situs ini tentang apa. */
  summary: "Belajar lewat animasi interaktif: kenapa lahan gambut terbakar, dan apa yang bisa kamu lakukan.",
  actions: { primary: "Mulai Modul", secondary: "Coba Simulasi" },
  /** Tautan ke Panduan di bawah kedua tombol, untuk keadaan mendesak. */
  urgent: "Melihat api atau asap? Buka panduannya",
  /**
   * Bagian "Kenapa ini penting" di bawah hero: satu gagasan inti, satu
   * tautan ke Modul Bara, dan gambar potongan tanah gambut berlabel.
   */
  why: {
    /** Label kecil di atas judul. */
    eyebrow: "Kenapa ini penting",
    title: "Yang terlihat baru sebagian",
    body: "Di lahan gambut, api di permukaan bisa padam sementara baranya masih merambat di dalam tanah. Di sini kamu bisa melihat bagian yang tidak terlihat itu, lalu mencoba cara mencegahnya.",
    link: "Lihat bara di bawah tanah",
    /** Teks alternatif gambar, dibacakan pembaca layar. */
    alt: "Gambar garis potongan tanah gambut. Di atas permukaan, bagian yang terlihat, ada pohon, perdu, rumput, dan bekas api yang sudah padam dengan asap tipis. Di bawah permukaan, bagian yang tersembunyi, bara oranye merambat menyamping di dalam lapisan gambut, tepat di bawah asap itu. Lebih ke bawah ada garis muka air, dan gambut di bawahnya basah.",
    labels: { surface: "Permukaan", ember: "Bara", water: "Muka air", seen: "Terlihat", hidden: "Tersembunyi" },
  },
};

export type HomeDict = typeof home;
