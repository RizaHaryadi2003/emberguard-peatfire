// Naskah animasi pembuka menu Modul (halaman /modul).
//
// Enam adegan mengikuti video acuan: pita partikel 3D, pita miring yang
// diwarnai garis sapuan, hub-hub berpendar, letupan goresan, grafik musim api,
// lalu kamera maju menembus titik-titik grafik menuju daftar modul. Setiap angka di sini dicatat
// sumbernya di docs/md/acuan-modul/acuan-modul-opening.md; layar sendiri
// tidak menampilkan kutipan.
//
// Waktu dan letak bentuk bukan teks, jadi tidak ada di sini (lihat
// lib/opening/timeline.ts dan lib/opening/shapes.ts). Teks layarnya ada di
// kamus per bahasa: config/i18n/<bahasa>/opening.ts.

/** Angka yang muncul di layar. */
export const OPENING_FACTS = {
  /** SiPongi, Kalimantan Barat, Januari–Juni 2026 (acuan bagian 1). */
  burnedHa: 38310.86,
} as const;

/** Penghitung di pojok kanan atas; naik terus sampai kamera mulai maju menembus grafik. Labelnya di kamus (opening.counterLabel). */
export const OPENING_COUNTER = {
  value: OPENING_FACTS.burnedHa,
  decimals: 2,
} as const;

/** Garis bantu grafik musim api (adegan 5), cm di bawah permukaan. Teks grafik ada di kamus (opening.chart). */
export const OPENING_TICKS = [0, 20, 40, 60, 80, 100] as const;
