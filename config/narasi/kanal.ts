/**
 * Naskah narator Modul Kanal dan Pengeringan: satu klip per babak, dibacakan saat pembaca
 * menekan "Dengarkan". Isinya sama dengan teks layar dan "Selengkapnya"
 * (config/i18n/id/modul/kanal.ts) beserta sumbernya di dokumen acuan modul;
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

/** Audio sudah dibangkitkan di public/audio/narasi/kanal/. Selama false, tombol Dengarkan tidak tampil. */
export const KANAL_NARRATION_READY = false;

export const KANAL_NARRATION: Record<string, { text: string; direction: string }> = {
  "babak-01": {
    text: "[curious] Kanal digali untuk mengeringkan lahan. Begitu kanal terbuka, air di dalam gambut mengalir keluar sendiri, tanpa pompa. Gravitasi saja sudah cukup. Makin dalam kanalnya, makin dalam muka air tanah di sekitarnya turun. Muka air turun paling dalam di tepi kanal, lalu melandai menjauhinya. [serious] Muka air yang lebih dalam dari empat puluh sentimeter menaikkan risiko kebakaran gambut, dan kini menjadi batas dalam Peraturan Pemerintah nomor lima puluh tujuh tahun dua ribu enam belas.",
    direction: "Narator dokumenter yang hidup, untuk usia 17 tahun ke atas: ingin tahu, lalu tegas dan sungguh-sungguh. Tempo sedang, jeda wajar di antara kalimat.",
  },
  "babak-02": {
    text: "Tanah di tepi kanal sudah kering. Tetapi air juga mengalir ke kanal dari tanah di sekitarnya. [serious] Lahan yang rawan terbakar, dengan muka air lebih dalam dari empat puluh sentimeter, meluas jauh dari tepi kanal. Di Kalampangan, Kalimantan Tengah, satu kilometer dari kanal, muka air masih empat puluh sampai lima puluh sentimeter lebih dangkal daripada di tepinya. [softly] Satu kanal mengeringkan lahan jauh lebih luas daripada galiannya.",
    direction: "Narator dokumenter yang hidup, untuk usia 17 tahun ke atas: tegas dan sungguh-sungguh, lalu lirih. Tempo sedang, jeda wajar di antara kalimat.",
  },
  "babak-03": {
    text: "[serious] Gambut yang kering menyusut sendiri, tanpa api sama sekali. Permukaannya turun beberapa sentimeter setiap tahun, dan karbon yang tersimpan ribuan tahun terlepas ke udara. [softly] Penurunan ini tidak terlihat, karena terlalu lambat. Pada hutan gambut yang dikeringkan, permukaan turun sekitar tujuh sentimeter per tahun untuk tiap satu meter muka air turun, dan terus berlangsung selama drainasenya dijaga.",
    direction: "Narator dokumenter yang hidup, untuk usia 17 tahun ke atas: tegas dan sungguh-sungguh, lalu lirih. Tempo sedang, jeda wajar di antara kalimat.",
  },
  "babak-04": {
    text: "[hopeful] Sekat menahan air di dalam kanal. Muka airnya naik, dan lahan ini tidak lagi rawan terbakar. Di Kalampangan, sekat kanal menaikkan muka air sampai sekitar empat ratus meter di kiri dan kanan kanal. [softly] Tetapi tanah yang sudah melesak tidak ikut naik. Permukaannya tetap di tempatnya yang baru, di bawah tinggi semula. Airnya bisa dikembalikan... [serious] Tanahnya tidak.",
    direction: "Narator dokumenter yang hidup, untuk usia 17 tahun ke atas: penuh harap, lalu lirih, lalu tegas dan sungguh-sungguh. Tempo sedang, jeda wajar di antara kalimat.",
  },
};
