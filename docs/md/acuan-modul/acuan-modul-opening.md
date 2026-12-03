# Acuan Animasi Pembuka Menu Modul

Status: **dibangun 3 Desember 2026**, menunggu verifikasi satu angka (bagian 1).
Kode: `components/modul/opening/`, logika: `lib/opening/` (diuji
`lib/opening/opening.test.ts`), teks: `config/modul-opening.ts`.

Animasi ±15 detik yang tampil sekali per sesi saat pembaca membuka `/modul`,
sebelum daftar modul. Layar tidak menampilkan kutipan; sumbernya dicatat di sini.

### Acuan rupa

Atas permintaan pengguna (3 Desember 2026), rupa dan gerak **disamakan** dengan
video "Drone Emprit showreel" (Ismail Fahmi, prompt-motion.com/ismailfahmi-557268,
diakses 3 Desember 2026 lewat Playwright; dilihat bingkai demi bingkai, tidak
diunduh). Yang ditiru hanya gaya: latar biru malam berkisi halus dengan siku di
sudut, goresan cahaya, urutan bentuk (peta → peta berwarna berlabel → ledakan
→ jaringan klaster → ledakan → grafik titik → ledakan → judul bercincin),
kalimat yang diketik huruf demi huruf, dan penghitung kecil di kanan atas.
Semua teks, angka, data, dan nama pada layar milik Emberguard. Huruf: Syne
(Google Fonts, lisensi OFL) lewat next/font.

| Adegan | Bentuk partikel | Kalimat |
|---|---|---|
| 1 | Siluet Kalimantan Barat, berputar 3D | "Hampir setiap tahun, Kalimantan Barat terbakar." |
| 2 | Peta Kota Pontianak berwarna + label (Gambut, Sungai Kapuas, Kanal, Permukiman, Titik api, Asap) | "Di bawah kota ini ada 2.311,8 hektare gambut." |
| 3 | Jaringan: Titik api, Gambut membara, Asap, Kota Pontianak, Rumahmu | "Apinya di bawah tanah. Asapnya sampai ke rumahmu." |
| 4 | Grafik titik muka air gambut setahun | "Kebakaran ini bisa dicegah. Mulai dari tahu." |
| 5 | Cincin di sekeliling judul "Edukasi" | (judul, subjudul, nama situs) |

## 1. Luas lahan terbakar Kalimantan Barat, Januari–Juni 2026

| Hal | Isi |
|---|---|
| Angka di layar | **38.310,86 ha** (penghitung kanan atas, naik sepanjang adegan 1–4; label "Lahan terbakar di Kalbar, Jan–Jun 2026 (ha)") |
| Sumber yang disebut pengguna | SiPongi (Sistem Pemantauan Karhutla, Kementerian Kehutanan), rekapitulasi luas kebakaran per provinsi |
| Periode | Januari–Juni 2026 |
| Status | **BELUM DIVERIFIKASI.** Pada 3 Desember 2026 alamat lama `sipongi.menlhk.go.id` tidak ditemukan di DNS (`ERR_NAME_NOT_RESOLVED`), begitu pula `sipongi.kemenhut.go.id` dan `sipongi.kemenlh.go.id`; pencarian tidak menunjukkan alamat baru. Pengguna akan mengirim tangkapan layar halaman SiPongi |
| Yang perlu dicatat setelah diverifikasi | Alamat halaman, nama tabel/grafik, tanggal akses, dan apakah angka itu luas indikatif (citra) atau hasil verifikasi lapangan |

## 2. Luas gambut Kota Pontianak

| Hal | Isi |
|---|---|
| Angka di layar | **2.311,8 ha** (kalimat adegan 2) |
| Sumber | Parabi, A., Taib, S. N. L., Ahmadi, R., dkk. (2026). Tropical Equatorial Peatland Demarcation and Land Use Analysis in Borneo's Pontianak Delta Using Geospatial Approach. *International Journal of Sustainable Development and Planning*, 21(3), 977–992. doi:10.18280/ijsdp.210303 |
| Rincian | 23,118 km²: Pontianak Utara 17,320 km² (42,14% luas kecamatan) dan Pontianak Tenggara 5,798 km² (35,95%); diverifikasi 614 titik lapangan dan 68 contoh tanah |
| Alasan | Sama dengan Modul 01 (keputusan 12 November 2026 di `acuan-modul-sekitarmu.md`, bagian 3) |

**Perlu disesuaikan di naskah:** Bab I paper masih memuat **858,4 ha**
(Pemkot/BPBD Pontianak lewat ANTARA, 2024). Angka itu tidak menjelaskan cara
pengukurannya dan berbeda dengan Parabi dkk. (2026); situs memakai 2.311,8 ha.

### Titik gambut berwarna hangat

Pada peta kota (adegan 2), titik berwarna hangat (kuning dan merah muda) hanya
ada di Pontianak Utara dan Pontianak Tenggara, dengan peluang 42,14% dan 35,95%
per titik (bagian luas bergambut); titik lain berwarna sejuk. Parabi dkk.
melaporkan luas per kecamatan, bukan letak gambut di dalamnya, jadi
**jumlah** titik hangat sebanding dengan sumber sedangkan **letaknya di dalam
kecamatan ilustratif**.

## 3. Bentuk peta

Siluet Kalimantan Barat, enam kecamatan Kota Pontianak, dan Sungai
Kapuas/Landak dibaca dari `data/sekitarmu-map.json`, data yang sama dengan
Modul 01 (OpenStreetMap ODbL dan Natural Earth; rincian dan atribusi di
`data/SUMBER.md`). Batas provinsi di data memuat laut wilayah, jadi titik
Kalbar dipotong dengan daratan Indonesia. Tidak ada bentuk yang digambar
tangan.

Label "Kanal" adalah label suasana, bukan penunjuk: garis terang di peta kota
adalah Sungai Kapuas dan Landak, dan label sengaja diletakkan di luar garis
itu.

## 4. Grafik titik (adegan 4)

Tinggi grafik = kedalaman muka air gambut harian **tahun El Niño** dari model
Modul Musim Api (`simulateYear("elnino")` di `lib/model/fireSeason.ts`; asal
tiap parameter di `acuan-modul-musim-api.md`). Warna titik mengikuti ambang
Taufik dkk. (2022) yang juga dipakai modul itu: < 40 cm aman, 40–60 cm bahaya,
> 60 cm mudah terbakar. Anotasi puncak ("18 Okt · Muka air terdalam", "100 cm
di bawah permukaan") dihitung dari seri yang sama; 100 cm adalah batas
kedalaman model (`MAX_DEPTH_CM`), jadi artinya "sedalam-dalamnya menurut
model", bukan hasil ukur lapangan tahun tertentu. Grafik ini menunjukkan
kapan bahaya datang, dasar kalimat "Mulai dari tahu."

## 5. Jaringan (adegan 3)

Klaster dan garisnya adalah **diagram hubungan**, bukan data: titik api di
gambut → gambut membara di bawah permukaan (`acuan-modul-bara.md`) → asap →
Kota Pontianak → rumah (`acuan-modul-kabut-asap.md`: asap masuk ke dalam
ruangan). Ukuran klaster dan jumlah titiknya ilustratif dan tidak memuat angka.

## 6. Kalimat yang tidak memuat angka

| Adegan | Kalimat | Dasar |
|---|---|---|
| 1 | "Hampir setiap tahun, Kalimantan Barat terbakar." | Kebakaran berulang di Kalbar; rinciannya di `acuan-modul-musim-api.md` |
| 3 | "Apinya di bawah tanah. Asapnya sampai ke rumahmu." | Pembakaran membara di bawah permukaan gambut (`acuan-modul-bara.md`); asap sampai ke kota (`acuan-modul-kabut-asap.md`) |
| 4 | "Kebakaran ini bisa dicegah. Mulai dari tahu." | Ajakan; tidak memuat klaim angka |

## 7. Ketentuan tayang

- Sekali per sesi (`sessionStorage`, kunci `emberguard-pembuka-modul`).
- Laptop (lebar ≥ 1024 px, bukan layar sentuh): animasi penuh. Ponsel dan
  tablet: langsung daftar modul.
- `prefers-reduced-motion`: versi diam (siluet Kalbar, seluruh kalimat, dan judul).
- Tombol "Lewati" selalu terlihat, menerima fokus, dan Esc juga melewati.
- Jumlah garis 30.000; turun ke 70% atau 45% bila laptop terukur di bawah
  50 atau 38 gambar per detik (`particleBudget`).
