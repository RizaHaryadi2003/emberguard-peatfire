/**
 * Naskah narator Modul Gambut di Sekitarmu: satu klip per babak, dibacakan saat pembaca
 * menekan "Dengarkan". Isinya sama dengan teks layar dan "Selengkapnya"
 * (config/i18n/id/modul/sekitarmu.ts) beserta sumbernya di dokumen acuan modul;
 * tidak ada klaim baru. Perintah layar (seret, klik) tidak dibacakan.
 * Gaya: narator dokumenter yang tenang untuk usia 17 tahun ke atas; angka dan
 * satuan dieja; tanpa penanda emosi.
 *
 * File ini sengaja tanpa impor, supaya scripts/build-narration.mts dapat
 * membacanya langsung dengan Node. Bila teks layar berubah, ubah juga di sini.
 */

/** Audio sudah dibangkitkan di public/audio/narasi/sekitarmu/. Selama false, tombol Dengarkan tidak tampil. */
export const SEKITARMU_NARRATION_READY = false;

export const SEKITARMU_NARRATION: Record<string, { text: string; direction: string }> = {
  "babak-01": {
    text: "Indonesia menyimpan salah satu hamparan gambut tropis terluas di dunia, dan gambut terdalamnya ada di Sumatra dan Kalimantan. Menurut pemetaan tahun dua ribu tiga belas sampai dua ribu sembilan belas, luas gambut Indonesia sekitar tiga belas koma empat tiga juta hektare. Sebagian di antaranya ada di kota tempat kamu tinggal.",
    direction: "Tenang dan jelas, seperti narator dokumenter. Tempo sedang; jeda singkat di antara kalimat.",
  },
  "babak-02": {
    text: "Kota Pontianak terbagi enam kecamatan, dibelah Sungai Kapuas dan Sungai Landak. Sebagian kota ini berdiri di atas gambut, sisanya tanah endapan sungai. Menurut pemeriksaan langsung di enam ratus empat belas titik, hanya dua kecamatan yang bergambut: empat puluh dua persen Pontianak Utara, dan tiga puluh enam persen Pontianak Tenggara. Luas gambut Kota Pontianak sekitar dua puluh tiga koma satu kilometer persegi.",
    direction: "Tenang dan jelas, seperti narator dokumenter. Tempo sedang; jeda singkat di antara kalimat.",
  },
  "babak-03": {
    text: "Gambut di bawah kota ini tidak tipis. Peneliti mengebor dan mengukurnya di beberapa jalan di Pontianak Tenggara. Di sekitar Jalan Reformasi Untan, lapisan gambutnya setebal tiga sampai lima belas meter: beberapa kali tinggi badanmu.",
    direction: "Tenang dan jelas, seperti narator dokumenter. Tempo sedang; jeda singkat di antara kalimat.",
  },
  "babak-04": {
    text: "Lahan gambut di Pontianak terbakar berulang, hampir setiap tahun. Lahan yang sama terbakar lagi pada kemarau berikutnya, karena gambutnya tetap kering. Api menyala tepat di atas gambut setebal beberapa meter.",
    direction: "Tenang dan jelas, seperti narator dokumenter. Tempo sedang; jeda singkat di antara kalimat.",
  },
};
