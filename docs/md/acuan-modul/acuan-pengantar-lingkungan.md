# Acuan Pengantar Modul dan Penutup "Di lingkunganmu"

Dibuat 8 Desember 2026, menindaklanjuti masukan dosen pembimbing:

1. Tiap modul perlu pembuka yang menjelaskan materinya secara sederhana
   ("apa itu gambut"), sehingga pembaca tahu apa yang sedang dipelajari dan
   bahwa situs ini untuk edukasi.
2. Sesudah mempelajari modul, pembaca perlu tahu apa yang dilakukan bila
   keadaan yang sama ada di lingkungannya ("di lingkungan saya ada gambut,
   kalau terbakar bagaimana; ada api di dalam tanah bagaimana"), tidak hanya
   penjelasan akademik.
3. Kolom arahan (tuntunan) tidak boleh menimpa tampilan.

Teks layarnya ada di `config/i18n/{id,en}/pengantar.ts`. Sesuai aturan proyek,
teks layar tanpa kutipan; sumber tiap klaim dicatat di sini.

## 1. Bentuk tampilan

- **Pengantar** (`components/modul/shared/ModuleHook.tsx`): langkah kedua
  layar pembuka, sesudah pertanyaan pemancing. Isinya pertanyaan "Apa itu…",
  penjelasan 3–4 kalimat, daftar "Di modul ini kamu akan" (satu butir per
  babak), dan satu istilah kunci. Gulir atau usap memajukan langkah, dengan
  jeda 1,1 detik agar momentum gulir tidak melewati pengantar.
- **Penutup "Di lingkunganmu"** (`components/modul/shared/ModuleEnding.tsx`):
  dibuka oleh panah lanjut di babak terakhir (tombol "Penutup"). Isinya
  pertanyaan sehari-hari yang dibuka satu per satu, bukan kartu, sehingga layar
  tidak perlu digulir. Tautan ke modul berikutnya ada di dalam penutup.
- **Tuntunan** (`GuideLayer.tsx`):
  - *Laptop (lebar ≥ 1024 px)*: kartu arahan duduk di satu tempat tetap, yaitu
    puncak kolom kanan tiap modul (`data-guide-dock`), sehingga tidak pernah
    menimpa gambar atau panel. Isi kartu: jenis arahan berwarna (jingga =
    lakukan, biru muda = perhatikan, hijau = lanjut), urutan arahan, panah
    kecil yang menunjuk arah bagian yang dimaksud, teks, dan ruas kemajuan
    (ruas "Perhatikan" terisi mengikuti waktu baca). Yang ditunjuk ditandai
    garis tepi diam berwarna aksen (tanpa denyut biru, yang sudah dihapus
    sebelumnya) atau tangan. Letak tangan dipilih agar tidak menutupi label
    gambar. Di Anatomi, penggaris kedalaman memendek bila arahan tampil.
  - *Ponsel/tablet*: gelembung melayang dengan letak berskor
    (`lib/guidePlacement.ts`; bobot per px²: target 60, tombol 40, teks 1).
  - Diukur di WebKit 1440×900 dan 1280×800: tidak ada teks, tombol, atau
    panel yang bertumpuk atau terpotong.

## 2. Sumber klaim

| Klaim di layar | Sumber |
| --- | --- |
| Lapor ke WhatsApp BPBD Kalbar 0812-6667-6795, 24 jam; api kecil dilaporkan ke petugas desa, RT, atau RW | RRI Pontianak, "BPBD Kalbar Fokus Tangani Karhutla, Warga Diimbau Aktif Melaporkan Titik Api", 30 Juli 2026. https://rri.co.id/pontianak/regional/2609908/bpbd-kalbar-fokus-tangani-karhutla-warga-diimbau-aktif-melaporkan-titik-api |
| Lapor ke polisi 110 | Metro TV, "Warga Singkawang Diminta Laporkan Karhutla ke 110". https://www.metrotvnews.com/read/NxGCPJ4l-warga-singkawang-diminta-laporkan-karhutla-ke-110 ; layanan 110 Polri berlaku nasional |
| Asap dari tanah = api bawah permukaan; tanah rapuh, rawan ambles, warga bisa terperosok ke rongga bara panas; akses dibatasi; pemadaman dengan menyuntikkan air (*water injection*), bukan semprotan permukaan | Penjelasan BNPB dalam RCTI+/Okezone, "Viral Lubang Api Bawah Tanah di Karhutla, Ini Penjelasan BNPB", 16 Oktober 2026. https://www.rctiplus.com/news/detail/nasional/5495016/viral-lubang-api-bawah-tanah-di-karhutla--ini-penjelasan-bnpb |
| Lahan yang tampak padam bisa menyala lagi (siram permukaan tidak cukup) | Sama dengan di atas; juga isi Modul Bara (acuan-modul-bara.md) |
| Sekat kanal dibangun BRGM, pemerintah daerah, perusahaan, dan kelompok warga/MPA; air sekat dan sumur bor dipakai memadamkan api | NU Online, "Pemadaman Kebakaran Area Gambut di Sambas Manfaatkan Sekat Kanal dan Sumur Bor BRGM", 5 Agustus 2021; NU Online, "BRGM Uji Coba Bangun Sekat Kanal … Desa Limbung Kalbar" (MPA Limbung); KemenLH, "Wamen LH dorong swasta bangun sekat kanal"; Antara Jambi, "BRGM, Unja dan warga Desa Rantau Rasau…" (Pokmas) |
| Kanal dibuat untuk mengeringkan lahan agar bisa ditanami (sawit); dibangun perusahaan dan proyek pemerintah (PLG 1995–1996) | Puslitbang Air 2018, *Penerapan Sekat Kanal PLG* (luk.tsipil.ugm.ac.id); Mongabay, "Bencana menghantui kala gambut terus tereksploitasi", 8 September 2025 (Pantau Gambut: konsesi memerlukan drainase intensif) |
| Membakar lahan dilarang di Pontianak; lahan terbakar dibekukan/disegel 3–5 tahun | Perwa Pontianak No. 55/2018 tentang Larangan Pembakaran Lahan, diubah Perwa No. 114/2021; Antara Kalbar, "BPBD Kota Pontianak selalu siaga…" (penyegelan lima lokasi) |
| Lahan bisa dibersihkan tanpa api (ditebas, ditumpuk, dikomposkan) | Purbaningrum dkk. 2024, PLTB di Desa Limbung, Kubu Raya (sudah dipakai di acuan-simulasi.md §6) |
| Masker N95 paling efektif bila rapat dan sudah dicoba pas; tidak dianjurkan untuk anak, ibu hamil, lansia, penderita penyakit jantung/paru | Kemenkes, "Penggunaan Masker pada Asap Kebakaran Hutan", 15 Oktober 2015. https://www.kemkes.go.id/eng/penggunaan-masker-pada-asap-kebakaran-hutan |
| Kurangi aktivitas di luar, tutup rapat sirkulasi udara luar; kelompok rentan dilindungi; segera berobat saat gejala awal | Kemenkes, "Kemenkes Perkuat Perlindungan Kelompok Rentan Hadapi Karhutla", 26 Agustus 2026. https://kemkes.go.id/id/kemenkes-perkuat-perlindungan-kelompok-rentan-hadapi-karhutla |
| Pantau ISPU dari sumber resmi | Kemenkes, "Menkes: Pakai Masker dan Pantau Kualitas Udara untuk Cegah Dampak Asap Karhutla" |
| Ciri tanah gambut: cokelat tua sampai hitam, lunak; di Kalbar disebut tanah sepok | Detik Kalimantan, "Mengenal Jenis-jenis Tanah Gambut, Manfaat, dan Risikonya"; DLHK Banten, *Perlindungan dan Pengelolaan Lahan Gambut* (2024); Agus & Subiksa 2008 |
| Air gambut cokelat kehitaman seperti teh | Agus & Subiksa 2008, *Lahan Gambut: Potensi untuk Pertanian dan Aspek Lingkungan* (Balittanah/ICRAF) |
| Gambut yang terlanjur sangat kering sulit menyerap air lagi | Agus & Subiksa 2008 (sifat kering tak balik, *irreversible drying*) |
| Batas 40 cm muka air tanah | PP 71/2014 jo. PP 57/2016 (sudah dipakai di Modul Anatomi) |
| Hutan jauh lebih jarang menjadi titik sulut daripada lahan terbuka | Cattau dkk. 2016 (sudah dipakai di Modul Forensik Api) |
| Musim rawan Agustus–Oktober; El Niño mengurangi hujan | Acuan Modul Musim Api |
| Pakis di bekas terbakar cepat kering, lahan mudah terbakar lagi | Acuan Modul Suksesi Gagal |
| Status siaga karhutla diumumkan pemerintah kota | Kompas, "Pemkot Pontianak Tetapkan Status Siaga Karhutla", 25 Februari 2021 |

## 3. Yang belum terverifikasi

- Nomor BPBD **Kota** Pontianak dan Damkar tidak ditemukan dari sumber resmi.
  Karena itu layar memakai nomor BPBD **Provinsi** Kalbar dan 110.
- Halaman masker Kemenkes yang lengkap terbit 2015. Pesan pokoknya (N95
  rapat; tidak untuk kelompok rentan) diulang Kemenkes 2026.
- Gejala "batuk terus-menerus, sesak napas, nyeri dada" adalah gejala umum
  ISPA. Kemenkes 2026 hanya menyebut "segera berobat saat gejala awal muncul"
  tanpa daftar gejala.

## 4. Simulasi "Satu Musim Kemarau" (masukan dosen, 8 Desember 2026)

Dosen bingung simulasi ini tentang apa dan untuk apa tiap tindakannya.
Konsep simulasi tidak diubah (keputusan pengguna); yang ditambahkan:

- **Pengantar** (`intro.what`, `intro.steps`): simulasi ini memperlihatkan
  bagaimana kebakaran gambut terjadi (air surut → percikan → bara → asap ke
  kota) dan pembaca berperan sebagai warga yang mencegah dan menanganinya.
  Ada empat tahap: Kondisi, Bersiap, Musim, dan Hasil.
- **Penanda tahap** (`Stepper` di `SimulasiRunner.tsx`) dan **tujuan tiap
  tahap** (`stepper.goal`) di kepala setiap layar.
- **Tindakan** (`actions.*.why`, `actions.*.who`): untuk apa, dan siapa yang
  membuat atau melakukannya. Sumber: baris sekat kanal/sumur bor/MPA/BRGM di §2.
  Sekat bakar mengikuti Lin dkk. 2021 (acuan-simulasi.md §10). Larangan
  membakar di Pontianak mengikuti Perwa 55/2018. "Sebagian besar api bermula
  dari pembakaran untuk membuka lahan" mengikuti Cattau dkk. 2016
  (acuan-modul-forensik-api.md).
- **Info tempat** (`placeInfo`): saat petak diketuk, penampang tanah kini
  didahului penjelasan tempat itu. Untuk kanal: kenapa digali dan siapa
  pembuatnya (§2, baris kanal). Kebun, hutan, semak, dan bekas terbakar
  mengikuti acuan Modul Kanal, Forensik Api, dan Suksesi Gagal.
- Paragraf pembuka panel Bersiap ("Ini lahan desamu…") dihapus agar panel
  tetap muat tanpa gulir di laptop 1440×900. Isinya sudah tercakup di tujuan
  dan tugas.
