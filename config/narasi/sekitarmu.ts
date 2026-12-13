/**
 * Naskah narator Modul Gambut di Sekitarmu: satu klip per babak, dibacakan saat pembaca
 * menekan "Dengarkan". Isinya sama dengan teks layar dan "Selengkapnya"
 * (config/i18n/id/modul/sekitarmu.ts) beserta sumbernya di dokumen acuan modul;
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

/** Audio sudah dibangkitkan di public/audio/narasi/sekitarmu/. Selama false, tombol Dengarkan tidak tampil. */
export const SEKITARMU_NARRATION_READY = false;

export const SEKITARMU_NARRATION: Record<string, { text: string; direction: string }> = {
  "babak-01": {
    text: "[warmly] Indonesia menyimpan salah satu hamparan gambut tropis terluas di dunia, dan gambut terdalamnya ada di Sumatra dan Kalimantan. Menurut pemetaan tahun dua ribu tiga belas sampai dua ribu sembilan belas, luas gambut Indonesia sekitar tiga belas koma empat tiga juta hektare. [curious] Sebagian di antaranya ada di kota tempat kamu tinggal.",
    direction: "Narator dokumenter yang hidup, untuk usia 17 tahun ke atas: hangat, lalu ingin tahu. Tempo sedang, jeda wajar di antara kalimat.",
  },
  "babak-02": {
    text: "[warmly] Kota Pontianak terbagi enam kecamatan, dibelah Sungai Kapuas dan Sungai Landak. Sebagian kota ini berdiri di atas gambut, sisanya tanah endapan sungai. [curious] Menurut pemeriksaan langsung di enam ratus empat belas titik, hanya dua kecamatan yang bergambut: empat puluh dua persen Pontianak Utara, dan tiga puluh enam persen Pontianak Tenggara. Luas gambut Kota Pontianak sekitar dua puluh tiga koma satu kilometer persegi.",
    direction: "Narator dokumenter yang hidup, untuk usia 17 tahun ke atas: hangat, lalu ingin tahu. Tempo sedang, jeda wajar di antara kalimat.",
  },
  "babak-03": {
    text: "[curious] Gambut di bawah kota ini tidak tipis. Peneliti mengebor dan mengukurnya di beberapa jalan di Pontianak Tenggara. [serious] Di sekitar Jalan Reformasi Untan, lapisan gambutnya setebal tiga sampai lima belas meter... beberapa kali tinggi badanmu.",
    direction: "Narator dokumenter yang hidup, untuk usia 17 tahun ke atas: ingin tahu, lalu tegas dan sungguh-sungguh. Tempo sedang, jeda wajar di antara kalimat.",
  },
  "babak-04": {
    text: "[serious] Lahan gambut di Pontianak terbakar berulang, hampir setiap tahun. Lahan yang sama terbakar lagi pada kemarau berikutnya, karena gambutnya tetap kering. [ominous] Api menyala tepat di atas gambut setebal beberapa meter.",
    direction: "Narator dokumenter yang hidup, untuk usia 17 tahun ke atas: tegas dan sungguh-sungguh, lalu pelan dan muram. Tempo sedang, jeda wajar di antara kalimat.",
  },
};
