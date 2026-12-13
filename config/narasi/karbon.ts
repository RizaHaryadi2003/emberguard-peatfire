/**
 * Naskah narator Modul Gudang Karbon: satu klip per babak, dibacakan saat pembaca
 * menekan "Dengarkan". Isinya sama dengan teks layar dan "Selengkapnya"
 * (config/i18n/id/modul/karbon.ts) beserta sumbernya di dokumen acuan modul;
 * tidak ada klaim baru. Perintah layar (seret, klik) tidak dibacakan.
 * Gaya: narator dokumenter yang tenang untuk usia 17 tahun ke atas; angka dan
 * satuan dieja; tanpa penanda emosi.
 *
 * File ini sengaja tanpa impor, supaya scripts/build-narration.mts dapat
 * membacanya langsung dengan Node. Bila teks layar berubah, ubah juga di sini.
 */

/** Audio sudah dibangkitkan di public/audio/narasi/karbon/. Selama false, tombol Dengarkan tidak tampil. */
export const KARBON_NARRATION_READY = false;

export const KARBON_NARRATION: Record<string, { text: string; direction: string }> = {
  "babak-01": {
    text: "Gambut adalah gudang karbon. Sekitar separuh bobot keringnya adalah karbon. Yang terbakar pada kebakaran gambut bukan hanya yang ada di permukaan. Api masuk ke dalam, dan menghabiskan lapisan demi lapisan. Setiap meter gambut yang hilang dari satu hektare melepas sekitar dua ribu ton karbon dioksida. Di Kalimantan Tengah, rata-rata gambut yang habis terbakar setebal tiga puluh tiga sampai lima puluh sentimeter, diukur dengan LiDAR pada tahun dua ribu enam, dan di lapangan pada tahun seribu sembilan ratus sembilan puluh tujuh.",
    direction: "Tenang dan jelas, seperti narator dokumenter. Tempo sedang; jeda singkat di antara kalimat.",
  },
  "babak-02": {
    text: "Berita kebakaran selalu menyebut luasnya dalam hektare, dan hampir tidak pernah menyebut sedalam apa gambutnya terbakar. Padahal keduanya sama penting. Gambut yang terbakar adalah luas dikali kedalaman. Pada kemarau dua ribu sembilan belas, menurut BPBD, sepuluh hektare lahan gambut terbakar di Pontianak, tanpa satu pun keterangan tentang kedalamannya.",
    direction: "Tenang dan jelas, seperti narator dokumenter. Tempo sedang; jeda singkat di antara kalimat.",
  },
  "babak-03": {
    text: "Gambut yang terbakar tidak kembali dalam satu musim tanam. Ia menumpuk dengan laju yang sama seperti dahulu, rata-rata sekitar satu milimeter setahun. Takik yang ditinggalkan api dalam beberapa minggu baru tertutup kembali setelah berabad-abad.",
    direction: "Tenang dan jelas, seperti narator dokumenter. Tempo sedang; jeda singkat di antara kalimat.",
  },
};
