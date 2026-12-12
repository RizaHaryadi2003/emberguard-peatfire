// Kamus Beranda, Bahasa Indonesia (bahasa sumber). Bentuknya menjadi tipe
// untuk bahasa lain (HomeDict). Alamat tombol dan faktor yang diperbesar
// diatur di config/hero-content.ts karena bukan teks.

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
   * Urutan teks saat beranda digulir: kalimat pembuka → kutipan → satu
   * paragraf → kalimat jembatan menuju roda faktor.
   * Kalimat pembuka dan kutipan sengaja berbahasa Inggris (permintaan
   * pengguna, sementara mengikuti acuan), jadi sama di kedua bahasa.
   */
  story: {
    label: "Pengantar",
    opening: "The Art and Science of Breathwork",
    /** Kutipan Friedrich Nietzsche (Der Wille zur Macht, catatan 822). */
    quote: { text: "We have art in order not to die of the truth.", author: "Friedrich Nietzsche" },
    /** DRAF — paragraf sementara tulisan Claude; menjembatani ke roda faktor. */
    paragraph:
      "Kebakaran hutan dan lahan tidak pernah punya satu penyebab. Api memang berawal dari satu percikan, tetapi ia tumbuh karena banyak hal sekaligus: lahan yang dikeringkan, kemarau yang memanjang, aturan yang lemah, dan pengetahuan yang belum sampai. Untuk mencegahnya, kita perlu melihat semuanya.",
    bridge: ["Kenapa karhutla terus terjadi?", "Faktornya banyak,", "yaitu…"],
  },
  /**
   * Roda faktor karhutla, dimulai dari atas searah jarum jam (DRAF, delapan
   * faktor). Urutan sama di semua bahasa; yang diperbesar di akhir ditentukan
   * FACTOR_FOCUS di config/hero-content.ts.
   * "Praktik Membakar" (dulu "Budaya Membakar"): yang disorot cara membuka
   * lahan, bukan budaya masyarakat, supaya tidak menyalahkan warga.
   */
  factors: ["Ekonomi", "Politik", "Edukasi", "Hukum", "Iklim", "Kanal & Drainase", "Praktik Membakar", "Sengketa Lahan"],
};

export type HomeDict = typeof home;
