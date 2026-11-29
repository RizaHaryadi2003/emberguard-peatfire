# Acuan Simulasi · Satu Musim Kemarau

> **Status: DRAF 1 (29 November 2026).** Arah disetujui pengguna; isi tiap
> bagian masih menunggu tinjauan. Butir bertanda ❓ perlu keputusan, butir
> bertanda 🔎 perlu acuan riset baru sebelum dikodekan.

## 1. Pesan inti

Yang paling menentukan besar kecilnya kebakaran gambut adalah **air di dalam
gambut dan cara membuka lahan, dan keduanya diputuskan sebelum api menyala**.
Memadamkan sesudah api muncul tetap perlu, tetapi tidak pernah semurah dan
setuntas mencegah.

Sesudah bermain, pembaca dapat:

1. menjelaskan mengapa keputusan sebelum kemarau mengubah hasil satu musim;
2. membedakan api yang tampak padam dari bara yang masih hidup di bawah;
3. membandingkan dua percobaannya sendiri dan menyebut satu hal yang membuat
   hasilnya berbeda.

## 2. Mengapa bentuknya begini

| Patokan | Asal | Akibat pada rancangan |
|---|---|---|
| Simulasi menggabungkan materi seluruh modul; konseptual, bukan model fisika kebakaran; ada pilihan tindakan; berjalan di peramban tanpa login | Naskah Bab III | Satu simulasi, aturan sederhana yang angkanya diambil dari modul |
| Judul skripsi tentang pencegahan | Naskah | Fase Bersiap adalah inti; fase api adalah akibatnya |
| Sasaran warga ±17 tahun | Bab I/III | Pembaca berperan sebagai warga, bukan petugas pemadam |
| Mutu penyusunan percobaan lebih menentukan pemahaman daripada banyaknya percobaan | Lord dkk. (2025), sudah dikutip di Bab II | Kejadian tetap (bisa diulang sama persis) dan layar bandingkan dua percobaan |
| Pilihan tindakan bukan panduan pemadaman; tidak membahas kinerja pemerintah | Batasan Bab I | Tindakan sebatas yang wajar dilakukan warga: menyekat, membasahi, tidak membakar, melapor |

## 3. Peran dan panggung

- **Peran:** warga desa gambut di pinggir Kota Pontianak yang ikut menjaga
  lahan bersama tetangga.
- **Panggung:** satu kawasan kecil dilihat dari atas, sedikit miring: kebun
  warga, sisa hutan, satu kanal, permukiman, dan arah ke kota. Gaya ilustratif
  seperti peta Forensik Api dan Sekitarmu, dengan penampang tanah kecil yang
  dipakai ulang dari modul.
- ❓ Ukuran kawasan dan jumlah petak (usulan: ±1 × 1 km, kisi 24 × 24).

## 4. Alur

### Fase 1 · Bersiap (Juni–Juli)

Pembaca punya **jatah gotong royong** terbatas (usulan ❓ 5 jatah) dan
membaginya ke tindakan berikut. Tiap pilihan langsung tampak pada peta rawan.

| Tindakan | Jatah ❓ | Akibat dalam model | Dasar |
|---|---|---|---|
| Sekat kanal | 2 | Muka air naik di kiri-kanan kanal sampai ±400 m | Ritzema dkk. (2014), lihat acuan Modul Kanal |
| Sumur bor | 1 | Sumber air di dekat lahan; siraman dari sumur lebih cepat | 🔎 |
| Buka lahan tanpa bakar (ajak satu tetangga) | 1 | Satu sulutan terjadwal batal | Cattau dkk. (2016), acuan Forensik Api; 🔎 untuk cara tanpa bakar |
| Pos pantau | 1 | Titik api ditemukan lebih awal, saat masih kecil | 🔎 |

### Fase 2 · Musim berjalan (Agustus–Oktober, ±1 menit)

- Kalender berjalan; muka air turun mengikuti model Musim Api (laju
  pengeringan, ambang 40/60 cm). Lahan di bawah 40 cm berubah warna rawan.
- **Kejadian tetap** pada tanggal yang sama di setiap percobaan, misalnya
  tetangga membakar lahan, puntung rokok di tepi jalan, El Niño ❓ (dipilih di
  awal atau tetap?). Kejadian tetap membuat beda hasil hanya berasal dari
  keputusan pembaca.
- Saat titik api muncul, musim **berhenti** dan pembaca memilih:

| Tindakan | Akibat dalam model | Dasar |
|---|---|---|
| Lapor | Bantuan datang sesudah jeda; makin cepat bila ada pos pantau | 🔎 |
| Padamkan selagi kecil | Berhasil bila api masih kecil dan air tersedia (sumur bor) | 🔎 |
| Siram | Nyala permukaan padam; bila muka air di bawah ambang, bara muncul lagi beberapa hari kemudian | Usup dkk. (2004), model `smolder`, acuan Modul Bara |

### Fase 3 · Hasil dan bandingkan

- Ukuran hasil: **luas terbakar**, **hari berasap di kota**, **karbon lepas**.
  Angka asap dan karbon diturunkan dari model Kabut Asap dan Karbon, dan
  diberi tanda ilustratif bila disederhanakan.
- Layar bandingkan: percobaan ini di samping percobaan sebelumnya, beserta
  keputusan yang berbeda.
- Ajakan: "Ubah satu hal, lalu coba lagi." Tombol ke Kuis.

## 5. Model yang dipakai ulang

| Kebutuhan | Model yang ada |
|---|---|
| Pengeringan musiman, ambang 40/60 cm | `lib/model/fireSeason.ts` |
| Pengaruh kanal dan sekat terhadap muka air | `lib/model/drainage.ts`, `lib/model/reach.ts` |
| Sulutan dan api yang lolos | `lib/model/ignition.ts` |
| Bara bawah permukaan, menyala lagi sesudah disiram | `lib/model/smolder.ts` |
| Asap ke kota | `lib/model/haze.ts` |
| Karbon lepas | `lib/model/carbon.ts` |
| **Sebaran api antarpetak di peta** | **Belum ada.** Perlu model baru yang sederhana (aturan sel tetangga), diberi label konseptual |

## 6. Hal yang belum ada acuannya (🔎)

1. Sumur bor: jangkauan dan kegunaannya untuk pembasahan dan pemadaman awal.
2. Pos pantau/patroli warga (mis. Masyarakat Peduli Api): pengaruh deteksi dini.
3. Membuka lahan tanpa bakar: cara yang dipakai petani gambut di Kalbar.
4. Padam dini: mengapa api kecil di gambut masih bisa dikendalikan, dan api
   besar tidak.

Pencarian acuan perlu izin pengguna. Bahan ini sebagian juga dipakai tiga
modul Mencegah.

## 7. Batasan yang ditulis jujur

- Simulasi bersifat konseptual; bukan alat prediksi kebakaran.
- Jatah gotong royong, rentang hari, dan ukuran kawasan adalah penyajian, bukan
  angka acuan.
- Model `smolder` tidak memadamkan bara dalam dengan siraman, padahal
  pembasahan besar-besaran bisa memadamkannya (Santoso dkk., 2022). Pesan
  "siraman tidak memadamkan bara" berlaku untuk siraman biasa.
