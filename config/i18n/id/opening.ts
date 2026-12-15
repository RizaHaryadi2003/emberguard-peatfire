// Kamus animasi pembuka menu Modul, Bahasa Indonesia (bahasa sumber).
// Angka, waktu, dan letak bukan teks: lihat config/modul-opening.ts dan
// lib/opening/. Nama bulan dan angka diformat Intl sesuai bahasa.

export const opening = {
  counterLabel: "Lahan terbakar Jan–Jun 2026 (ha)",
  /**
   * Kalimat besar per adegan (6 adegan); kosong = adegan tanpa kalimat.
   * Kata-katanya menyala satu per satu; bila terjemahan lebih panjang,
   * lajunya dipercepat supaya selesai dalam waktu yang sama (ModuleOpening).
   */
  scenes: [
    "Hampir setiap tahun, Kalimantan Barat terbakar.",
    "Setiap titik api tercatat.",
    "Apinya di bawah tanah. Asapnya sampai ke rumahmu.",
    "",
    "Saat kemarau panjang, air gambut turun. Apinya menyusul.",
    "",
  ],
  chart: {
    legend: ["Aman", "Rawan", "Terbakar"],
    normalLabel: "Tahun normal",
    axisY: "cm di bawah permukaan",
    /** Judul keterangan: tanggal (hari dan bulan) dari data model, hari pertama muka air turun lebih dari 40 cm. */
    calloutTitle: (date: string) => `${date} · muka air melewati 40 cm`,
    calloutNote: "Kemarau panjang, gambut mulai rawan terbakar",
    source: "Simulasi Modul Musim Api, tahun El Niño",
  },
  ui: {
    /** Tanpa tombol Lewati: klik atau tombol apa pun melewati pembuka. Hanya untuk pembaca layar. */
    skipHint: "Klik atau tekan tombol apa saja untuk melewati animasi dan membuka daftar modul.",
    /** Petunjuk kecil yang terlihat di pojok bawah selama animasi berjalan. */
    skipVisible: "Klik atau tekan tombol apa saja untuk lewati",
    dialogLabel: "Animasi pembuka menu Modul",
    /** Versi diam (gerak dikurangi): grafik diam lalu tombol ini. */
    staticContinue: "Lanjut ke daftar modul",
  },
};

export type OpeningDict = typeof opening;
