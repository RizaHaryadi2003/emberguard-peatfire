# Font untuk Bahasa Berikutnya

Versi Indonesia dan English memakai empat font yang sudah ada (Inter,
Playfair Display, Marcellus, Cormorant Garamond; subset `latin`, dimuat lewat
next/font di app/[lang]/layout.tsx). Tidak ada font baru untuk Tahap 1–3.

Bahasa yang direncanakan berikutnya memakai aksara yang tidak dimiliki
keempat font itu. Tanpa font tambahan, peramban memakai font sistem, sehingga
judul bergaya serif (Playfair, Marcellus, Cormorant) jatuh ke font polos.

| Bahasa | Aksara | Yang perlu | Usulan (Google Fonts, bisa lewat next/font) | Catatan |
|---|---|---|---|---|
| Rusia (ru) | Kiril | subset `cyrillic` | Inter, Playfair Display, Cormorant Garamond sudah punya Kiril: cukup tambah subset. Marcellus tidak punya: ganti ke Cormorant untuk bahasa ini | paling murah |
| Tionghoa (zh) | Han | font CJK | Noto Sans SC, Noto Serif SC | berkas besar (MB): muat hanya di halaman `/zh` |
| Jepang (ja) | Kana + Kanji | font CJK | Noto Sans JP, Noto Serif JP | sama; italic tidak lazim, matikan `italic` pada judul |
| Arab (ar) | Arab, kanan-ke-kiri | font Arab + tata letak RTL | Noto Sans Arabic, Noto Naskh Arabic | `dir="rtl"` sudah disiapkan di lib/i18n/locales.ts; tata letak (panel kiri, panah, grafik) perlu dicerminkan dan diuji tersendiri |

Cara memuat tanpa membebani bahasa lain: definisikan font tambahan per bahasa
dan pasang variabel CSS-nya hanya bila `lang` sesuai (kelas pada `<html>` di
tata letak akar), supaya pengunjung Indonesia/English tidak mengunduhnya.
