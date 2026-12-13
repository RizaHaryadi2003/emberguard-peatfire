/**
 * Naskah narator Modul Suksesi Gagal: satu klip per babak, dibacakan saat pembaca
 * menekan "Dengarkan". Isinya sama dengan teks layar dan "Selengkapnya"
 * (config/i18n/id/modul/suksesi-gagal.ts) beserta sumbernya di dokumen acuan modul;
 * tidak ada klaim baru. Perintah layar (seret, klik) tidak dibacakan.
 * Gaya: narator dokumenter yang tenang untuk usia 17 tahun ke atas; angka dan
 * satuan dieja; tanpa penanda emosi.
 *
 * File ini sengaja tanpa impor, supaya scripts/build-narration.mts dapat
 * membacanya langsung dengan Node. Bila teks layar berubah, ubah juga di sini.
 */

/** Audio sudah dibangkitkan di public/audio/narasi/suksesi-gagal/. Selama false, tombol Dengarkan tidak tampil. */
export const SUKSESI_NARRATION_READY = false;

export const SUKSESI_NARRATION: Record<string, { text: string; direction: string }> = {
  "babak-01": {
    text: "Peneliti tidak menghitung seluruh hutan. Mereka mencatat setiap pohon hidup di satu jalur lurus, sepanjang empat ratus meter dan selebar lima meter. Yang dicatat hanya pohon yang batangnya lebih tebal dari sepuluh sentimeter. Jalur yang sama dipakai di hutan utuh dan di lahan terbakar, sehingga perbandingannya adil. Satu jalur di hutan utuh berisi sekitar seratus sembilan puluh lima pohon besar, dari enam puluh satu jenis. Di bawahnya tumbuh sekitar empat koma empat delapan anakan pohon di setiap meter persegi: calon hutan berikutnya.",
    direction: "Tenang dan jelas, seperti narator dokumenter. Tempo sedang; jeda singkat di antara kalimat.",
  },
  "babak-02": {
    text: "Di hutan biasa, biji di dalam tanah bisa tumbuh menggantikan pohon yang mati terbakar. Di gambut, api merambat di dalam tanah dan bisa memusnahkan biji itu. Yang menentukan adalah berapa kali api datang sebelum hutan sempat pulih. Sekali terbakar, masih ada sekitar tujuh puluh dua pohon, lebih dari sepertiga, dan hutan masih bisa pulih bila tidak terbakar lagi. Dua kali terbakar, tinggal sekitar sebelas. Lebih dari itu, yang tumbuh pakis dan rumput. Suksesi disebut gagal bila lahan berhenti di pakis dan semak, dan tidak kembali menjadi hutan.",
    direction: "Tenang dan jelas, seperti narator dokumenter. Tempo sedang; jeda singkat di antara kalimat.",
  },
  "babak-03": {
    text: "Hutan yang baru sekali terbakar masih punya harapan. Untuk tumbuh kembali, ia butuh anakan pohon dan waktu tanpa api, dan keduanya semakin sulit didapat. Anakan pohon turun dari empat koma empat delapan menjadi satu koma dua sembilan per meter persegi, dan pohon muda dari nol koma tujuh tujuh menjadi nol koma nol delapan, karena bijinya ikut terbakar di dalam gambut. Yang cepat tumbuh justru pakis. Saat kemarau, pakis kering mudah menyala, sehingga api datang lagi sebelum pohon sempat besar. Di bekas proyek sawah sejuta hektare di Kalimantan Tengah, tiga puluh tujuh persen lahan terbakar dua kali dalam delapan tahun.",
    direction: "Tenang dan jelas, seperti narator dokumenter. Tempo sedang; jeda singkat di antara kalimat.",
  },
};
