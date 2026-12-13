/**
 * Naskah narator Modul Anatomi Gambut: satu klip per babak, dibacakan saat pembaca
 * menekan "Dengarkan". Isinya sama dengan teks layar dan "Selengkapnya"
 * (config/i18n/id/modul/anatomi.ts) beserta sumbernya di dokumen acuan modul;
 * tidak ada klaim baru. Perintah layar (seret, klik) tidak dibacakan.
 * Gaya: narator dokumenter yang tenang untuk usia 17 tahun ke atas; angka dan
 * satuan dieja; tanpa penanda emosi.
 *
 * File ini sengaja tanpa impor, supaya scripts/build-narration.mts dapat
 * membacanya langsung dengan Node. Bila teks layar berubah, ubah juga di sini.
 */

/** Audio sudah dibangkitkan di public/audio/narasi/anatomi/. Selama false, tombol Dengarkan tidak tampil. */
export const ANATOMI_NARRATION_READY = false;

export const ANATOMI_NARRATION: Record<string, { text: string; direction: string }> = {
  "babak-01": {
    text: "Gambut terbentuk dari batang, akar, dan daun yang tertimbun di rawa yang selalu tergenang. Karena kekurangan oksigen, sisa tumbuhan itu tidak membusuk sempurna. Ia menumpuk, sedikit demi sedikit. Sebuah lahan baru disebut gambut bila tebal bahan organiknya paling sedikit lima puluh sentimeter.",
    direction: "Tenang dan jelas, seperti narator dokumenter. Tempo sedang; jeda singkat di antara kalimat.",
  },
  "babak-02": {
    text: "Pada gambut di tepi Sungai Kapuas ini, makin ke bawah, makin matang. Dari atas ke bawah, seratnya berangsur hilang. Di atas ada fibrik, yang masih mentah dan berserat. Di tengah hemik, yang setengah matang. Di bawah saprik, yang halus. Tiga tingkat kematangan inilah yang dipakai untuk mengenali gambut.",
    direction: "Tenang dan jelas, seperti narator dokumenter. Tempo sedang; jeda singkat di antara kalimat.",
  },
  "babak-03": {
    text: "Gambut bekerja seperti spons. Sebagian besar volumenya berupa pori, dan dalam keadaan alami, pori itu penuh berisi air. Pada gambut fibrik, sekitar sembilan puluh persen volumenya adalah pori. Satu kilogram gambut fibrik kering dapat menahan delapan setengah sampai lebih dari tiga puluh kilogram air, sedangkan saprik yang lebih matang dan rapat menahan kurang dari empat setengah kilogram. Muka air tanah berada dekat permukaan, sehingga gambut tetap basah sepanjang tahun, bahkan saat kemarau.",
    direction: "Tenang dan jelas, seperti narator dokumenter. Tempo sedang; jeda singkat di antara kalimat.",
  },
  "babak-04": {
    text: "Kanal dan kemarau panjang menurunkan muka air tanah. Gambut di atas air itu mengering, dan berubah menjadi bahan bakar. Bila muka air tanah turun lebih dalam dari nol koma empat meter, ekosistem gambut dinyatakan rusak. Tiga puluh sentimeter gambut membutuhkan sekitar empat ratus tahun untuk terbentuk, dan bisa hilang dalam waktu kurang dari sepuluh tahun.",
    direction: "Tenang dan jelas, seperti narator dokumenter. Tempo sedang; jeda singkat di antara kalimat.",
  },
};
