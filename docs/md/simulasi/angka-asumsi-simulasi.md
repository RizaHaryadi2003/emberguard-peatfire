# Angka Asumsi Simulasi "Satu Musim Kemarau"

Bahan naskah (Bab III/IV). Berkas ini mendaftar angka di model Simulasi yang
**tidak** diambil langsung dari sumber: angka ilustratif (dipilih supaya
perilaku model masuk akal dan perbandingan antarkeputusan terlihat), angka
penyajian (dipilih demi alur cerita), dan keputusan rancangan bersama
pengguna. Angka yang bersumber ada di acuan-simulasi.md §6 dan §10.

Semua angka dibaca dari `lib/model/seasonSim.ts` dan `lib/model/fireSeason.ts`
per 5 Desember 2026. Bila kodenya berubah, perbarui tabel ini.

Kalimat penutup di layar Hasil memberi tahu pembaca hal yang sama:
"Angka dari model sederhana, untuk membandingkan keputusan dan kondisi, bukan
meramal kebakaran sungguhan." Kalimat penjelas jeda bantuan juga menyebut
bahwa jeda tiga hari itu asumsi simulasi.

## 1. Keputusan rancangan

| Angka | Nilai | Dasar | Di kode |
|---|---|---|---|
| Luas kawasan | 1 × 1 km | keputusan pengguna, 29 Nov 2026 | `AREA_SIDE_M` |
| Kisi | 24 × 24 petak (± 42 m, ± 0,17 ha per petak) | keputusan pengguna | `GRID`, `CELL_M`, `CELL_HA` |
| Jatah gotong royong | 4, dari 10 tempat (3 sekat, 3 sumur, 2 tetangga, 2 sekat bakar) | keputusan pengguna; jatah sama 1 per tempat | `BUDGET`, `*_SITES` |
| Tata letak lahan | sungai, kanal, jalan, kampung, kebun, hutan, bekas terbakar | ilustratif, bukan peta sungguhan | `landAt` |
| Kedalaman kanal | dangkal 0,5 m · sedang 1 m · dalam 2 m | tiga titik di rentang Modul Kanal (0–3 m) | `CANAL_DEPTH_M` |

## 2. Muka air

| Angka | Nilai | Keterangan | Di kode |
|---|---|---|---|
| Hujan El Niño Agustus–Oktober | × 117/304 (± 0,38) | angkanya bersumber (BMKG Kalbar, September 2026), tetapi **diterapkan pada tiga bulan** dari pengamatan satu bulan di satu stasiun: ilustratif | `EL_NINO_RAIN_FACTOR` |
| Jarak acuan kanal | 400 m | seri Musim Api dianggap berlaku di lahan berparit pada umumnya; kanal hanya menambah kedalaman di petak yang lebih dekat | `REFERENCE_DISTANCE_M` |
| Pengaruh kanal di musim hujan | separuh, penuh lagi saat lahan kering | penyederhanaan | `canalExtraCm` |
| Kenaikan muka air oleh sekat | 30 cm | di bawah selisih 40–50 cm Ritzema dkk. (2014) | `BLOCK_RAISE_CM` |
| Jangkauan sekat sepanjang kanal | penuh sampai 3 petak, habis di 9 petak | ilustratif (jangkauan ke samping 400 m bersumber: Ritzema dkk., 2014) | `BLOCK_ALONG_FULL/ZERO` |
| Kenaikan muka air oleh sumur bor | 20 cm di titiknya | ilustratif | `WELL_RAISE_CM` |
| Jangkauan pembasahan sumur bor | 3 petak (± 125 m) | angka "3 ha per sumur" belum terbaca dari dokumen BRG aslinya | `WELL_WET_CELLS` |

## 3. Api

| Angka | Nilai | Keterangan | Di kode |
|---|---|---|---|
| Bentuk kurva tingkat api | 40–60 cm naik pelan sampai 0,1; di bawah 60 cm melonjak menuju 1 | ambang 40 dan 60 cm bersumber (Taufik dkk., 2022); bentuk kurvanya ilustratif, perbandingan 0,1 : 1 setara "hampir 10×" (Taufik dkk., 2017) | `fireLevel` |
| Peluang api merambat per hari | 0,2 pada gambut terkering | disetel 29 Nov 2026 supaya kondisi awal berbeda memberi hasil berbeda | `SPREAD_MAX` |
| Pengali per jenis lahan | pakis 1,3 · semak 1 · kebun 0,9 · hutan 0,5 | hanya urutannya bersumber (hutan paling sulit terbakar, Cattau dkk., 2016; pakis cepat kering, acuan Suksesi Gagal) | `LAND_SPREAD` |
| Lama satu petak menyala | 5 hari | di bawah rata-rata 6,7 hari kebakaran yang lolos (Cattau dkk., 2016), karena satu kebakaran terdiri atas banyak petak | `BURN_DAYS` |
| Bara lewat di bawah sekat bakar | 0,5 × peluang merambat biasa | syarat "gambut kering" bersumber (Lin dkk., 2021); besarnya ilustratif | `UNDERGROUND_CROSS` |
| Jangkauan selang dari sumur bor | 6 petak (± 250 m) | ilustratif; air cukup memadamkan bara sampai ke dalam (Santoso dkk., 2022) | `WELL_HOSE_CELLS` |
| Tanggal tetangga membakar | 14 Agustus dan 5 September | ilustratif, di masa kering | `NEIGHBOR_SITES` |
| Tanggal puntung jatuh | 20 September | ilustratif | `STUB` |

## 4. Penyajian (demi alur cerita)

| Angka | Nilai | Keterangan | Di kode |
|---|---|---|---|
| Jeda bantuan sesudah melapor | 3 hari | tidak ada acuan kuantitatif; disebut sebagai asumsi di kalimat penjelas | `REPORT_DELAY_DAYS` |
| Bara yang disiram muncul lagi | 3 hari kemudian | penyajian ("3 hari kemudian") | `REKINDLE_DAYS` |
| Kesempatan memilih ulang | satu kali, saat bara pertama muncul lagi | penyajian | `LAST_ASKED_GENERATION` |
| Bara tersisa sesudah bantuan | bila muka air lebih dalam dari 60 cm | ambangnya bersumber (Taufik dkk., 2022); aturan "air petugas tidak sampai" adalah penyederhanaan | `advance` (bagian bantuan) |

## 5. Asap dan udara kota

| Angka | Nilai | Keterangan | Di kode |
|---|---|---|---|
| Bagian asap yang sampai ke kota | tenggara 1 · tenang 0,4 · barat laut 0,1 | arah bersumber (BMKG Supadio, 2026); besarnya ilustratif | `SMOKE_TO_CITY` |
| ISPU kota tanpa asap kawasan | 35 | ilustratif (kategori baik) | `ISPU_BASE` |
| Tambahan ISPU per petak menyala | 6 | disetel agar ± 40 petak menyala (± 7 ha) memberi ISPU ± 275, sekelas hari berasap Pontianak di acuan Kabut Asap | `ISPU_PER_CELL` |
| Bara tersembunyi berasap | 0,3 × petak menyala | ilustratif | `advance` (bagian asap) |

Batas "tidak sehat" (ISPU 100) dan batas atas 500 bersumber dari Permen LHK
P.14/2020; karbon per hektare (8,3 kg/m² × 0,55) bersumber dari Usup dkk.
(2004) dan lib/model/carbon.ts.
