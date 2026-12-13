/**
 * Naskah narator Modul Hutan Rawa Gambut: satu klip per babak, dibacakan saat pembaca
 * menekan "Dengarkan". Isinya sama dengan teks layar dan "Selengkapnya"
 * (config/i18n/id/modul/hutan-rawa.ts) beserta sumbernya di dokumen acuan modul;
 * tidak ada klaim baru. Perintah layar (seret, klik) tidak dibacakan.
 * Gaya: narator dokumenter yang tenang untuk usia 17 tahun ke atas; angka dan
 * satuan dieja; tanpa penanda emosi.
 *
 * File ini sengaja tanpa impor, supaya scripts/build-narration.mts dapat
 * membacanya langsung dengan Node. Bila teks layar berubah, ubah juga di sini.
 */

/** Audio sudah dibangkitkan di public/audio/narasi/hutan-rawa/. Selama false, tombol Dengarkan tidak tampil. */
export const HUTAN_NARRATION_READY = false;

export const HUTAN_NARRATION: Record<string, { text: string; direction: string }> = {
  "babak-01": {
    text: "Gambut di hutan rawa tidak rata. Ia menumpuk paling tebal di tengah, seperti kubah, dan menipis ke arah sungai. Hutan di atasnya ikut berubah. Makin ke tengah, gambutnya makin tebal, dan hutannya berganti tiga kali. Di puncak kubah Sebangau, di atas gambut setebal sepuluh sampai tiga belas meter, pohon tertingginya mencapai empat puluh lima meter.",
    direction: "Tenang dan jelas, seperti narator dokumenter. Tempo sedang; jeda singkat di antara kalimat.",
  },
  "babak-02": {
    text: "Air sungai membawa lumpur dan hara, tetapi hanya membasahi tepi hutan. Bagian tengah kubah lebih tinggi daripada jangkauan banjir sungai. Hutan di atas kubah hanya diberi makan oleh hujan dan debu. Karena itu kanopinya umumnya lebih rendah daripada hutan di tanah mineral, sekitar lima belas sampai dua puluh lima meter. Hutan tiang rendah bahkan hanya dua belas sampai lima belas meter.",
    direction: "Tenang dan jelas, seperti narator dokumenter. Tempo sedang; jeda singkat di antara kalimat.",
  },
  "babak-03": {
    text: "Hutan rawa gambut bukan hutan yang kosong. Peneliti mencatat penghuninya di Sebangau sejak tahun seribu sembilan ratus sembilan puluh tiga. Hutan tinggi di puncak kubah paling kaya jenis, dan paling banyak dihuni orangutan dan owa. Di hutan rawa gambut Sebangau tercatat empat puluh enam jenis satwa dan tumbuhan yang terancam punah secara global. Semuanya berdiri di atas gambut yang hanya bertahan selama ia basah.",
    direction: "Tenang dan jelas, seperti narator dokumenter. Tempo sedang; jeda singkat di antara kalimat.",
  },
};
