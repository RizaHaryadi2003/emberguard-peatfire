// Penghubung langit berbintang dengan halaman di atasnya. Pembuka menu Modul
// menulis keadaan kamera di sini tiap gambar, langit membacanya; nilainya tetap
// setelah pembuka selesai, jadi daftar modul melanjutkan langit yang sama.
// Beranda menandai langit tertutup selama videonya tampil.

export const skyDrive = {
  /** Bintang merenggang dari tengah (paralaks kamera maju), 0–1. */
  spread: 0,
  /** Goresan bintang searah gerak kamera, 0–1. */
  streak: 0,
  /** Langit tertutup isi buram (video Beranda): berhenti digambar, bingkai terakhir tetap. */
  covered: false,
};
