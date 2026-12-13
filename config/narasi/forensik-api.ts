/**
 * Naskah narator Modul Forensik Api: satu klip per babak, dibacakan saat pembaca
 * menekan "Dengarkan". Isinya sama dengan teks layar dan "Selengkapnya"
 * (config/i18n/id/modul/forensik-api.ts) beserta sumbernya di dokumen acuan modul;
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

/** Audio sudah dibangkitkan di public/audio/narasi/forensik-api/. Selama false, tombol Dengarkan tidak tampil. */
export const FORENSIK_NARRATION_READY = false;

export const FORENSIK_NARRATION: Record<string, { text: string; direction: string }> = {
  "babak-01": {
    text: "[warmly] Gambut tidak bisa menyala sendiri. Harus ada yang membawa panas kepadanya, dan di lahan gambut, pembawanya hampir selalu manusia: api pembuka lahan, sisa bakar sampah, atau sebatang puntung. [curious] Penyelidik memulai dari pertanyaan paling dasar: seberapa kecil percikan yang sudah cukup? Di gambut basah, bara langsung padam, walau diembus angin. Di gambut lembap, bara hanya hidup bila ada angin. Di gambut kering, bara masuk dan membara tanpa nyala, walau udara tenang. [serious] Satu bara seukuran puntung sudah cukup, asalkan gambutnya kering.",
    direction: "Narator dokumenter yang hidup, untuk usia 17 tahun ke atas: hangat, lalu ingin tahu, lalu tegas dan sungguh-sungguh. Tempo sedang, jeda wajar di antara kalimat.",
  },
  "babak-02": {
    text: "[curious] Satelit melihat kebakaran sebagai kotak-kotak panas, masing-masing seluas satu kilometer persegi. Kotak yang paling awal menyala adalah titik sulutnya. Dengan cara ini, peneliti menelusuri ribuan kebakaran di lahan gambut Kalimantan selama sepuluh tahun. Polanya jelas. [serious] Tujuh puluh satu persen api lahir di lahan terbuka yang sudah rusak, tujuh belas persen di kebun sawit, dan hanya sembilan persen di hutan. Untuk luas yang sama, lahan terbuka sekitar sepuluh kali lebih sering menjadi titik sulut daripada hutan.",
    direction: "Narator dokumenter yang hidup, untuk usia 17 tahun ke atas: ingin tahu, lalu tegas dan sungguh-sungguh. Tempo sedang, jeda wajar di antara kalimat.",
  },
  "babak-03": {
    text: "Sebagian besar api di lahan gambut sengaja dinyalakan untuk membersihkan lahan, dan sebagian besar padam sendiri. Delapan dari sepuluh api padam dalam sehari. [serious] Bahayanya ada pada sedikit api yang lolos dari pengawasan. Api yang lolos menyala sekitar empat kali lebih lama, dan bisa menyeberang ke hutan. [ominous] Lebih dari separuh kebakaran besar di hutan berawal dari api di lahan terbuka di luarnya.",
    direction: "Narator dokumenter yang hidup, untuk usia 17 tahun ke atas: tegas dan sungguh-sungguh, lalu pelan dan muram. Tempo sedang, jeda wajar di antara kalimat.",
  },
};
