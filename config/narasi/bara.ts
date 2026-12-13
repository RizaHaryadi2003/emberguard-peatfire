/**
 * Naskah narator Modul Bara di Bawah Tanah: satu klip per babak, dibacakan saat pembaca
 * menekan "Dengarkan". Isinya sama dengan teks layar dan "Selengkapnya"
 * (config/i18n/id/modul/bara.ts) beserta sumbernya di dokumen acuan modul;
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

/** Audio sudah dibangkitkan di public/audio/narasi/bara/. Selama false, tombol Dengarkan tidak tampil. */
export const BARA_NARRATION_READY = false;

export const BARA_NARRATION: Record<string, { text: string; direction: string }> = {
  "babak-01": {
    text: "[curious] Kebakaran gambut paling sering berawal dari api pembukaan lahan. Tetapi api yang besar saja tidak cukup. Titik panas di gambut baru berkembang bila panasnya bertahan di satu tempat selama satu sampai dua jam. Kalau tidak, titik itu hilang dengan sendirinya. Panas yang bertahan cukup lama masuk ke dalam gambut, lalu berubah menjadi bara. [serious] Arang gambut Kalimantan mulai menyala pada suhu tiga ratus empat puluh sampai tiga ratus enam puluh sembilan derajat Celsius. Di dalam gambut, suhu tertinggi yang pernah terukur mencapai empat ratus tujuh puluh sampai tujuh ratus derajat.",
    direction: "Narator dokumenter yang hidup, untuk usia 17 tahun ke atas: ingin tahu, lalu tegas dan sungguh-sungguh. Tempo sedang, jeda wajar di antara kalimat.",
  },
  "babak-02": {
    text: "[curious] Bara menjalar ke samping, dan turun ke dalam. Mula-mula ia bergerak cepat di dua puluh sentimeter teratas. Lalu sebagian masuk ke lapisan yang lebih dalam, dan melambat, sampai separuh atau sepertiga kecepatannya semula. Bara berhenti di gambut yang masih basah. [serious] Di bawah permukaan, bara gambut dapat bertahan berminggu-minggu, bahkan melewati hujan pertama.",
    direction: "Narator dokumenter yang hidup, untuk usia 17 tahun ke atas: ingin tahu, lalu tegas dan sungguh-sungguh. Tempo sedang, jeda wajar di antara kalimat.",
  },
  "babak-03": {
    text: "Di permukaan, yang terlihat sering hanya asap yang keluar dari tanah. Menyiram sedikit membuat asap itu surut, dan lahan tampak aman. [ominous] Padahal... baranya masih hidup di bawah. Begitu tanah di atasnya kering lagi, bara itu naik, dan permukaannya menyala kembali. [serious] Bara gambut yang dalam tetap sulit padam walau hujan lebat, karena air yang mengalir lewat retakan tidak terserap oleh gambut yang sudah kering.",
    direction: "Narator dokumenter yang hidup, untuk usia 17 tahun ke atas: pelan dan muram, lalu tegas dan sungguh-sungguh. Tempo sedang, jeda wajar di antara kalimat.",
  },
  "babak-04": {
    text: "[hopeful] Bara berhenti bila air benar-benar sampai ke tempatnya. Di lahan gambut, rambatan bara yang dalam berhenti saat muka air tanah naik di akhir musim kering. [serious] Karena itu, pada ekosistem gambut budidaya, muka air tanah wajib dijaga tidak lebih dalam dari nol koma empat meter.",
    direction: "Narator dokumenter yang hidup, untuk usia 17 tahun ke atas: penuh harap, lalu tegas dan sungguh-sungguh. Tempo sedang, jeda wajar di antara kalimat.",
  },
};
