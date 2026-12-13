/**
 * Naskah narator Modul Musim Api: satu klip per babak, dibacakan saat pembaca
 * menekan "Dengarkan". Isinya sama dengan teks layar dan "Selengkapnya"
 * (config/i18n/id/modul/musim-api.ts) beserta sumbernya di dokumen acuan modul;
 * tidak ada klaim baru. Perintah layar (seret, klik) tidak dibacakan.
 * Gaya: narator dokumenter yang tenang untuk usia 17 tahun ke atas; angka dan
 * satuan dieja; tag ekspresi
 * Eleven v3 secukupnya (paling banyak tiga per klip, lihat EXPRESSION_TAGS di
 * lib/narration.ts). Tag ikut dikirim ke ElevenLabs, tetapi tidak pernah
 * tampil di layar karena teks layar diambil dari config/i18n.
 *
 * File ini sengaja tanpa impor, supaya scripts/build-narration.mts dapat
 * membacanya langsung dengan Node. Bila teks layar berubah, ubah juga di sini.
 */

/** Audio sudah dibangkitkan di public/audio/narasi/musim-api/. Selama false, tombol Dengarkan tidak tampil. */
export const MUSIM_NARRATION_READY = false;

export const MUSIM_NARRATION: Record<string, { text: string; direction: string }> = {
  "babak-01": {
    text: "[warmly] Pontianak berada tepat di garis khatulistiwa, sehingga kemaraunya tidak panjang seperti di selatan Kalimantan. Dalam setahun ada dua masa kering yang pendek: Februari sampai Maret, dan Agustus. Di antaranya, hujan turun hampir setiap hari. Begitu hujan datang lagi, pori gambut terisi, dan air naik kembali ke permukaan. [hopeful] Di tahun biasa, air tidak pernah turun sampai empat puluh sentimeter, sehingga gambut tetap cukup basah untuk tidak terbakar.",
    direction: "Narator dokumenter yang hidup, untuk usia 17 tahun ke atas: hangat, lalu penuh harap. Tempo sedang, jeda wajar di antara kalimat.",
  },
  "babak-02": {
    text: "Saat hujan berhenti, gambut terus kehilangan air. Air diisap akar tumbuhan, dan menguap ke udara. Di lahan yang sudah berparit, muka airnya turun kira-kira satu koma tiga sentimeter setiap hari. [serious] Setelah dua belas hari lagi tanpa hujan, air lewat empat puluh sentimeter, dan gambut di atasnya cukup kering untuk tersulut. Setelah dua puluh delapan hari, air lewat enam puluh sentimeter, dan lahan terbakar. [ominous] Apinya tidak bertambah sedikit demi sedikit, melainkan melonjak begitu ambang itu dilewati. Ambang ini diukur di Kubu Raya, tetangga Pontianak.",
    direction: "Narator dokumenter yang hidup, untuk usia 17 tahun ke atas: tegas dan sungguh-sungguh, lalu pelan dan muram. Tempo sedang, jeda wajar di antara kalimat.",
  },
  "babak-03": {
    text: "[curious] El Niño tidak menyalakan api. Ia membuat hujan Agustus sampai Oktober jauh berkurang, sehingga kemarau Agustus tersambung sampai Oktober. Tahun dua ribu dua puluh enam adalah tahun El Niño. Di Stasiun Klimatologi BMKG Kalimantan Barat, hujan September hanya sekitar empat puluh persen dari biasanya. [serious] Dengan hampir tiga bulan tanpa cukup hujan, air turun jauh di bawah enam puluh sentimeter, dan tinggal di sana dua bulan. [hopeful] Api baru reda setelah hujan November mengisi gambut lagi. Di pulau Kalimantan, luas lahan yang terbakar pada tahun kekeringan sekitar sepuluh kali tahun biasa.",
    direction: "Narator dokumenter yang hidup, untuk usia 17 tahun ke atas: ingin tahu, lalu tegas dan sungguh-sungguh, lalu penuh harap. Tempo sedang, jeda wajar di antara kalimat.",
  },
};
