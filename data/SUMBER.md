# Sumber data peta

Atribusi wajib: peta yang memakai data OpenStreetMap harus menampilkan
"© kontributor OpenStreetMap" di halamannya.

## sekitarmu-map.json

Peta berlapis Modul 01 dalam satu proyeksi (km, ekuirektangular di lintang
-0,03°): negara di Asia Tenggara maritim, Provinsi Kalimantan Barat,
kecamatan dan sungai Kota Pontianak, serta tiga titik lokasi penelitian.

- Negara: Natural Earth 1:50m Admin 0 Countries v5.1.2 (domain publik),
  disederhanakan 4 km.
- Kalimantan Barat: relasi OpenStreetMap `boundary=administrative`,
  `admin_level=4`, `name=Kalimantan Barat` (ODbL), disederhanakan 0,8 km.
  Batas ini memuat laut wilayah provinsi; di halaman isiannya dipotong
  dengan daratan Indonesia (clipPath).
- Kecamatan dan sungai: data © kontributor OpenStreetMap (ODbL 1.0), diambil
  12 November 2026 lewat Overpass API:
  - kecamatan: relasi 10617570–10617575 (`boundary=administrative`,
    `admin_level=6`, di dalam Kota Pontianak `admin_level=5`), `out geom`;
  - sungai: `natural=water` + `water=river` dan `waterway=river` bernama
    Kapuas/Landak dalam kotak (-0.12, 109.25, 0.06, 109.42), `out geom`.
  Disederhanakan 20 m. Luas hasil olahan cocok dengan luas kecamatan yang
  tersirat dari Parabi dkk. (2026): Pontianak Utara 41,24 km² (17,320 km² ÷
  42,14% = 41,10 km²) dan Pontianak Tenggara 16,15 km² (5,798 ÷ 35,95% =
  16,13 km²).
- Titik penelitian: titik tengah ruas jalan di OpenStreetMap — Jalan
  Reformasi Untan, Jalan Sepakat II, Jalan Perdana. Ketiganya diperiksa
  berada di dalam batas Kecamatan Pontianak Tenggara.
- Diolah dengan `scripts/build-sekitarmu-map.py`.

## public/images/sekitarmu/*.jpg

Citra satelit di bawah peta Modul 01: **EOxCloudless / Sentinel-2 cloudless
2024** oleh EOX IT Services GmbH (memuat data Copernicus Sentinel 2024
yang dimodifikasi), lisensi **CC BY-NC-SA 4.0**. Hanya untuk penggunaan
non-komersial; turunan citra ini tunduk pada lisensi yang sama. Diunduh
13 November 2026 lewat WMS `https://tiles.maps.eox.at/wms`, lapisan
`s2cloudless-2024`, EPSG:4326, lalu dikompres ulang (JPEG):

| Berkas | Kotak (barat, selatan, timur, utara) | Piksel |
|---|---|---|
| indonesia.jpg | 86, −11,5, 150, 14 | 1800 × 717 |
| kalbar.jpg | 107,5, −3,5, 115, 2,6 | 1200 × 976 |
| pontianak.jpg | 109,22, −0,13, 109,44, 0,07 | 1700 × 1545 |

Karena proyeksi peta ekuirektangular, citra EPSG:4326 cukup ditempel
sebagai persegi panjang pada koordinat yang sama.

## public/videos/*.mp4 dan public/images/hero/poster-hutan-rawa.jpg

Video latar beranda dari **Pexels**, di bawah Lisensi Pexels (bebas dipakai
untuk keperluan pribadi maupun komersial tanpa wajib mencantumkan nama;
tidak boleh dijual ulang apa adanya; lihat
https://help.pexels.com/hc/en-us/articles/360042295174). Nama pembuat tetap
dicantumkan di sini sebagai etika. Diunduh 28 November 2026 dalam 4K
(3840 × 2160, 30 fps), lalu dipotong 15 detik, diperkecil, dan
dikompres ulang tanpa suara dalam tiga ukuran: 3840 × 2160 HEVC untuk laptop
yang mendukungnya, 2560 × 1440 H.264 sebagai cadangan, dan 1280 × 720 H.264
untuk ponsel.

| Berkas | Video asli | Pembuat | Potongan |
|---|---|---|---|
| hutan-rawa-sungai-2160/-1440/-720.mp4 | "A Big River Swamp In A Dense Forest", https://www.pexels.com/video/2736469/ | Tom Fisk | detik 3–18; ±16 / 12 / 3,2 Mbps |
| hutan-kabut-2160/-1440/-720.mp4 | "Misty Rainforest Aerial View in Dense Fog", https://www.pexels.com/video/30770305/ | Vũ Ngọc Long | detik 2–17; ±14 / 10 / 2,8 Mbps |
| poster-hutan-rawa.jpg | bingkai pertama video rawa | Tom Fisk | 1920 × 1080 |

## Angka "± 1 tahun" umur sekat (Modul 11 Membasahi Kembali, Babak 02)

Angka di kartu angka kunci Babak 02 dan di `WEIR_EFFECTIVE_YEARS`
(`lib/model/rewet.ts`) diambil dari tulisan nomor 2, yang ditulis
berdasarkan penelitian nomor 1.

1. Makalah penelitian (sumber utama):
   Salmayenti, R., Holden, J., Baird, A. J., Rigby, R., & Spracklen, D. V.
   (2026). Tropical peatland restoration reduces fire occurrence.
   *Geophysical Research Letters*, 53(11), e2025GL121564.
   https://doi.org/10.1029/2025GL121564
   - Akses terbuka (CC BY 4.0). Abstraknya memuat hasil sekat kanal dan
     sumur bor terhadap titik api, tetapi tidak memuat angka umur sekat.
2. Tulisan penulis yang memuat angka ± 1 tahun:
   Salmayenti, R. (2026, 27 Juli). Mengadang El Niño, meredam karhutla:
   Restorasi gambut harus berlanjut meski BRGM bubar. *The Conversation
   Indonesia*. https://doi.org/10.64628/aan.ewvavvvuu
   - Kutipan: "hanya sekat kanal berumur sekitar setahun yang benar-benar
     ampuh membasahi gambut."
   - Versi Inggris: Salmayenti, R., Spracklen, D. V., & Holden, J. (2026,
     12 Agustus). Putting out wildfires: How peat restoration has reduced
     fire risk in Indonesia's tropical forests. *The Conversation*.
     https://doi.org/10.64628/ab.gmm37euje

## Kejadian "sisa pembakaran yang ditinggalkan" (Simulasi, `LEFTOVER`)

Cerita kejadian tetap 25 Agustus di ujung kanal dekat hutan
(`lib/model/seasonSim.ts`; rincian di docs/md/simulasi/acuan-simulasi.md,
bagian 12).

1. Sari, L. D. (2026, 8 Agustus). Deputi BNPB: 99 Persen Karhutla Ulah
   Manusia. *Metro TV News*.
   https://www.metrotvnews.com/read/bw6C2lgL-deputi-bnpb-99-persen-karhutla-ulah-manusia
   - Kutipan Deputi Bidang Penanganan Darurat BNPB di Kubu Raya: "Persoalan
     muncul ketika lahan yang telah selesai dibakar dianggap sudah padam,
     kemudian ditinggalkan." dan "Karena lahan gambut, ternyata api masih
     membara di dalam tanah."
   - Tempat (petak 22, 10) dan tanggal ilustratif, dipilih dengan model.
2. Cerita awal (api unggun pencari ikan) tidak dipakai karena tidak ada
   sumber yang layak. Yang ditemukan hanya laporan pembakaran semak untuk
   mencari ikan, dan warga membantahnya:
   Mongabay Indonesia (2023, 16 Oktober). Mencari ikan dengan membakar lahan
   bukan tradisi masyarakat lahan basah di Sumatera Selatan.
   https://mongabay.co.id/2023/10/16/mencari-ikan-dengan-membakar-lahan-bukan-tradisi-masyarakat-lahan-basah-di-sumatera-selatan/
