/**
 * Naskah narator Modul Hutan Rawa Gambut: satu klip per babak, dibacakan saat pembaca
 * menekan "Dengarkan". Isinya sama dengan teks layar dan "Selengkapnya"
 * (config/i18n/id/modul/hutan-rawa.ts) beserta sumbernya di dokumen acuan modul;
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

/** Audio sudah dibangkitkan di public/audio/narasi/hutan-rawa/. Selama false, tombol Dengarkan tidak tampil. */
export const HUTAN_NARRATION_READY = false;

export const HUTAN_NARRATION: Record<string, { text: string; direction: string }> = {
  "babak-01": {
    text: "[warmly] Gambut di hutan rawa tidak rata. Ia menumpuk paling tebal di tengah, seperti kubah, dan menipis ke arah sungai. Hutan di atasnya ikut berubah. Makin ke tengah, gambutnya makin tebal, dan hutannya berganti tiga kali. [curious] Di puncak kubah Sebangau, di atas gambut setebal sepuluh sampai tiga belas meter, pohon tertingginya mencapai empat puluh lima meter.",
    direction: "Narator dokumenter yang hidup, untuk usia 17 tahun ke atas: hangat, lalu ingin tahu. Tempo sedang, jeda wajar di antara kalimat.",
  },
  "babak-02": {
    text: "[warmly] Air sungai membawa lumpur dan hara, tetapi hanya membasahi tepi hutan. Bagian tengah kubah lebih tinggi daripada jangkauan banjir sungai. [curious] Hutan di atas kubah hanya diberi makan oleh hujan dan debu. Karena itu kanopinya umumnya lebih rendah daripada hutan di tanah mineral, sekitar lima belas sampai dua puluh lima meter. Hutan tiang rendah bahkan hanya dua belas sampai lima belas meter.",
    direction: "Narator dokumenter yang hidup, untuk usia 17 tahun ke atas: hangat, lalu ingin tahu. Tempo sedang, jeda wajar di antara kalimat.",
  },
  "babak-03": {
    text: "[warmly] Hutan rawa gambut bukan hutan yang kosong. Peneliti mencatat penghuninya di Sebangau sejak tahun seribu sembilan ratus sembilan puluh tiga. Hutan tinggi di puncak kubah paling kaya jenis, dan paling banyak dihuni orangutan dan owa. [serious] Di hutan rawa gambut Sebangau tercatat empat puluh enam jenis satwa dan tumbuhan yang terancam punah secara global. [softly] Semuanya berdiri di atas gambut yang hanya bertahan selama ia basah.",
    direction: "Narator dokumenter yang hidup, untuk usia 17 tahun ke atas: hangat, lalu tegas dan sungguh-sungguh, lalu lirih. Tempo sedang, jeda wajar di antara kalimat.",
  },
};
