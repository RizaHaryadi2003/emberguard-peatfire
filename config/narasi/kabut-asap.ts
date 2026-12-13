/**
 * Naskah narator Modul Kabut Asap: satu klip per babak, dibacakan saat pembaca
 * menekan "Dengarkan". Isinya sama dengan teks layar dan "Selengkapnya"
 * (config/i18n/id/modul/kabut-asap.ts) beserta sumbernya di dokumen acuan modul;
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

/** Audio sudah dibangkitkan di public/audio/narasi/kabut-asap/. Selama false, tombol Dengarkan tidak tampil. */
export const KABUT_NARRATION_READY = false;

export const KABUT_NARRATION: Record<string, { text: string; direction: string }> = {
  "babak-01": {
    text: "[curious] Asap gambut tampak seperti kabut, tetapi yang berbahaya tidak terlihat. Di dalam asap melayang butir-butir padat, dan yang paling berbahaya disebut PM dua koma lima: butir yang lebarnya dua koma lima mikrometer atau kurang. Satu mikrometer adalah seperseribu milimeter. Sehelai rambut lebarnya sekitar tujuh puluh mikrometer, jadi baru dua puluh delapan butir PM dua koma lima yang berjajar selebar sehelai rambut. [serious] Butir di bawah sepuluh mikrometer bisa masuk jauh ke paru-paru, dan hidung serta tenggorokan tidak cukup halus untuk menyaringnya.",
    direction: "Narator dokumenter yang hidup, untuk usia 17 tahun ke atas: ingin tahu, lalu tegas dan sungguh-sungguh. Tempo sedang, jeda wajar di antara kalimat.",
  },
  "babak-02": {
    text: "Asap gambut keluar dari bara yang membara pelan. Karena itu asapnya tetap rendah, dekat permukaan, dan bisa bertahan berhari-hari. Angin membawanya dari lahan yang terbakar di kabupaten sekitar ke kota. Stasiun pemantau mengukur PM dua koma lima setiap jam, dan mengubahnya menjadi satu angka: ISPU. Pada delapan Agustus pagi, ISPU Pontianak masih delapan puluh delapan, kategori Sedang. [serious] Sembilan belas hari kemudian angkanya tiga ratus dua belas, Berbahaya, kategori tertinggi. [softly] Sekolah dari TK sampai SMP belajar dari rumah selama tiga pekan, dan Wali Kota menyebut sekitar tiga ratus kasus infeksi saluran napas setiap hari.",
    direction: "Narator dokumenter yang hidup, untuk usia 17 tahun ke atas: tegas dan sungguh-sungguh, lalu lirih. Tempo sedang, jeda wajar di antara kalimat.",
  },
  "babak-03": {
    text: "[warmly] Saat harus keluar rumah di tengah asap, yang tersisa untuk melindungi napas adalah masker. Masker bekerja dengan dua cara: kainnya menyaring, dan tepinya harus rapat ke wajah. Bila tepinya renggang, udara mengambil jalan pintas lewat celah. [serious] Masker kain meloloskan sekitar tujuh puluh satu persen butir asap. Bahan masker medis menyaring dengan baik, tetapi sekitar separuh udara masuk lewat celah di tepinya, sehingga lima puluh tiga persen tetap terhirup. [encouraging] Hanya masker N sembilan puluh lima yang dipakai rapat yang menahan sekitar sembilan puluh empat persen.",
    direction: "Narator dokumenter yang hidup, untuk usia 17 tahun ke atas: hangat, lalu tegas dan sungguh-sungguh, lalu mengajak. Tempo sedang, jeda wajar di antara kalimat.",
  },
};
